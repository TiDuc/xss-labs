import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { NOTES } from "@/lib/challenge-notes";
import { BASE_PROMPT, CHAT_DAILY_LIMIT, CHAT_MODEL, assistantEnabled, challengeContext, llm, thinkFilter } from "@/lib/assistant";
import { getSession, playerIdOf, progressOf } from "@/lib/player";
import { allow } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const MAX_TURNS = 16; // tin nhắn gần nhất gửi kèm (đủ để trợ lý nhớ đã cho gợi ý tầng mấy)
const MAX_CHARS = 2000; // mỗi tin nhắn của người chơi
const MAX_TOTAL = 16000;

// Giới hạn theo ngày, trong bộ nhớ (một instance hub). Chặn một người dùng hết tiền API.
const daily = new Map<string, { day: string; n: number }>();
function underDailyLimit(userId: string): boolean {
  const day = new Date().toISOString().slice(0, 10);
  const cur = daily.get(userId);
  const n = cur && cur.day === day ? cur.n : 0;
  if (n >= CHAT_DAILY_LIMIT) return false;
  daily.set(userId, { day, n: n + 1 });
  return true;
}

type Turn = { role: "user" | "assistant"; content: string };

function parseTurns(raw: unknown): Turn[] | null {
  if (!Array.isArray(raw)) return null;
  const turns = raw
    .slice(-MAX_TURNS)
    .map((t) => (t ?? {}) as Record<string, unknown>)
    .map((t) => ({ role: t.role, content: typeof t.content === "string" ? t.content.trim() : "" }))
    .filter((t): t is Turn => (t.role === "user" || t.role === "assistant") && t.content.length > 0);
  while (turns.length && turns[0].role !== "user") turns.shift(); // tin đầu phải là của người chơi
  if (!turns.length || turns[turns.length - 1].role !== "user") return null;
  if (turns.some((t) => t.role === "user" && t.content.length > MAX_CHARS)) return null;
  if (turns.reduce((a, t) => a + t.content.length, 0) > MAX_TOTAL) return null;
  return turns;
}

export async function POST(req: NextRequest) {
  if (!assistantEnabled) {
    return NextResponse.json({ error: "The assistant is not set up on this server." }, { status: 503 });
  }
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Log in to use the assistant." }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) ?? {};
  } catch {
    return NextResponse.json({ error: "Body must be JSON." }, { status: 400 });
  }
  const turns = parseTurns(body.messages);
  if (!turns) {
    return NextResponse.json({ error: `Message too long or empty (max ${MAX_CHARS} characters).` }, { status: 400 });
  }
  const challengeId = typeof body.challengeId === "string" && NOTES[body.challengeId] ? body.challengeId : null;
  const labUrl =
    typeof body.labUrl === "string" && body.labUrl.startsWith("/lab/") ? body.labUrl.slice(0, 600) : null;

  // 5 câu liên tiếp, sau đó 1 câu mỗi 10 giây; cộng trần theo ngày.
  if (!allow("chat:" + session.user.id, 5, 1 / 10)) {
    return NextResponse.json({ error: "Slow down a little, then ask again." }, { status: 429 });
  }
  if (!underDailyLimit(session.user.id)) {
    return NextResponse.json({ error: "You've used today's assistant messages. Come back tomorrow." }, { status: 429 });
  }

  const solved = challengeId
    ? (await progressOf(await playerIdOf(session.user.id))).solvedIds.includes(challengeId)
    : false;

  // Ngữ cảnh (bài, ghi chú gợi ý, URL đang mở, đã giải chưa) gộp vào MỘT tin system đứng đầu:
  // nhiều model qua API tương thích OpenAI chỉ đọc tin system đầu tiên. Người chơi không ghi được vào đây.
  const system = [
    BASE_PROMPT,
    challengeContext(challengeId),
    challengeId ? `Challenge solved by this player: ${solved ? "yes, you may discuss the full solution" : "no"}.` : "",
    labUrl ? `Player's current lab URL: ${labUrl}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");

  const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
    { role: "system", content: system },
    ...turns.map((t) => ({ role: t.role, content: t.content })),
  ];

  const ctrl = new AbortController();
  req.signal.addEventListener("abort", () => ctrl.abort());
  const encoder = new TextEncoder();
  const out = new ReadableStream<Uint8Array>({
    async start(controller) {
      const filter = thinkFilter();
      const send = (s: string) => s && controller.enqueue(encoder.encode(s));
      try {
        const stream = await llm().chat.completions.create(
          {
            model: CHAT_MODEL,
            messages,
            stream: true,
            max_tokens: 4096, // model có suy nghĩ cũng tính vào đây: đừng để quá thấp kẻo câu trả lời bị cắt
            temperature: 0.6,
          },
          { signal: ctrl.signal }
        );
        let finish: string | null = null;
        for await (const chunk of stream) {
          const choice = chunk.choices[0];
          // Chỉ gửi phần trả lời (content), không gửi phần suy nghĩ (reasoning) nếu model có.
          if (choice?.delta?.content) send(filter.push(choice.delta.content));
          if (choice?.finish_reason) finish = choice.finish_reason;
        }
        send(filter.flush());
        if (finish === "content_filter") send("\n\nI can't help with that one. Try asking about the challenge another way.");
        else if (finish === "length") send("…");
      } catch (err) {
        if (!ctrl.signal.aborted) {
          console.error("chat error:", err instanceof OpenAI.APIError ? `${err.status} ${err.message}` : err);
          const msg =
            err instanceof OpenAI.AuthenticationError || err instanceof OpenAI.PermissionDeniedError
              ? "The assistant is not set up correctly on this server (API key rejected)."
              : err instanceof OpenAI.RateLimitError
                ? "The assistant is busy right now. Try again in a moment."
                : err instanceof OpenAI.NotFoundError
                  ? "The assistant's model is not available. Check CHAT_MODEL on the server."
                  : "The assistant ran into a problem. Try again.";
          send(`\n\n[${msg}]`);
        }
      } finally {
        controller.close();
      }
    },
    cancel() {
      ctrl.abort();
    },
  });

  return new Response(out, {
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store", "x-accel-buffering": "no" },
  });
}
