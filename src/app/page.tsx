import Link from "next/link";
import { CHALLENGES, LEVELS, TOTAL_POINTS } from "@/lib/challenges";
import { LEVEL_DOT, LEVEL_TEXT } from "@/lib/levels";
import { playerIdOf, progressOf, requireUsername } from "@/lib/player";

export const dynamic = "force-dynamic";

export default async function Home() {
  const session = await requireUsername("/");
  const progress = session ? await progressOf(await playerIdOf(session.user.id)) : null;
  const solved = new Set(progress?.solvedIds ?? []);
  const pct = progress ? Math.round((progress.points / TOTAL_POINTS) * 100) : 0;

  return (
    <main className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
      <section className="pt-14 pb-12 sm:pt-20">
        <p className="font-mono text-[clamp(1.1rem,3.4vw,2.2rem)] leading-snug tracking-tight">
          <span className="text-muted">&lt;img src=x onerror=</span>
          <span className="text-ink">steal</span>
          <span className="text-muted">()&gt;</span>
          <span className="caret" aria-hidden />
        </p>
        <p className="mt-5 max-w-xl text-muted">
          40 cross-site scripting challenges. Each one runs in a sandboxed browser you can send a victim to. Land the
          payload, read what comes back, submit the flag.
        </p>
        {progress && (
          <div className="mt-10 max-w-md">
            <div className="flex items-baseline justify-between text-sm">
              <span>
                <b className="font-medium">{solved.size}</b>
                <span className="text-muted">/40 solved</span>
              </span>
              <span className="text-muted">
                <b className="font-medium text-ink">{progress.points.toLocaleString("en-US")}</b> /{" "}
                {TOTAL_POINTS.toLocaleString("en-US")} points
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-wash" aria-hidden>
              <div className="h-full rounded-full bg-signal" style={{ width: `${pct}%` }} />
            </div>
          </div>
        )}
      </section>

      <div className="space-y-12">
        {Object.entries(LEVELS).map(([key, lv]) => {
          const list = CHALLENGES.filter((c) => c.level === key);
          const done = list.filter((c) => solved.has(c.id)).length;
          return (
            <section key={key} aria-labelledby={`lv-${key}`}>
              <div className="flex items-baseline gap-3 border-b border-rule pb-2">
                <span className={`size-2 shrink-0 translate-y-[-1px] rounded-full ${LEVEL_DOT[key]}`} aria-hidden />
                <h2 id={`lv-${key}`} className="text-lg font-bold">{lv.label}</h2>
                <span className="text-sm text-muted">{lv.points} points each</span>
                {progress && <span className="ml-auto text-sm text-muted">{done}/10</span>}
              </div>
              <ul className="grid gap-x-10 md:grid-cols-2">
                {list.map((c) => {
                  const isDone = solved.has(c.id);
                  return (
                    <li key={c.id} className="border-b border-rule/70">
                      <Link href={`/c/${c.id}`} className="group flex items-center gap-4 py-3">
                        <span className="w-9 font-mono text-sm text-muted">{c.id}</span>
                        <span className="flex-1 group-hover:underline group-hover:underline-offset-4">{c.title}</span>
                        {isDone && (
                          <span className={`text-sm font-medium ${LEVEL_TEXT[key]}`} aria-label="Solved">✓</span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </main>
  );
}
