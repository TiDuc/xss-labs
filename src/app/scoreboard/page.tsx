import { eq } from "drizzle-orm";
import { db } from "@/db";
import { players, solves, user } from "@/db/schema";
import { displayName, getSession, pointsOf } from "@/lib/player";

export const dynamic = "force-dynamic";

export default async function Scoreboard() {
  const session = await getSession();
  const rows = await db
    .select({
      userId: user.id,
      name: user.name,
      username: user.username,
      displayUsername: user.displayUsername,
      challengeId: solves.challengeId,
      solvedAt: solves.solvedAt,
    })
    .from(solves)
    .innerJoin(players, eq(solves.playerId, players.id))
    .innerJoin(user, eq(players.userId, user.id));

  const byUser = new Map<string, { name: string; ids: string[]; last: number }>();
  for (const r of rows) {
    const cur = byUser.get(r.userId) ?? { name: displayName(r), ids: [], last: 0 };
    cur.ids.push(r.challengeId);
    cur.last = Math.max(cur.last, r.solvedAt.getTime());
    byUser.set(r.userId, cur);
  }
  // Cùng điểm thì ai đạt mốc đó sớm hơn đứng trên.
  const board = [...byUser.entries()]
    .map(([userId, v]) => ({ userId, name: v.name, solved: v.ids.length, points: pointsOf(v.ids), last: v.last }))
    .sort((a, b) => b.points - a.points || a.last - b.last)
    .slice(0, 100);

  return (
    <main className="mx-auto max-w-3xl px-4 pt-12 pb-24 sm:px-6">
      <h1 className="text-2xl font-bold">Scoreboard</h1>
      {board.length === 0 ? (
        <p className="mt-6 text-muted">No flags submitted yet. Solve the first challenge to take the top spot.</p>
      ) : (
        <table className="mt-8 w-full text-left">
          <thead className="text-sm text-muted">
            <tr className="border-b border-rule">
              <th className="w-14 py-2 font-normal">Rank</th>
              <th className="py-2 font-normal">Player</th>
              <th className="w-20 py-2 text-right font-normal">Solved</th>
              <th className="w-24 py-2 text-right font-normal">Points</th>
            </tr>
          </thead>
          <tbody>
            {board.map((r, i) => {
              const me = r.userId === session?.user.id;
              return (
                <tr key={r.userId} className={`border-b border-rule/70 ${me ? "bg-mark/60" : ""}`}>
                  <td className="py-3 font-mono text-sm text-muted">{i + 1}</td>
                  <td className="py-3">
                    {r.name}
                    {me && <span className="ml-2 text-sm text-muted">(you)</span>}
                  </td>
                  <td className="py-3 text-right font-mono text-sm">{r.solved}</td>
                  <td className="py-3 text-right font-mono text-sm">{r.points.toLocaleString("en-US")}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </main>
  );
}
