"use client";

import { Loader2, Lock } from "lucide-react";
import { FormEvent, useState } from "react";
import { login } from "@/lib/cms";

interface LoginFormProps {
  onSignedIn: () => void;
}

const fieldClass =
  "w-full rounded-xl border border-ink-line-strong bg-ink px-4 py-3 text-paper outline-none transition-colors duration-200 placeholder:text-paper-faint hover:border-paper-faint focus:border-signal focus-visible:outline-none aria-[invalid=true]:border-danger";
const labelClass = "mb-2 block font-mono text-meta uppercase text-paper-dim";

export function LoginForm({ onSignedIn }: LoginFormProps) {
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setSubmitting(true);
    const message = await login(String(formData.get("email") ?? "").trim(), String(formData.get("password") ?? ""));
    setSubmitting(false);
    if (message) {
      setError(message);
      return;
    }
    onSignedIn();
  }

  return (
    <main className="grid min-h-screen place-items-center px-gutter" id="main">
      <form
        aria-describedby="login-status"
        className="w-full max-w-sm rounded-2xl border border-ink-line bg-ink-raised p-6 sm:p-8"
        onSubmit={handleSubmit}
      >
        <p className="flex items-center gap-2 font-mono text-meta uppercase text-paper-faint">
          <Lock aria-hidden="true" className="text-signal" size={14} />
          CMS / Shop
        </p>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight text-paper">Sign in</h1>

        <div className="mt-8 space-y-5">
          <div>
            <label className={labelClass} htmlFor="cms-email">
              Email
            </label>
            <input
              aria-invalid={error ? true : undefined}
              autoComplete="username"
              autoFocus
              className={fieldClass}
              id="cms-email"
              maxLength={120}
              name="email"
              required
              type="email"
            />
          </div>
          <div>
            <label className={labelClass} htmlFor="cms-password">
              Password
            </label>
            <input
              aria-invalid={error ? true : undefined}
              autoComplete="current-password"
              className={fieldClass}
              id="cms-password"
              maxLength={200}
              name="password"
              required
              type="password"
            />
          </div>
        </div>

        <button
          className="mt-8 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-signal font-medium text-signal-ink transition-colors duration-200 hover:bg-signal-soft disabled:cursor-wait disabled:opacity-70"
          disabled={submitting}
          type="submit"
        >
          {submitting ? <Loader2 aria-hidden="true" className="animate-spin" size={16} /> : null}
          {submitting ? "Signing in…" : "Sign in"}
        </button>
        <p aria-live="polite" className="mt-4 min-h-5 text-sm text-danger" id="login-status">
          {error}
        </p>
      </form>
    </main>
  );
}
