// Nạn nhân: một Chromium thật mở link của người chơi.
// Trình duyệt này không có mạng. Mọi request bị chặn lại ở đây và trả lời ngay trong tiến trình:
//   http://<id>.xss.test/   trang của bài, xem với tư cách nạn nhân
//   http://*.evil.test/     máy chủ của kẻ tấn công: trả trang exploit và ghi lại mọi request
//   còn lại                 bị huỷ
import { chromium } from "playwright-core";
import { META } from "./meta.mjs";
import { render } from "./pages.mjs";

const VISIT_MS = 9000; // trần cho cả lượt xem
const SETTLE_MS = 1800; // chờ sau khi trang tải xong
const MAX_ACTIVE = 4;
const MAX_WAITING = 24;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const clip = (s, n) => (s.length > n ? s.slice(0, n) + "…" : s);

let launching = null;
async function browser() {
  const b = await launching?.catch(() => null);
  if (b?.isConnected()) return b;
  launching = chromium.launch({
    channel: process.env.BROWSER_CHANNEL || undefined, // chạy thử ngoài Docker: chrome
    args: ["--host-resolver-rules=MAP * ~NOTFOUND", "--force-webrtc-ip-handling-policy=disable_non_proxied_udp", "--mute-audio"],
  });
  return launching;
}

let active = 0;
const waiting = [];
async function slot() {
  if (active >= MAX_ACTIVE) {
    if (waiting.length >= MAX_WAITING) throw Object.assign(new Error("The victim is busy. Try again in a few seconds."), { busy: true });
    await new Promise((r) => waiting.push(r));
  }
  active++;
  return () => {
    active--;
    waiting.shift()?.();
  };
}

export async function visit(job) {
  const release = await slot();
  try {
    return await run(job);
  } finally {
    release();
  }
}

async function run({ id, player, url, evil, flag }) {
  const meta = META[id];
  const host = `${id}.xss.test`;
  const report = { opened: url, alert: null, requests: [], console: [] };
  const inbox = (r) => report.requests.length < 20 && report.requests.push(r);
  const say = (line) => report.console.length < 8 && report.console.push(clip(line, 400));

  const b = await browser();
  const ctx = await b.newContext({ acceptDownloads: false, serviceWorkers: "block", viewport: { width: 1000, height: 700 } });
  let entrySeen = false;
  let count = 0;
  try {
    await ctx.route("**/*", async (route) => {
      const req = route.request();
      const u = new URL(req.url());
      if (++count > 300) return route.abort();
      if (u.protocol === "http:" && u.host === host) {
        const r = render({
          id, player, flag, victim: true,
          method: req.method(), path: u.pathname, search: u.search,
          headers: req.headers(), body: req.postDataBuffer() ?? undefined,
        });
        return route.fulfill({ status: r.status, headers: r.headers, body: r.body });
      }
      if (u.protocol === "http:" && (u.host === "evil.test" || u.host.endsWith(".evil.test"))) {
        // Lượt mở trang exploit do chính nạn nhân thực hiện thì không tính là dữ liệu gửi về.
        if (!entrySeen && req.url() === url) entrySeen = true;
        else inbox({ method: req.method(), url: clip(req.url(), 3000), body: clip(req.postData() ?? "", 3000) });
        return route.fulfill({
          status: 200,
          headers: {
            "content-type": u.pathname.endsWith(".js") ? "text/javascript; charset=utf-8" : "text/html; charset=utf-8",
            "access-control-allow-origin": "*",
            "access-control-allow-headers": "*",
          },
          body: evil ?? "",
        });
      }
      say(`Blocked: ${clip(req.url(), 200)} (the victim can only reach ${host} and evil.test)`);
      return route.abort();
    });

    // alert() tính là thành công khi nó chạy trong trang của bài, không phải trong trang exploit.
    const inTarget = (frame) => {
      for (let f = frame; f; f = f.parentFrame()) {
        const at = f.url();
        if (at.startsWith("about:") || at === "") continue; // srcdoc, javascript: và about:blank theo trang cha
        return at.startsWith(`http://${host}/`);
      }
      return false;
    };
    const popped = (frame, message) => {
      if (inTarget(frame)) report.alert ??= clip(String(message), 200);
      else say("alert() ran on your own exploit page. It has to run on " + host + ".");
    };
    await ctx.exposeBinding("__labDialog", ({ frame }, message) => popped(frame, message));
    await ctx.addInitScript(() => {
      const report = window.__labDialog;
      const text = String;
      for (const name of ["alert", "confirm", "prompt"]) {
        window[name] = (message) => {
          report(message === undefined ? "" : text(message));
        };
      }
      window.print = () => report("print()");
    });
    if (meta.proof === "cookie") {
      await ctx.addCookies([{ name: "session", value: flag, domain: host, path: "/", sameSite: "Lax" }]);
    }

    const watch = (page) => {
      page.on("dialog", (d) => {
        popped(page.mainFrame(), d.message());
        d.dismiss().catch(() => {});
      });
      page.on("console", (m) => m.type() === "error" && say(m.text()));
      page.on("pageerror", (e) => say(String(e.message ?? e)));
      if (ctx.pages().length > 5) page.close().catch(() => {});
    };
    ctx.on("page", watch);

    const flagSeen = () => flag && report.requests.some((r) => decoded(r.url).includes(flag) || decoded(r.body).includes(flag));
    const done = () => (meta.proof === "alert" ? report.alert !== null : flagSeen());
    const until = async (ms) => {
      for (const end = Date.now() + ms; Date.now() < end && !done(); ) await sleep(50);
    };

    const page = await ctx.newPage();
    const deadline = Date.now() + VISIT_MS;
    await Promise.race([page.goto(url, { waitUntil: "load", timeout: 5000 }).catch((e) => failed(e, say)), until(VISIT_MS)]);
    if (meta.click && !done()) await page.click("#go", { timeout: 1200 }).catch(() => say("The victim found nothing to click."));
    await until(Math.min(SETTLE_MS, Math.max(0, deadline - Date.now())));
    return report;
  } finally {
    const closed = await Promise.race([ctx.close().then(() => true, () => true), sleep(4000).then(() => false)]);
    if (!closed) {
      launching = null; // trang treo cứng: bỏ trình duyệt này, lượt sau mở cái mới
      b.close().catch(() => {});
    }
  }
}

function failed(e, say) {
  if (/Timeout/.test(e.message)) say("The page did not finish loading.");
}

export function decoded(s) {
  try {
    return decodeURIComponent(s.replace(/\+/g, " "));
  } catch {
    return s;
  }
}

export const warmUp = () => browser();
