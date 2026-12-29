import { redirect } from "next/navigation";
import { getSession } from "@/lib/player";
import AuthForm, { type Mode } from "./AuthForm";

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

// Chỉ nhận đường dẫn nội bộ ("/..."), không cho "//evil.com".
function safeNext(v: string | string[] | undefined): string {
  const s = Array.isArray(v) ? v[0] : v;
  return s && s.startsWith("/") && !s.startsWith("//") ? s : "/";
}

// Dùng chung cho /login và /signup.
export default async function AuthPage({ mode, searchParams }: { mode: Mode; searchParams: SearchParams }) {
  const sp = await searchParams;
  const next = safeNext(sp.next);
  if (await getSession()) redirect(next);

  return (
    <main className="mx-auto max-w-sm px-4 pt-16 pb-24 sm:pt-24">
      <AuthForm mode={mode} next={next} />
    </main>
  );
}
