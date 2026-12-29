import { NextRequest, NextResponse } from "next/server";
import { CHALLENGES } from "@/lib/challenges";
import { flagOf } from "@/lib/flags";
import { getSession, playerIdOf } from "@/lib/player";
import { allow } from "@/lib/rate-limit";

// Gửi link của người chơi cho trình duyệt nạn nhân (chạy trong container lab). Lab chấm và trả báo cáo.
export const dynamic = "force-dynamic";

const LAB_URL = process.env.LAB_URL ?? "http://lab:4000";
const LAB_KEY = process.env.LAB_PROXY_KEY ?? "";
const BY_ID = new Map(CHALLENGES.map((c) => [c.id, c]));

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Log in first." }, { status: 401 });
  if (!LAB_KEY) return NextResponse.json({ error: "LAB_PROXY_KEY is not set on the server." }, { status: 500 });
  // Nạn nhân mở một trình duyệt thật cho mỗi lượt: đắt hơn nhiều so với một request. Siết chặt hơn.
  if (!allow("visit:" + session.user.id, 4, 1 / 4)) {
    return NextResponse.json({ error: "Give the victim a moment, then send again." }, { status: 429 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) ?? {};
  } catch {
    return NextResponse.json({ error: "Body must be JSON." }, { status: 400 });
  }
  const id = String(body.id ?? "");
  const ch = BY_ID.get(id);
  if (!ch) return NextResponse.json({ error: "Unknown challenge." }, { status: 400 });
  const url = typeof body.url === "string" ? body.url : "";
  const evil = typeof body.evil === "string" ? body.evil : "";

  const playerId = await playerIdOf(session.user.id);
  const flag = flagOf(id, playerId);
  // Bài alert không có kênh rò rỉ, nên không nhét flag vào cookie/trang của nạn nhân.
  const seedFlag = ch.proof === "alert" ? null : flag;

  let upstream: Response;
  try {
    upstream = await fetch(LAB_URL + "/visit", {
      method: "POST",
      headers: { "content-type": "application/json", "x-lab-key": LAB_KEY, "x-lab-player": String(playerId) },
      body: JSON.stringify({ id, url, evil, flag: seedFlag }),
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });
  } catch (e) {
    const timeout = e instanceof Error && e.name === "TimeoutError";
    return NextResponse.json({ error: timeout ? "The victim took too long." : "The lab is not ready. Try again." }, { status: timeout ? 504 : 502 });
  }
  const report = await upstream.json().catch(() => ({ error: "The lab sent a bad response." }));
  if (!upstream.ok) return NextResponse.json(report, { status: upstream.status });

  // alert: thắng khi alert() chạy trong trang của bài. cookie/page: thắng khi flag lộ ra evil.test.
  // Flag có thể bị URL-encode trong request (vd encodeURIComponent), nên so cả bản thô lẫn bản đã giải mã.
  const sent = JSON.stringify(report.requests ?? "");
  const won = ch.proof === "alert" ? report.alert != null : flag != null && (sent.includes(flag) || safeDecode(sent).includes(flag));
  // Chỉ trả flag khi đã khai thác thành công. Với bài alert, đây là cách duy nhất người chơi lấy được flag.
  return NextResponse.json({ ...report, won, flag: won && flag ? flag : undefined });
}

function safeDecode(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}
