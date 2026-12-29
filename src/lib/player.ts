import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { players, solves } from "@/db/schema";
import { auth } from "@/lib/auth";
import { CHALLENGES } from "@/lib/challenges";

export const getSession = cache(async () => auth.api.getSession({ headers: await headers() }));

type SessionUser = { username?: string | null; displayUsername?: string | null; name: string };

// Tên hiện trên giao diện/scoreboard: username (đặt lúc đăng ký).
export function displayName(u: SessionUser): string {
  return u.displayUsername || u.username || "player";
}

// Các trang bài gọi hàm này để lấy phiên; chưa đăng nhập thì trả null (trang tự chuyển tới /login).
export async function requireUsername(_next: string) {
  return getSession();
}

// Số người chơi (serial) gắn với tài khoản, tạo ở lần đầu cần tới.
// Không đổi suốt đời tài khoản nên nhớ trong bộ nhớ: proxy /lab gọi hàm này ở mọi request.
const playerIds = new Map<string, number>();

export async function playerIdOf(userId: string): Promise<number> {
  const known = playerIds.get(userId);
  if (known) return known;
  const [found] = await db.select({ id: players.id }).from(players).where(eq(players.userId, userId)).limit(1);
  if (!found) await db.insert(players).values({ userId }).onConflictDoNothing();
  const [p] = found ? [found] : await db.select({ id: players.id }).from(players).where(eq(players.userId, userId)).limit(1);
  if (!p) throw new Error("player not created");
  if (playerIds.size > 100_000) playerIds.clear();
  playerIds.set(userId, p.id);
  return p.id;
}

export async function progressOf(playerId: number) {
  const rows = await db
    .select({ challengeId: solves.challengeId })
    .from(solves)
    .where(eq(solves.playerId, playerId));
  const solvedIds = rows.map((r) => r.challengeId);
  return { solvedIds, points: pointsOf(solvedIds) };
}

export function pointsOf(ids: string[]): number {
  return ids.reduce((a, id) => a + (CHALLENGES.find((c) => c.id === id)?.points ?? 0), 0);
}
