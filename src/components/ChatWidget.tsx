"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

type Turn = { role: "user" | "assistant"; content: string };

export const LAB_URL_EVENT = "xss-lab-url"; // ChallengePlay báo URL đang mở trong khung lab

const QUICK = ["Give me a hint", "Explain the concept", "I'm stuck"];

// Lịch sử chat lưu theo từng bài trong sessionStorage (bị chặn thì chỉ giữ trong bộ nhớ).
const memory: Record<string, Turn[]> = {};
function load(key: string): Turn[] {
  try {
    const raw = sessionStorage.getItem(key);
    if (raw) return JSON.parse(raw) as Turn[];
  } catch {
    /* bỏ qua */
  }
  return memory[key] ?? [];
}
function save(key: string, turns: Turn[]) {
  memory[key] = turns;
  try {
    sessionStorage.setItem(key, JSON.stringify(turns));
  } catch {
    /* bỏ qua */
  }
}

export default function ChatWidget() {
  const pathname = usePathname();
  const challengeId = pathname.match(/^\/c\/([a-z]\d\d)$/)?.[1] ?? null;
  const key = `chat:${challengeId ?? "general"}`;

  const [open, setOpen] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const labUrl = useRef<string | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const abort = useRef<AbortController | null>(null);

  // Đổi bài thì đổi cuộc trò chuyện. Đọc storage sau khi mount để HTML server và client khớp nhau.
  useEffect(() => {
    abort.current?.abort();
    labUrl.current = null;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- đồng bộ từ storage ngoài React khi đổi bài
    setTurns(load(key));
    setError("");
  }, [key]);

  useEffect(() => {
    const onUrl = (e: Event) => {
      labUrl.current = (e as CustomEvent<string>).detail;
    };
    window.addEventListener(LAB_URL_EVENT, onUrl);
    return () => window.removeEventListener(LAB_URL_EVENT, onUrl);
  }, []);

  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [turns, open]);

  const send = useCallback(
    async (text: string) => {
      const q = text.trim();
      if (!q || busy) return;
      setError("");
      setDraft("");
      const history: Turn[] = [...turns, { role: "user", content: q }];
      setTurns([...history, { role: "assistant", content: "" }]);
      setBusy(true);
      const ctrl = new AbortController();
      abort.current = ctrl;
      let answer = "";
      try {
        const r = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: history, challengeId, labUrl: labUrl.current }),
          signal: ctrl.signal,
        });
        if (!r.ok || !r.body) {
          const j = await r.json().catch(() => ({}));
          throw new Error(j.error ?? "The assistant is unavailable. Try again.");
        }
        const reader = r.body.getReader();
        const decoder = new TextDecoder();
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          answer += decoder.decode(value, { stream: true });
          setTurns([...history, { role: "assistant", content: answer }]);
        }
        const final: Turn[] = [...history, { role: "assistant", content: answer.trim() || "…" }];
        setTurns(final);
        save(key, final);
      } catch (e) {
        if (ctrl.signal.aborted) return;
        setTurns(history.slice(0, -1));
        setDraft(q);
        setError(e instanceof Error ? e.message : "Connection lost. Try again.");
      } finally {
        setBusy(false);
      }
    },
    [busy, challengeId, key, turns]
  );

  const reset = () => {
    abort.current?.abort();
    setTurns([]);
    save(key, []);
    setError("");
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed right-4 bottom-4 z-40 rounded-full bg-ink px-4 py-2.5 text-sm font-medium text-paper shadow-[0_4px_16px_rgba(24,32,46,0.18)] hover:bg-ink-soft sm:right-6 sm:bottom-6"
      >
        Assistant
      </button>
    );
  }

  return (
    <section
      aria-label="Assistant"
      className="fixed inset-x-0 bottom-0 z-40 flex h-[75vh] flex-col border-t border-rule bg-paper shadow-[0_8px_32px_rgba(24,32,46,0.16)] sm:inset-x-auto sm:right-6 sm:bottom-6 sm:h-[min(560px,calc(100vh-3rem))] sm:w-[380px] sm:rounded-xl sm:border"
    >
      <header className="flex items-center gap-3 border-b border-rule px-4 py-3">
        <h2 className="font-bold">Assistant</h2>
        {challengeId && <span className="font-mono text-sm text-muted">{challengeId}</span>}
        <div className="ml-auto flex items-center gap-4 text-sm text-muted">
          {turns.length > 0 && (
            <button type="button" onClick={reset} className="hover:text-ink">
              New chat
            </button>
          )}
          <button type="button" onClick={() => setOpen(false)} className="hover:text-ink" aria-label="Close assistant">
            Close
          </button>
        </div>
      </header>

      <div ref={list} className="flex-1 space-y-4 overflow-y-auto px-4 py-4 text-[14px] leading-relaxed">
        {turns.length === 0 && (
          <p className="text-muted">
            {challengeId ? "Ask for a hint, a concept, or a bit of courage." : "Ask about any XSS concept."}
          </p>
        )}
        {turns.map((t, i) =>
          t.role === "user" ? (
            <p key={i} className="ml-8 rounded-lg bg-wash px-3 py-2 break-words whitespace-pre-wrap">
              {t.content}
            </p>
          ) : (
            <div key={i} className="mr-4 break-words">
              {t.content ? <Rich text={t.content} /> : <span className="text-muted">Thinking…</span>}
            </div>
          )
        )}
      </div>

      <div className="border-t border-rule px-3 py-3">
        {error && (
          <p role="alert" className="mb-2 px-1 text-sm text-err">
            {error}
          </p>
        )}
        <div className="mb-2 flex flex-wrap gap-2">
          {QUICK.map((q) => (
            <button
              key={q}
              type="button"
              disabled={busy}
              onClick={() => send(q)}
              className="rounded-full border border-rule px-3 py-1 text-xs hover:border-muted disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send(draft);
          }}
          className="flex items-end gap-2"
        >
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void send(draft);
              }
            }}
            rows={2}
            maxLength={2000}
            placeholder="Ask anything…"
            aria-label="Message"
            className="min-h-[44px] flex-1 resize-none rounded-lg border border-rule px-3 py-2 text-sm outline-none focus:border-ink focus-visible:outline-none"
          />
          <button
            type="submit"
            disabled={busy || !draft.trim()}
            className="rounded-lg bg-ink px-4 py-2.5 text-sm font-medium text-paper hover:bg-ink-soft disabled:opacity-50"
          >
            Send
          </button>
        </form>
      </div>
    </section>
  );
}

// Hiển thị gọn: ```khối code```, `code` trong dòng, giữ xuống dòng. Không render HTML từ model.
function Rich({ text }: { text: string }) {
  const parts = text.split(/```(?:[a-z]*\n)?/);
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <pre key={i} className="my-2 overflow-x-auto rounded-lg bg-wash p-3 font-mono text-[12.5px] leading-relaxed">
            {part.replace(/\n$/, "")}
          </pre>
        ) : (
          <span key={i} className="whitespace-pre-wrap">
            {part.split(/(`[^`\n]+`)/).map((s, j) =>
              s.startsWith("`") && s.endsWith("`") && s.length > 1 ? (
                <code key={j} className="rounded bg-wash px-1 py-0.5 font-mono text-[12.5px]">
                  {s.slice(1, -1)}
                </code>
              ) : (
                s
              )
            )}
          </span>
        )
      )}
    </>
  );
}
