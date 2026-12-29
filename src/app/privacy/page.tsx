import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy policy | XSS Lab" };

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-2xl space-y-5 px-4 pt-12 pb-24 sm:px-6">
      <h1 className="text-2xl font-bold">Privacy policy</h1>
      <p className="text-sm text-muted">Last updated: December 22, 2026</p>
      <p>XSS Lab is a free training site for practicing cross-site scripting on deliberately vulnerable pages. It keeps only what it needs to run.</p>

      <h2 className="pt-4 text-lg font-bold">What we store</h2>
      <ul className="list-disc space-y-1 pl-5">
        <li>Your username, which appears on the public scoreboard.</li>
        <li>Your email address, used to log you in. It is never shown to other players.</li>
        <li>A hash of your password, if you sign up with a password. The password itself is never stored.</li>
        <li>Which challenges you solved and when.</li>
        <li>For each login session: a session cookie, the IP address and the browser user agent.</li>
        <li>Whatever you type into the lab challenges, kept only in your own area of the lab database.</li>
      </ul>

      <h2 className="pt-4 text-lg font-bold">The assistant</h2>
      <p>
        When you use the assistant, your messages, the challenge you are on and the lab URL you are trying are sent to
        our AI provider (River, api.river.ai) to write the reply. We do not store the conversation; it stays in your
        browser tab until you close it.
      </p>

      <h2 className="pt-4 text-lg font-bold">How we use it</h2>
      <p>Only to run the site: log you in, record your solves and show the scoreboard. We do not sell or share it, and there are no ads or third-party trackers.</p>

      <h2 className="pt-4 text-lg font-bold">Deleting your data</h2>
      <p>Ask the lab organizer to delete your account. Your account, sessions and scores are then removed.</p>
    </main>
  );
}
