import AuthPage, { type SearchParams } from "@/components/AuthPage";

export const dynamic = "force-dynamic";

export default function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  return <AuthPage mode="signin" searchParams={searchParams} />;
}
