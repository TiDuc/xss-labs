import Link from "next/link";
import { displayName, getSession } from "@/lib/player";
import SignOutButton from "./SignOutButton";

export default async function Header() {
  const session = await getSession();
  return (
    <header className="border-b border-rule">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-4 sm:px-6">
        <Link href="/" className="font-mono text-[15px] font-semibold tracking-tight">
          xss<span className="text-signal">·</span>lab
        </Link>
        <nav className="flex gap-5 text-sm text-muted">
          <Link href="/" className="hover:text-ink">Challenges</Link>
          <Link href="/scoreboard" className="hover:text-ink">Scoreboard</Link>
        </nav>
        <div className="ml-auto flex items-center gap-4 text-sm">
          {session ? (
            <>
              <span className="hidden max-w-40 truncate sm:inline">{displayName(session.user)}</span>
              <SignOutButton />
            </>
          ) : (
            <>
              <Link href="/login" className="text-muted hover:text-ink">Log in</Link>
              <Link href="/signup" className="rounded-lg bg-ink px-3.5 py-1.5 font-medium text-paper hover:bg-ink-soft">Sign up</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
