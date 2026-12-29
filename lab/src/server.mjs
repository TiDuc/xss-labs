// Lab: trang có lỗ hổng + trình duyệt nạn nhân. Không mở cổng ra ngoài, chỉ hub gọi được (X-Lab-Key).
//   ANY  /p/<id>/<đường dẫn>   trang của bài, xem với tư cách người chơi
//   POST /visit                nạn nhân mở link, trả về báo cáo JSON
import { timingSafeEqual } from "node:crypto";
import http from "node:http";
import { META } from "./meta.mjs";
import { render } from "./pages.mjs";
import { visit, warmUp } from "./victim.mjs";

const KEY = process.env.LAB_PROXY_KEY ?? "";
if (KEY.length < 16) throw new Error("LAB_PROXY_KEY is required");
const PORT = Number(process.env.PORT || 4000);
const MAX_BODY = 64 * 1024;

const sameKey = (k) => {
  const a = Buffer.from(String(k ?? ""));
  const b = Buffer.from(KEY);
  return a.length === b.length && timingSafeEqual(a, b);
};

function readBody(req) {
  return new Promise((resolve, reject) => {
    const parts = [];
    let size = 0;
    req.on("data", (d) => {
      size += d.length;
      if (size > MAX_BODY) reject(Object.assign(new Error("Request body too large."), { status: 413 }));
      else parts.push(d);
    });
    req.on("end", () => resolve(Buffer.concat(parts)));
    req.on("error", reject);
  });
}

const json = (res, status, data) => res.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(data));

/** Nạn nhân chỉ mở trang của đúng bài đó, hoặc trang exploit nếu bài cho phép. */
function checkVisit(b) {
  if (!b || !Object.hasOwn(META, b.id)) return "Unknown challenge.";
  if (typeof b.url !== "string" || b.url.length > 16_000) return "That URL is too long.";
  let u;
  try {
    u = new URL(b.url);
  } catch {
    return "That is not a valid URL.";
  }
  const want = META[b.id].evil === "entry" ? "evil.test" : `${b.id}.xss.test`;
  if (u.protocol !== "http:" || u.host !== want || u.username || u.password) return `The victim only opens http://${want}/ links here.`;
  if (b.evil != null && (typeof b.evil !== "string" || b.evil.length > 16_000)) return "The exploit page is too long.";
  return null;
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.url === "/health") return json(res, 200, { ok: true });
    const player = Number(req.headers["x-lab-player"]);
    if (!sameKey(req.headers["x-lab-key"]) || !Number.isInteger(player) || player <= 0) return json(res, 403, { error: "Forbidden" });
    const body = await readBody(req);

    if (req.url === "/visit" && req.method === "POST") {
      const b = JSON.parse(body.toString("utf8"));
      const bad = checkVisit(b);
      if (bad) return json(res, 400, { error: bad });
      const report = await visit({ id: b.id, player, url: new URL(b.url).href, evil: b.evil ?? "", flag: b.flag ?? null });
      return json(res, 200, report);
    }

    const m = /^\/p\/([a-z]\d\d)(\/[^?]*)?(\?[\s\S]*)?$/s.exec(req.url);
    if (!m) return json(res, 404, { error: "Not found" });
    const method = req.method === "HEAD" ? "GET" : req.method;
    const r = render({ id: m[1], player, method, path: m[2] || "/", search: m[3] ?? "", headers: req.headers, body });
    res.writeHead(r.status, r.headers).end(req.method === "HEAD" ? undefined : r.body);
  } catch (e) {
    if (e.busy) return json(res, 503, { error: e.message });
    if (e.status) return json(res, e.status, { error: e.message });
    console.error("lab error:", e);
    if (!res.headersSent) json(res, 500, { error: "The lab ran into a problem. Try again." });
  }
});

server.listen(PORT, () => console.log(`lab: listening on ${PORT}`));
warmUp().then(
  (b) => console.log("lab: victim browser", b.version()),
  (e) => console.error("lab: browser failed to start:", e.message)
);
for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => process.exit(0));
