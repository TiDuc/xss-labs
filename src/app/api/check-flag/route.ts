import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { solves } from "@/db/schema";
import { CHALLENGES } from "@/lib/challenges";
import { checkFlag } from "@/lib/flags";
import { getSession, playerIdOf, progressOf } from "@/lib/player";
import { allow } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const KNOWN = new Set(CHALLENGES.map((c) => c.id));

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Log in to submit flags." }, { status: 401 });
  // 10 lần liên tiếp, sau đó 1 lần mỗi 6 giây: đủ cho người gõ tay, chặn dò flag hàng loạt.
  if (!allow("flag:" + session.user.id, 10, 1 / 6)) {
    return NextResponse.json({ error: "Too many submissions. Wait a few seconds." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Body must be JSON." }, { status: 400 });
  }
  const b = (body ?? {}) as Record<string, unknown>;
  const challengeId = String(b.challengeId ?? "").trim();
  const flag = String(b.flag ?? "").trim();

  if (!KNOWN.has(challengeId)) return NextResponse.json({ error: "Unknown challenge." }, { status: 400 });
  if (!flag) return NextResponse.json({ error: "Paste a flag first." }, { status: 400 });

  const playerId = await playerIdOf(session.user.id);
  const correct = checkFlag(challengeId, playerId, flag);
  if (correct) await db.insert(solves).values({ playerId, challengeId }).onConflictDoNothing();
  const { solvedIds, points } = await progressOf(playerId);
  return NextResponse.json({ correct, solvedIds, points });
}
