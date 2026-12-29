import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { playerIdOf } from "@/lib/player";
import { allow } from "@/lib/rate-limit";

// Reverse proxy /lab/* -> container lab (các trang có lỗ hổng). Lab không mở cổng ra ngoài.
// Trang lab luôn hiển thị trong iframe sandbox KHÔNG có allow-same-origin: payload chạy được
// nhưng origin là null, nên không đọc nổi cookie đăng nhập của hub. Cookie đó cũng bị lọc ở đây.
export const dynamic = "force-dynamic";

const LAB_URL = process.env.LAB_URL ?? "http://lab:4000";
const LAB_KEY = process.env.LAB_PROXY_KEY ?? "";
const MAX_BODY = 64 * 1024;
const DROP_REQ = new Set([
  "host", "connection", "keep-alive", "transfer-encoding", "upgrade", "proxy-connection", "te", "trailer",
  "content-length", "accept-encoding", "cookie", "x-forwarded-host", "x-forwarded-proto", "forwarded",
]);
const DROP_RES = new Set(["connection", "keep-alive", "transfer-encoding", "content-encoding", "content-length", "set-cookie"]);

async function handle(req: NextRequest): Promise<Response> {
  const session = await auth.api.getSession({ headers: req.headers });
  const wantsHtml = req.method === "GET" && (req.headers.get("accept") ?? "").includes("text/html");
  if (!session) {
    if (wantsHtml) {
      const next = req.nextUrl.pathname + req.nextUrl.search;
      return NextResponse.redirect(new URL("/login?next=" + encodeURIComponent(next), req.url));
    }
    return new NextResponse("Log in first (send your session cookie).\n", { status: 401 });
  }
  if (!LAB_KEY) return new NextResponse("LAB_PROXY_KEY is not set on the server.\n", { status: 500 });

  // Chỉ cho /lab/p/<id>/...  — mọi đường dẫn khác (vd /visit) phải đi qua API của hub.
  const path = req.nextUrl.pathname.replace(/^\/lab/, "") || "/";
  if (!/^\/p\/[a-z]\d\d(\/|$)/.test(path)) return new NextResponse("Not found\n", { status: 404 });
  if (!allow("lab:" + session.user.id, 120, 30)) {
    return new NextResponse("Too many requests, slow down.\n", { status: 429, headers: { "Retry-After": "2" } });
  }

  const headers = new Headers();
  req.headers.forEach((value, key) => {
    if (DROP_REQ.has(key) || key.startsWith("x-lab-") || key.startsWith("cf-") || key.startsWith("tailscale-") || key === "cdn-loop") return;
    headers.set(key, value);
  });
  headers.set("x-lab-key", LAB_KEY);
  headers.set("x-lab-player", String(await playerIdOf(session.user.id)));

  let body: ArrayBuffer | undefined;
  if (req.method !== "GET" && req.method !== "HEAD") {
    body = await req.arrayBuffer();
    if (body.byteLength > MAX_BODY) return new NextResponse("Request body too large.\n", { status: 413 });
  }

  let upstream: Response;
  try {
    upstream = await fetch(LAB_URL + path + req.nextUrl.search, {
      method: req.method, headers, body, redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(15_000),
    });
  } catch (e) {
    const timeout = e instanceof Error && e.name === "TimeoutError";
    return new NextResponse(timeout ? "The lab took too long.\n" : "The lab is not ready yet. Try again in a minute.\n", { status: timeout ? 504 : 502 });
  }

  const out = new Headers();
  upstream.headers.forEach((value, key) => {
    if (!DROP_RES.has(key)) out.set(key, value);
  });
  out.set("cache-control", "no-store");
  out.set("x-robots-tag", "noindex");
  return new Response(req.method === "HEAD" ? null : upstream.body, { status: upstream.status, headers: out });
}

export { handle as GET, handle as POST, handle as HEAD };
