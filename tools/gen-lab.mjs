// Sinh file từ nguồn dữ liệu duy nhất tools/lab-data.mjs
//   -> lab/src/meta.mjs               (bài nào tồn tại, nạn nhân làm gì; KHÔNG có flag hay đáp án)
//   -> src/lib/challenges.ts          (metadata công khai cho hub)
//   -> src/lib/flags.ts               (mẫu flag, chỉ server; flag thật ký theo từng người chơi)
//   -> src/lib/challenge-notes.ts     (mô tả + gợi ý cho trợ lý AI, chỉ server)
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { CHALLENGES, LEVELS } from "./lab-data.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const w = (p, s) => {
  writeFileSync(join(root, p), s);
  console.log("written:", p);
};
const J = (v) => JSON.stringify(v, null, 2);

const ids = new Set();
for (const c of CHALLENGES) {
  if (ids.has(c.id)) throw new Error("duplicate id " + c.id);
  ids.add(c.id);
  if (!/^[a-z0-9_]+$/.test(c.slug)) throw new Error("bad slug " + c.id);
  if (c.hints?.length !== 3) throw new Error("need 3 hints: " + c.id);
  if (!["alert", "cookie", "page"].includes(c.proof)) throw new Error("bad proof " + c.id);
  if (!c.solve) throw new Error("no reference solution: " + c.id);
  if (JSON.stringify([c.desc, c.hints]).includes(c.slug)) throw new Error("notes leak the flag: " + c.id);
}
for (const lv of Object.keys(LEVELS)) {
  const n = CHALLENGES.filter((c) => c.level === lv).length;
  if (n !== 10) throw new Error(`level ${lv} has ${n} challenges, expected 10`);
}

const goalOf = (c) => {
  const goal =
    c.goal ??
    {
      alert: "Make alert() run in the victim's browser.",
      cookie: "Send the victim's cookie to http://evil.test.",
      page: "Send the recovery code from the victim's /account page to http://evil.test.",
    }[c.proof];
  return c.click ? goal + " The victim clicks the button." : goal;
};

w(
  "lab/src/meta.mjs",
  `// AUTO-GENERATED từ tools/lab-data.mjs, đừng sửa tay.\nexport const META = ${J(
    Object.fromEntries(CHALLENGES.map((c) => [c.id, { title: c.title, proof: c.proof, click: !!c.click, evil: c.evil ?? null }]))
  )};\n`
);
w(
  "src/lib/challenges.ts",
  `// AUTO-GENERATED từ tools/lab-data.mjs. Không chứa flag, an toàn phía client.
export interface Challenge {
  id: string;
  level: string;
  title: string;
  points: number;
  goal: string;
  proof: "alert" | "cookie" | "page";
  /** entry: nạn nhân mở trang exploit; host: evil.test chỉ phục vụ file */
  evil: "entry" | "host" | null;
  /** phần sau http://<id>.xss.test khi mở bài */
  start: string;
}

export const LEVELS: Record<string, { label: string; points: number }> = ${J(LEVELS)};

export const CHALLENGES: Challenge[] = ${J(
    CHALLENGES.map((c) => ({
      id: c.id, level: c.level, title: c.title, points: LEVELS[c.level].points,
      goal: goalOf(c), proof: c.proof, evil: c.evil ?? null, start: c.start,
    }))
  )};

export const TOTAL_POINTS = CHALLENGES.reduce((a, c) => a + c.points, 0);
`
);
w(
  "src/lib/flags.ts",
  `// AUTO-GENERATED từ tools/lab-data.mjs. CHỈ import ở server.
import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

const SLUGS: Record<string, string> = ${J(Object.fromEntries(CHALLENGES.map((c) => [c.id, c.slug])))};

// Flag riêng cho từng người chơi: đuôi là HMAC của (người chơi, bài), nên chép flag của nhau không được điểm.
export function flagOf(id: string, playerId: number): string | null {
  const secret = process.env.FLAG_SECRET;
  if (!secret) throw new Error("FLAG_SECRET is required");
  if (!Object.hasOwn(SLUGS, id)) return null;
  const tag = createHmac("sha256", secret).update(\`\${playerId}:\${id}\`).digest("hex").slice(0, 10);
  return \`XSS{\${id}_\${SLUGS[id]}_\${tag}}\`;
}

export function checkFlag(id: string, playerId: number, given: string): boolean {
  const want = flagOf(id, playerId);
  if (!want) return false;
  const a = Buffer.from(want);
  const b = Buffer.from(given);
  return a.length === b.length && timingSafeEqual(a, b);
}
`
);
w(
  "src/lib/challenge-notes.ts",
  `// AUTO-GENERATED từ tools/lab-data.mjs. CHỈ import ở server (trợ lý AI). Không chứa flag.
import "server-only";

export interface ChallengeNote {
  title: string;
  level: string;
  goal: string;
  start: string;
  desc: string;
  hints: string[];
}

export const NOTES: Record<string, ChallengeNote> = ${J(
    Object.fromEntries(
      CHALLENGES.map((c) => [c.id, { title: c.title, level: c.level, goal: goalOf(c), start: c.start, desc: c.desc, hints: c.hints }])
    )
  )};
`
);
console.log("OK: 40 challenges.");
