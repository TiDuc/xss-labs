import AuthPage, { type SearchParams } from "@/components/AuthPage";

export const dynamic = "force-dynamic";

export default function SignupPage({ searchParams }: { searchParams: SearchParams }) {
  return <AuthPage mode="signup" searchParams={searchParams} />;
}
