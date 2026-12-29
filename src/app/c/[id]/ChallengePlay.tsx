"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type Report = {
  won?: boolean;
  flag?: string;
  alert?: string | null;
  requests?: { method: string; url: string; body: string }[];
  console?: string[];
  error?: string;
};

type Props = {
  id: string;
  points: number;
  start: string;
  proof: "alert" | "cookie" | "page";
  evil: "entry" | "host" | null;
  solved: boolean;
  labBase: string;
  cookieName: string;
  next: { id: string; title: string } | null;
};

const SITE = (id: string) => `http://${id}.xss.test`;

export default function ChallengePlay({ id, points, start, proof, evil, solved, labBase, cookieName, next }: Props) {
  const router = useRouter();
  const frame = useRef<HTMLIFrameElement>(null);
  const site = SITE(id);
  const [addr, setAddr] = useState(site + (start || "/"));
  const [evilSrc, setEvilSrc] = useState("");
  const [sending, setSending] = useState(false);
  const [report, setReport] = useState<Report | null>(null);
  const [won, setWon] = useState(false);
  const [flag, setFlag] = useState("");
  const [status, setStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // URL người chơi gõ (http://<id>.xss.test/...) -> đường proxy cho iframe xem thử.
  const previewSrc = useMemo(() => {
    try {
      const u = new URL(addr);
      if (u.host === `${id}.xss.test`) return `${labBase}/p/${id}${u.pathname}${u.search}`;
    } catch {
      /* địa chỉ chưa hợp lệ */
    }
    return null;
  }, [addr, id, labBase]);

  const reload = () => {
    if (frame.current && previewSrc) frame.current.src = previewSrc;
  };

  const sendToVictim = async () => {
    setSending(true);
    setReport(null);
    try {
      const payload =
        evil === "entry" ? { id, url: "http://evil.test/", evil: evilSrc } : { id, url: addr, evil: evil === "host" ? evilSrc : "" };
      const r = await fetch("/api/visit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const j: Report = await r.json();
      setReport(j);
      if (j.won) setWon(true);
      if (j.flag) setFlag(j.flag); // khai thác thành công: điền sẵn flag riêng của người chơi
    } catch {
      setReport({ error: "Could not reach the victim. Try again." });
    } finally {
      setSending(false);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setStatus(null);
    try {
      const r = await fetch("/api/check-flag", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ challengeId: id, flag }),
      });
      const j = await r.json();
      if (!r.ok) setStatus({ ok: false, msg: j.error ?? "Could not submit. Try again." });
      else if (j.correct) {
        setStatus({ ok: true, msg: `Correct. +${points} points` });
        router.refresh();
      } else setStatus({ ok: false, msg: "Wrong flag. Check every character." });
    } catch {
      setStatus({ ok: false, msg: "Connection lost. Try again." });
    } finally {
      setBusy(false);
    }
  };

  const goalLabel = proof === "alert" ? "alert() fired in the victim's page" : "the flag reached evil.test";

  return (
    <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-6">
        {/* Khung xem thử: iframe sandbox, origin null — payload chạy nhưng không chạm cookie của hub. */}
        <div className="overflow-hidden rounded-xl border border-rule">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              reload();
            }}
            className="flex items-center gap-2 border-b border-rule bg-wash px-3 py-2"
          >
            <span className="shrink-0 font-mono text-xs text-muted">victim opens</span>
            <input
              value={addr}
              onChange={(e) => setAddr(e.target.value)}
              aria-label="Victim URL"
              autoComplete="off"
              spellCheck={false}
              className="min-w-0 flex-1 rounded-md border border-transparent bg-paper px-2.5 py-1.5 font-mono text-[13px] outline-none focus:border-signal"
            />
            <button type="submit" className="shrink-0 rounded-md border border-rule bg-paper px-3 py-1.5 text-sm hover:border-muted">
              Load
            </button>
          </form>
          {previewSrc ? (
            <iframe
              ref={frame}
              src={previewSrc}
              title={`Preview ${id}`}
              sandbox="allow-scripts allow-forms allow-modals allow-popups"
              className="block h-[380px] w-full bg-paper"
            />
          ) : (
            <p className="px-3 py-6 text-sm text-muted">
              The preview shows pages on <code className="font-mono">{site}</code>. Keep that host in the address.
            </p>
          )}
          <p className="border-t border-rule px-3 py-2 text-xs text-muted">
            Preview only: it runs your payload with no cookies and no network to evil.test. The real attempt is{" "}
            <b className="font-medium text-ink">Send to victim</b>.
          </p>
        </div>

        {evil && (
          <div className="rounded-xl border border-rule p-4">
            <label className="block">
              <span className="text-sm font-medium">Your exploit page</span>
              <span className="mt-0.5 block text-xs text-muted">
                Served at <code className="font-mono">http://evil.test/</code>
                {evil === "host" ? " for any path (.js paths are JavaScript). The victim opens the challenge site." : ". The victim opens this page."}
              </span>
              <textarea
                value={evilSrc}
                onChange={(e) => setEvilSrc(e.target.value)}
                rows={5}
                spellCheck={false}
                placeholder="<script>…</script>"
                className="mt-2 w-full rounded-lg border border-rule bg-paper px-3 py-2 font-mono text-[13px] outline-none focus:border-signal"
              />
            </label>
          </div>
        )}

        <div>
          <button
            type="button"
            onClick={sendToVictim}
            disabled={sending}
            className="rounded-lg bg-signal px-5 py-2.5 font-medium text-paper hover:brightness-110 disabled:opacity-60"
          >
            {sending ? "Victim is looking…" : "Send to victim"}
          </button>
          <p className="mt-2 text-xs text-muted">A real sandboxed browser opens your link. Goal: {goalLabel}.</p>

          {report && (
            <div className="mt-4 rounded-xl border border-rule">
              {report.error ? (
                <p className="px-4 py-3 text-sm text-err">{report.error}</p>
              ) : (
                <>
                  <div className={`flex items-center gap-2 border-b border-rule px-4 py-2.5 text-sm font-medium ${report.won ? "text-ok" : "text-muted"}`}>
                    <span className={`size-2 rounded-full ${report.won ? "bg-ok" : "bg-rule"}`} aria-hidden />
                    {report.won ? "Payload landed." : "No luck yet."}
                  </div>
                  <dl className="divide-y divide-rule/70 px-4 text-sm">
                    <Row label="alert()">{report.alert != null ? <code className="font-mono text-ink">{report.alert || "(empty)"}</code> : <span className="text-muted">did not fire</span>}</Row>
                    <Row label="Sent to evil.test">
                      {report.requests?.length ? (
                        <ul className="space-y-1">
                          {report.requests.map((q, i) => (
                            <li key={i} className="font-mono text-[12.5px] break-all">
                              <span className="text-muted">{q.method} </span>
                              {q.url}
                              {q.body && <span className="text-muted"> {q.body}</span>}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <span className="text-muted">nothing</span>
                      )}
                    </Row>
                    {report.console?.length ? (
                      <Row label="Notes">
                        <ul className="space-y-1 text-muted">{report.console.map((c, i) => <li key={i}>{c}</li>)}</ul>
                      </Row>
                    ) : null}
                  </dl>
                  {report.won && proof !== "alert" && (
                    <p className="border-t border-rule px-4 py-2.5 text-xs text-muted">The flag is in what reached evil.test above. Copy it into the box.</p>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>

      <aside className="space-y-8 lg:sticky lg:top-6">
        <section>
          <h2 className="font-bold">Submit flag</h2>
          {solved ? (
            <p className="mt-3 rounded-lg bg-[#effaf4] px-3 py-2.5 text-sm text-ok">Solved.</p>
          ) : (
            <form onSubmit={submit} className="mt-3 space-y-2">
              {won && (
                <p className="rounded-lg bg-signal-soft px-3 py-2 text-xs text-ink">
                  Payload landed — your flag is filled in below. Hit Submit to score it.
                </p>
              )}
              <input
                value={flag}
                onChange={(e) => setFlag(e.target.value)}
                placeholder="XSS{...}"
                aria-label="Flag"
                autoComplete="off"
                spellCheck={false}
                className="w-full rounded-lg border border-rule px-3 py-2.5 font-mono text-sm outline-none focus:border-signal"
              />
              <button type="submit" disabled={busy || !flag.trim()} className="w-full rounded-lg bg-ink py-2.5 font-medium text-paper hover:bg-ink-soft disabled:opacity-50">
                Submit
              </button>
              {status && <p role="status" className={`text-sm ${status.ok ? "text-ok" : "text-err"}`}>{status.msg}</p>}
            </form>
          )}
          {next && (solved || status?.ok) && (
            <Link href={`/c/${next.id}`} className="mt-3 block text-sm underline underline-offset-4">Next: {next.title}</Link>
          )}
        </section>

        <details className="text-sm">
          <summary className="cursor-pointer font-bold">Use curl</summary>
          <p className="mt-3 text-muted">
            The lab needs your session cookie. In DevTools open Application, Cookies, and copy{" "}
            <code className="font-mono text-ink">{cookieName}</code>.
          </p>
          <pre className="mt-3 overflow-x-auto rounded-lg bg-wash p-3 font-mono text-xs leading-relaxed">
            {`LAB=${labBase}\nCOOKIE="${cookieName}=<value>"\ncurl -s -b "$COOKIE" "$LAB/p/${id}/"`}
          </pre>
        </details>
      </aside>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[110px_1fr] gap-3 py-2.5">
      <dt className="text-muted">{label}</dt>
      <dd className="min-w-0">{children}</dd>
    </div>
  );
}
