"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export type Mode = "signin" | "signup";

export const ERRORS: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "Wrong email or password.",
  INVALID_USERNAME_OR_PASSWORD: "Wrong username or password.",
  USER_ALREADY_EXISTS: "This email already has an account. Log in instead.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "This email already has an account. Log in instead.",
  PASSWORD_TOO_SHORT: "Password needs at least 8 characters.",
  INVALID_EMAIL: "That email doesn't look right.",
  USERNAME_IS_ALREADY_TAKEN: "That username is taken. Pick another one.",
  USERNAME_TOO_SHORT: "Username needs at least 3 characters.",
  USERNAME_TOO_LONG: "Username can be at most 20 characters.",
  INVALID_USERNAME: "Username can only use letters, numbers, _ and .",
};

// Cùng luật với plugin username phía server (3-20 ký tự, chữ/số/_/.).
export const USERNAME_PATTERN = "[A-Za-z0-9_.]{3,20}";

export default function AuthForm({ mode, next }: { mode: Mode; next: string }) {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState(""); // khi log in: email hoặc username
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    const id = email.trim();
    const u = username.trim();
    const res =
      mode === "signup"
        ? await authClient.signUp.email({ email: id, password, name: u, username: u, displayUsername: u })
        : id.includes("@")
          ? await authClient.signIn.email({ email: id, password })
          : await authClient.signIn.username({ username: id, password });
    setBusy(false);
    if (res.error) {
      if (res.error.status === 429) setError("Too many attempts. Wait a minute and try again.");
      else
        setError(
          ERRORS[res.error.code ?? ""] ??
            res.error.message ??
            (mode === "signin" ? "Could not log in." : "Could not sign up.")
        );
      return;
    }
    router.push(next);
    router.refresh();
  };

  return (
    <div>
      <h1 className="text-2xl font-bold">{mode === "signin" ? "Log in" : "Sign up"}</h1>

      <form onSubmit={submit} className="mt-8 space-y-4">
        {mode === "signup" && (
          <Field label="Username" hint="3-20 letters, numbers, _ or .">
            <input
              required
              pattern={USERNAME_PATTERN}
              maxLength={20}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              spellCheck={false}
              className={inputCls}
            />
          </Field>
        )}
        <Field label={mode === "signup" ? "Email" : "Email or username"}>
          <input
            required
            type={mode === "signup" ? "email" : "text"}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete={mode === "signup" ? "email" : "username"}
            spellCheck={false}
            className={inputCls}
          />
        </Field>
        <Field label="Password">
          <input
            required
            type="password"
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
            className={inputCls}
          />
        </Field>

        {error && (
          <p role="alert" className="text-sm text-err">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-lg bg-ink py-2.5 font-medium text-paper hover:bg-ink-soft disabled:opacity-60"
        >
          {mode === "signin" ? "Log in" : "Sign up"}
        </button>
        {mode === "signup" && (
          <p className="text-xs text-muted">
            By signing up you agree to the{" "}
            <Link href="/terms" className="underline underline-offset-2">
              Terms
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className="underline underline-offset-2">
              Privacy policy
            </Link>
            .
          </p>
        )}
      </form>

      <p className="mt-6 text-sm text-muted">
        {mode === "signin" ? "No account yet? " : "Already have an account? "}
        <Link
          href={`${mode === "signin" ? "/signup" : "/login"}${next !== "/" ? `?next=${encodeURIComponent(next)}` : ""}`}
          className="font-medium text-ink underline underline-offset-4"
        >
          {mode === "signin" ? "Sign up" : "Log in"}
        </Link>
      </p>
    </div>
  );
}

export const inputCls =
  "w-full rounded-lg border border-rule bg-paper px-3 py-2.5 outline-none focus:border-ink focus-visible:outline-none";

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm text-muted">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-xs text-muted">{hint}</span>}
    </label>
  );
}
