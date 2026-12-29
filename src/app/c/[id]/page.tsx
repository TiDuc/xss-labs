import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CHALLENGES, LEVELS } from "@/lib/challenges";
import { LEVEL_DOT } from "@/lib/levels";
import { playerIdOf, progressOf, requireUsername } from "@/lib/player";
import ChallengePlay from "./ChallengePlay";

export const dynamic = "force-dynamic";

export default async function ChallengePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const idx = CHALLENGES.findIndex((c) => c.id === id);
  if (idx < 0) notFound();
  const ch = CHALLENGES[idx];

  const session = await requireUsername(`/c/${id}`);
  if (!session) redirect(`/login?next=${encodeURIComponent(`/c/${id}`)}`);
  const { solvedIds } = await progressOf(await playerIdOf(session.user.id));
  const next = CHALLENGES[idx + 1];

  const base = (process.env.BETTER_AUTH_URL ?? "").replace(/\/$/, "");
  const cookieName = (base.startsWith("https://") ? "__Secure-" : "") + "better-auth.session_token";

  return (
    <main className="mx-auto max-w-6xl px-4 pt-8 pb-24 sm:px-6">
      <Link href="/" className="text-sm text-muted hover:text-ink">All challenges</Link>
      <div className="mt-4 flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <span className="font-mono text-muted">{ch.id}</span>
        <h1 className="text-2xl font-bold">{ch.title}</h1>
        <span className="flex items-center gap-2 text-sm text-muted">
          <span className={`size-2 rounded-full ${LEVEL_DOT[ch.level]}`} aria-hidden />
          {LEVELS[ch.level].label}, {ch.points} points
        </span>
      </div>
      <p className="mt-3 max-w-2xl text-muted">{ch.goal}</p>

      <ChallengePlay
        id={ch.id}
        points={ch.points}
        start={ch.start}
        proof={ch.proof}
        evil={ch.evil}
        solved={solvedIds.includes(ch.id)}
        labBase={`${base}/lab`}
        cookieName={cookieName}
        next={next ? { id: next.id, title: next.title } : null}
      />
    </main>
  );
}
