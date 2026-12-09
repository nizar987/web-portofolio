"use client";

import { Check, Loader2 } from "lucide-react";
import { FormEvent, useId, useState } from "react";
import { publicApiUrl } from "@/lib/shop";

type FormState = "idle" | "submitting" | "done" | "error";

interface PreorderFormProps {
  slug: string;
  productName: string;
}

// Mirrors the limits in apps/api/src/shop/checkout.dto.ts (PreorderDto).
const LIMITS = { name: 80, email: 120 };

const fieldClass =
  "w-full rounded-xl border border-ink-line-strong bg-ink px-4 py-2.5 text-sm text-paper outline-none transition-colors duration-200 placeholder:text-paper-faint hover:border-paper-faint focus:border-signal focus-visible:outline-none";

/** Shows only validation and rate-limit messages from the API; anything else gets a generic line. */
async function messageFrom(response: Response): Promise<string> {
  if (response.status !== 400 && response.status !== 429) return "";
  const body = (await response.json().catch(() => null)) as { message?: string | string[] } | null;
  return (Array.isArray(body?.message) ? body.message[0] : body?.message) ?? "";
}

export function PreorderForm({ slug, productName }: PreorderFormProps) {
  const [state, setState] = useState<FormState>("idle");
  const [error, setError] = useState("");
  const id = useId();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setState("submitting");
    try {
      const response = await fetch(`${publicApiUrl}/shop/preorders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug,
          name: String(form.get("name") ?? "").trim(),
          email: String(form.get("email") ?? "").trim()
        })
      });
      if (response.ok) {
        setState("done");
        return;
      }
      setError(await messageFrom(response));
    } catch {
      setError("");
    }
    setState("error");
  }

  if (state === "done") {
    return (
      <p className="flex items-start gap-2 rounded-xl border border-ok/30 bg-ok/10 px-4 py-3 text-sm text-paper" role="status">
        <Check aria-hidden="true" className="mt-0.5 shrink-0 text-ok" size={16} />
        You&apos;re on the list for {productName}. I&apos;ll email you when it launches or there&apos;s real progress.
      </p>
    );
  }

  const submitting = state === "submitting";

  return (
    <form aria-label={`Pre-order ${productName}`} className="space-y-3" onSubmit={handleSubmit}>
      <div>
        <label className="sr-only" htmlFor={`${id}-email`}>
          Email
        </label>
        <input autoComplete="email" className={fieldClass} id={`${id}-email`} maxLength={LIMITS.email} name="email" placeholder="you@email.com" required type="email" />
      </div>
      <div className="flex gap-2">
        <label className="sr-only" htmlFor={`${id}-name`}>
          Name (optional)
        </label>
        <input autoComplete="name" className={fieldClass} id={`${id}-name`} maxLength={LIMITS.name} name="name" placeholder="Name (optional)" type="text" />
        <button
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-signal px-5 text-sm font-medium text-signal-ink transition-colors duration-200 hover:bg-signal-soft disabled:cursor-wait disabled:opacity-70"
          disabled={submitting}
          type="submit"
        >
          {submitting ? <Loader2 aria-hidden="true" className="animate-spin" size={16} /> : null}
          Pre-order
        </button>
      </div>
      <p aria-live="polite" className="text-sm text-paper-faint">
        {state === "error" ? (
          <span className="text-danger">{error || "Could not sign you up right now. Please try again."}</span>
        ) : (
          "Free, no payment. Your email is only used for news about this app."
        )}
      </p>
    </form>
  );
}
