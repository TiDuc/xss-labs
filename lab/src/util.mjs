// Đọc request, dựng response, và khung trang chung của lab.
import { randomBytes } from "node:crypto";

/** Escape đầy đủ cho HTML. Chỗ nào KHÔNG dùng hàm này là cố ý. */
export const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/** Percent-decode từng byte, không ném lỗi khi gặp % sai. */
export function pctBytes(s) {
  const src = Buffer.from(s, "utf8");
  const out = [];
  for (let i = 0; i < src.length; i++) {
    const hex = src[i] === 0x25 ? src.toString("latin1", i + 1, i + 3) : "";
    if (/^[0-9a-fA-F]{2}$/.test(hex)) {
      out.push(parseInt(hex, 16));
      i += 2;
    } else out.push(src[i]);
  }
  return Buffer.from(out);
}
export const pctDecode = (s) => pctBytes(s).toString("utf8");

/** Giá trị thô (chưa decode) của một tham số trong query string hoặc body form. */
export function rawParam(qs, name) {
  for (const part of qs.replace(/^\?/, "").split("&")) {
    const i = part.indexOf("=");
    const k = i < 0 ? part : part.slice(0, i);
    if (pctDecode(k.replace(/\+/g, " ")) === name) return i < 0 ? "" : part.slice(i + 1);
  }
  return null;
}
export function param(qs, name, fallback = "") {
  const raw = rawParam(qs, name);
  return raw === null ? fallback : pctDecode(raw.replace(/\+/g, " "));
}

export const nonce = () => randomBytes(12).toString("base64url");

export const res = (body, { status = 200, type = "text/html; charset=utf-8", headers = {} } = {}) => ({
  status,
  headers: { "content-type": type, "cache-control": "no-store", ...headers },
  body: Buffer.isBuffer(body) ? body : Buffer.from(body, "utf8"),
});
export const js = (body) => res(body, { type: "text/javascript; charset=utf-8" });
export const notFound = () => res(layout("Not found", "<p>There is no page here.</p>"), { status: 404 });

// Khung trang tối giản: tab Source phải dễ đọc, input của người chơi phải dễ tìm.
export const layout = (title, body, { charset = "utf-8" } = {}) => `<!doctype html>
<html lang="en">
<head>
<meta charset="${charset}">
<meta name="viewport" content="width=device-width">
<title>${title}</title>
<style>
body{font:16px/1.6 system-ui,sans-serif;color:#16181d;margin:0;padding:24px;max-width:640px}
h1{font-size:22px;margin:0 0 12px}
input,textarea,button{font:inherit;padding:8px 10px;border:1px solid #c9ced6;border-radius:6px}
textarea{display:block;width:100%;box-sizing:border-box;margin:8px 0}
button,a#go{background:#fff;color:#16181d;border:1px solid #16181d;border-radius:6px;padding:8px 14px;cursor:pointer;text-decoration:none;display:inline-block}
li{margin:6px 0}
</style>
</head>
<body>
<h1>${title}</h1>
${body}
</body>
</html>
`;

export const page = (title, body, headers = {}) => res(layout(title, body), { headers });
export const blocked = (why) => page("Blocked", `<p>The filter rejected this request: ${esc(why)}.</p>`);

/* Dữ liệu người chơi lưu lại (stored XSS). Trong bộ nhớ, tách theo người chơi và theo bài. */
const saved = new Map();
export function box(ctx, init) {
  const key = `${ctx.player}:${ctx.id}`;
  let v = saved.get(key);
  if (!v) {
    if (saved.size > 20_000) saved.delete(saved.keys().next().value);
    saved.set(key, (v = init()));
  }
  return v;
}
export const clearBox = (ctx) => saved.delete(`${ctx.player}:${ctx.id}`);

/** /account: nạn nhân thấy mã khôi phục (flag), người chơi thì không. */
export const account = (ctx) =>
  page("Account", ctx.victim ? `<p>Signed in as admin.</p>\n<p>Recovery code: <code>${esc(ctx.flag ?? "")}</code></p>` : "<p>Signed in as guest. Only the admin has a recovery code.</p>");
