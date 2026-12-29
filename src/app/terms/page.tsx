import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Terms of service | XSS Lab" };

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-2xl space-y-5 px-4 pt-12 pb-24 sm:px-6">
      <h1 className="text-2xl font-bold">Terms of service</h1>
      <p className="text-sm text-muted">Last updated: December 22, 2026</p>
      <p>XSS Lab is a free training site. The challenges are deliberately vulnerable so you can learn cross-site scripting safely.</p>

      <h2 className="pt-4 text-lg font-bold">Fair play</h2>
      <ul className="list-disc space-y-1 pl-5">
        <li>Attack only the challenge pages (the *.xss.test hosts in the lab). The rest of the site, the servers and other players are off limits.</li>
        <li>Do not try to slow down or crash the lab for others. Requests are rate-limited, and each victim visit is time-boxed.</li>
        <li>Do not share flags. One account per person.</li>
        <li>Use what you learn only on systems you own or have written permission to test.</li>
      </ul>

      <h2 className="pt-4 text-lg font-bold">Accounts</h2>
      <p>The organizer may reset scores, or remove accounts that break these rules. The site is provided as is, without any guarantee that it stays online.</p>

      <p>
        How your data is handled: see the{" "}
        <Link href="/privacy" className="underline underline-offset-4">
          privacy policy
        </Link>
        .
      </p>
    </main>
  );
}
