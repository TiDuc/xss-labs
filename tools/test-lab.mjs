// Tự giải cả 40 bài qua đúng API mà hub dùng. Mỗi bài kiểm tra hai chiều:
//   mở trang bình thường thì KHÔNG được có flag, chạy lời giải mẫu thì PHẢI có.
//   npm run test:lab              tự bật lab ở cổng tạm, dùng Chrome trên máy
//   LAB_URL=... LAB_PROXY_KEY=... npm run test:lab     kiểm tra lab đang chạy
//   npm run test:lab -- x01 x10   chỉ vài bài
import { spawn } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import jsfuck from "jsfuck";
import { CHALLENGES } from "./lab-data.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
let LAB = process.env.LAB_URL;
const KEY = process.env.LAB_PROXY_KEY ?? "test-key-test-key-test";
let child;
if (!LAB) {
  LAB = "http://127.0.0.1:4099";
  child = spawn(process.execPath, [join(root, "lab/src/server.mjs")], {
    env: { ...process.env, PORT: "4099", LAB_PROXY_KEY: KEY, BROWSER_CHANNEL: process.env.BROWSER_CHANNEL ?? "chrome" },
    stdio: ["ignore", "ignore", "inherit"],
  });
  for (let i = 0; i < 50; i++) if (await fetch(LAB + "/health").then(() => true, () => new Promise((r) => setTimeout(r, 200)))) break;
}

const only = process.argv.slice(2);
const run = Date.now() % 1_000_000;
const post = (player, path, body, headers = {}) => fetch(LAB + path, { method: "POST", body, headers: { "x-lab-key": KEY, "x-lab-player": player, ...headers } });
const visit = async (player, job) => {
  const r = await post(player, "/visit", JSON.stringify(job));
  const j = await r.json();
  if (!r.ok) throw new Error(j.error);
  return j;
};
const dec = (s) => { try { return decodeURIComponent(s); } catch { return s; } };

let bad = 0;
let n = 0;
async function check(c) {
  const flag = `XSS{${c.id}_test_${run}}`;
  const site = `http://${c.id}.xss.test`;
  const entry = c.evil === "entry" ? "http://evil.test/" : null;
  const won = (r) => (c.proof === "alert" ? r.alert !== null : r.requests.some((q) => dec(q.url + q.body).includes(flag)));
  const secret = c.proof === "alert" ? null : flag;
  const me = String(run + ++n * 2);

  const benign = await visit(me, { id: c.id, url: entry ?? site + c.start, evil: "<p>hello</p>", flag: secret });
  const s = c.solve;
  const path = s.jsfuck ? "/?expr=" + jsfuck.JSFuck.encode(s.jsfuck, true) : (s.url ?? "/");
  if (s.ua) await fetch(`${LAB}/p/${c.id}/`, { headers: { "x-lab-key": KEY, "x-lab-player": me, "user-agent": s.ua } });
  for (const [p, fields] of s.posts ?? []) {
    await post(me, `/p/${c.id}${p}`, new URLSearchParams(fields).toString(), { "content-type": "application/x-www-form-urlencoded" });
  }
  const solved = await visit(me, { id: c.id, url: entry ?? site + path, evil: s.evil, flag: secret });

  // Người chơi không bao giờ tự nhìn thấy flag trong trang của mình.
  const own = await fetch(`${LAB}/p/${c.id}/account`, { headers: { "x-lab-key": KEY, "x-lab-player": me } }).then((r) => r.text());
  const problems = [won(benign) && "flag without an exploit", !won(solved) && "reference solution fails", own.includes(flag) && "flag visible to player"].filter(Boolean);
  bad += problems.length ? 1 : 0;
  console.log(problems.length ? "FAIL" : "ok  ", c.id, c.title, problems.join("; "));
  if (problems.length) console.log("     ", JSON.stringify({ benign, solved }).slice(0, 1500));
}

const list = CHALLENGES.filter((c) => !only.length || only.includes(c.id));
try {
  const queue = [...list];
  await Promise.all([1, 2, 3, 4].map(async () => { for (let c; (c = queue.shift()); ) await check(c); }));
} finally {
  child?.kill();
}
console.log(bad ? `${bad} of ${list.length} failed` : `All ${list.length} challenges pass.`);
process.exit(bad ? 1 : 0);
