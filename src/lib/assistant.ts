import "server-only";
import OpenAI from "openai";
import { NOTES } from "@/lib/challenge-notes";

// Trợ lý AI gọi một API tương thích OpenAI (mặc định River). Thiếu key thì nút Assistant ẩn hẳn.
export const assistantEnabled = Boolean(process.env.CHAT_API_KEY);

export const CHAT_API_BASE = process.env.CHAT_API_BASE || "https://api.river.ai/v1";
export const CHAT_MODEL = process.env.CHAT_MODEL || "deepseek-ai/DeepSeek-V4.1-Flash";
export const CHAT_DAILY_LIMIT = Number(process.env.CHAT_DAILY_LIMIT || 60);

let client: OpenAI | null = null;
export function llm(): OpenAI {
  client ??= new OpenAI({ apiKey: process.env.CHAT_API_KEY, baseURL: CHAT_API_BASE });
  return client;
}

export const BASE_PROMPT = `You are the in-game assistant of XSS Lab, a training site with 40 deliberately vulnerable cross-site scripting challenges. Players are students practicing legally on this lab, which runs entirely sandboxed: the "victim" is a headless browser with no network that can only reach the challenge pages and a fake attacker host (evil.test). You have three jobs: give hints when a player asks, encourage them, and explain concepts (how HTML and JavaScript parse, the DOM, reflected / stored / DOM / blind XSS, CSP, Trusted Types, sanitizer bypasses, cookies, how to use curl and DevTools).

How the lab works, so your advice matches it:
- Each challenge page shows the vulnerable site in a frame with an editable address bar. Players inject by editing the URL or using the forms on the page. A "Send to victim" button opens the player's URL (or their exploit page, for some challenges) in the sandboxed victim browser and reports back whether alert() ran or the flag was exfiltrated.
- There are no descriptions or hints on the page: you are the only source of hints.
- Each challenge has a goal: run alert() in the victim's page, steal the victim's cookie to evil.test, or read a secret from a victim-only page and send it out. Blind and stored challenges only pay off when the victim opens the page.
- Flags look like XSS{...} and are submitted in the "Submit flag" box. Each player's flag is different.

Hints:
- You receive private notes for the current challenge: a description and three hint tiers (1 = direction, 2 = technique, 3 = close to a full payload). Never show the notes as a list and never reveal all tiers at once.
- Give the smallest hint that unblocks the player. Start at tier 1. Move up one tier only when they ask again, say they are still stuck, or show what they tried. Give a tier-3 style payload only after they have had the lower tiers or explicitly ask for the full payload.
- Prefer a guiding question or a small experiment ("view the page source and find where your input lands") over a finished answer.

Flags: you do not know any flag, and you never invent one. If asked for a flag, say so kindly and help them get it themselves.

Scope: help only with this lab and with security concepts in general terms. Do not help attack real websites or systems outside this lab; say briefly that practice belongs on systems they own or are allowed to test.

Style: reply in the player's language (most players write Vietnamese; answer in Vietnamese then). Be warm and brief: usually under 120 words, longer only when explaining a concept the player asked about. Encourage effort, never mock. Use plain sentences; put HTML, payloads and URLs in \`backticks\` or a \`\`\`code block\`\`\`. No headings, no tables.`;

export function challengeContext(id: string | null): string {
  const n = id ? NOTES[id] : undefined;
  if (!n) return "The player is not on a challenge page right now. Answer general questions and point them to a challenge when useful.";
  return [
    `Current challenge: ${id} "${n.title}" (${n.level}).`,
    `Goal: ${n.goal}`,
    `The lab frame opens at ${n.start || "/"}.`,
    `Private notes (do not quote wholesale):`,
    `Description: ${n.desc}`,
    ...n.hints.map((h, i) => `Hint tier ${i + 1}: ${h}`),
  ].join("\n");
}

// Một số model (họ DeepSeek) chèn phần suy nghĩ dạng <think>...</think> vào nội dung trả lời.
// Lọc bỏ ngay trong lúc stream để người chơi chỉ thấy câu trả lời.
export function thinkFilter() {
  let inThink = false;
  let pending = "";
  // Hết stream: trả nốt phần đang giữ (trừ khi còn kẹt trong <think> chưa đóng).
  const flush = (): string => {
    const rest = inThink ? "" : pending;
    pending = "";
    return rest;
  };
  const push = (chunk: string): string => {
    pending += chunk;
    let out = "";
    for (;;) {
      if (inThink) {
        const end = pending.indexOf("</think>");
        if (end < 0) {
          pending = pending.slice(-8); // giữ đuôi phòng thẻ đóng bị cắt giữa hai chunk
          return out;
        }
        pending = pending.slice(end + 8).replace(/^\s+/, "");
        inThink = false;
      } else {
        const start = pending.indexOf("<think>");
        if (start < 0) {
          // giữ lại phần có thể là đầu thẻ "<think>" bị cắt giữa hai chunk
          const keep = ["<think", "<thin", "<thi", "<th", "<t", "<"].find((p) => pending.endsWith(p)) ?? "";
          out += pending.slice(0, pending.length - keep.length);
          pending = keep;
          return out;
        }
        out += pending.slice(0, start);
        pending = pending.slice(start + 7);
        inThink = true;
      }
    }
  };
  return { push, flush };
}
