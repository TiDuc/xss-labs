// Đưa một request tới đúng bài. Dùng chung cho người chơi (qua hub) và cho trình duyệt nạn nhân.
import { easy } from "./challenges/easy.mjs";
import { expert } from "./challenges/expert.mjs";
import { hard } from "./challenges/hard.mjs";
import { medium } from "./challenges/medium.mjs";
import { META } from "./meta.mjs";
import { notFound, param, rawParam, res } from "./util.mjs";

const HANDLERS = { ...easy, ...medium, ...hard, ...expert };
for (const id of Object.keys(META)) if (!HANDLERS[id]) throw new Error("no page for " + id);

// Bài chỉ có một trang: đường dẫn khác "/" là 404. Bài nhiều trang tự kiểm tra c.path.
const MULTI = new Set(["m05", "m08", "h02", "h04", "h05", "h06", "h08", "x02", "x06", "x08", "x10"]);

export function render({ id, player, method, path, search, headers = {}, body = Buffer.alloc(0), victim = false, flag = null }) {
  if (!Object.hasOwn(HANDLERS, id)) return notFound();
  if (method !== "GET" && method !== "POST") return res("Method not allowed\n", { status: 405, type: "text/plain" });
  if (path !== "/" && !MULTI.has(id)) return notFound();
  const form = body.toString("latin1");
  return HANDLERS[id]({
    id, player, method, path, headers, victim, flag,
    q: (name, fallback) => param(search, name, fallback),
    raw: (name) => rawParam(search, name),
    form: (name) => param(form, name),
  });
}
