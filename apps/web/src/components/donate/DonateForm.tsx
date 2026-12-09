"use client";

import { Heart, Loader2 } from "lucide-react";
import { FormEvent, useId, useState } from "react";
import { DONATION_LIMITS, DONATION_PRESETS } from "@/lib/donations";
import { formatPrice, publicApiUrl } from "@/lib/shop";

type FormState = "idle" | "submitting" | "error";

interface DonateFormProps {
  fallbackEmail: string;
}

const fieldClass =
  "w-full rounded-xl border border-ink-line-strong bg-ink px-4 py-2.5 text-sm text-paper outline-none transition-colors duration-200 placeholder:text-paper-faint hover:border-paper-faint focus:border-signal focus-visible:outline-none";
const labelClass = "mb-2 block font-mono text-meta uppercase text-paper-dim";
const shortRupiah = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });

/** Shows only validation and rate-limit messages from the API; anything else gets a generic line. */
async function messageFrom(response: Response): Promise<string> {
  if (response.status !== 400 && response.status !== 429) return "";
  const body = (await response.json().catch(() => null)) as { message?: string | string[] } | null;
  return (Array.isArray(body?.message) ? body.message[0] : body?.message) ?? "";
}

export function DonateForm({ fallbackEmail }: DonateFormProps) {
  const [amountText, setAmountText] = useState(String(DONATION_PRESETS[1]));
  const [state, setState] = useState<FormState>("idle");
  const [error, setError] = useState("");
  const id = useId();

  const amount = Number(amountText.replace(/\D/g, "")) || 0;
  const amountValid = amount >= DONATION_LIMITS.min && amount <= DONATION_LIMITS.max;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!amountValid) return;
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    const message = String(form.get("message") ?? "").trim();
    setState("submitting");

    try {
      const response = await fetch(`${publicApiUrl}/donations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount,
          email: String(form.get("email") ?? "").trim(),
          ...(name ? { name } : {}),
          ...(message ? { message } : {})
        })
      });
      if (response.ok) {
        const result = (await response.json().catch(() => null)) as { paymentLink?: string } | null;
        if (result?.paymentLink) {
          window.location.assign(result.paymentLink);
          return;
        }
      }
      setError(response.ok ? "" : await messageFrom(response));
    } catch {
      setError("");
    }
    setState("error");
  }

  const submitting = state === "submitting";

  return (
    <form aria-label="Donate" className="space-y-5" onSubmit={handleSubmit}>
      <fieldset>
        <legend className={labelClass}>Amount</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {DONATION_PRESETS.map((preset) => (
            <button
              aria-pressed={amount === preset}
              className={`h-11 rounded-xl border text-sm tabular-nums transition-colors ${
                amount === preset ? "border-signal bg-signal/10 text-paper" : "border-ink-line-strong text-paper-dim hover:border-paper-faint hover:text-paper"
              }`}
              key={preset}
              onClick={() => setAmountText(String(preset))}
              type="button"
            >
              {shortRupiah.format(preset)}
            </button>
          ))}
        </div>
        <label className="sr-only" htmlFor={`${id}-amount`}>
          Other amount in Rupiah
        </label>
        <div className="relative mt-2">
          <span aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-paper-faint">
            Rp
          </span>
          <input
            aria-describedby={`${id}-amount-hint`}
            aria-invalid={amountText !== "" && !amountValid}
            className={`${fieldClass} pl-11 tabular-nums`}
            id={`${id}-amount`}
            inputMode="numeric"
            onChange={(event) => setAmountText(event.target.value.replace(/\D/g, "").slice(0, 8))}
            placeholder="Other amount"
            required
            value={amount ? shortRupiah.format(amount) : ""}
          />
        </div>
        <p className={`mt-1.5 text-xs ${amountText !== "" && !amountValid ? "text-danger" : "text-paper-faint"}`} id={`${id}-amount-hint`}>
          From {formatPrice(DONATION_LIMITS.min)} to {formatPrice(DONATION_LIMITS.max)} per payment.
        </p>
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className={labelClass} htmlFor={`${id}-name`}>
            Name <span className="normal-case text-paper-faint">(optional, shown)</span>
          </label>
          <input autoComplete="name" className={fieldClass} id={`${id}-name`} maxLength={DONATION_LIMITS.name} name="name" placeholder="Anonymous" />
        </div>
        <div>
          <label className={labelClass} htmlFor={`${id}-email`}>
            Email <span className="normal-case text-paper-faint">(never shown)</span>
          </label>
          <input autoComplete="email" className={fieldClass} id={`${id}-email`} maxLength={DONATION_LIMITS.email} name="email" placeholder="you@email.com" required type="email" />
        </div>
      </div>

      <div>
        <label className={labelClass} htmlFor={`${id}-message`}>
          Message <span className="normal-case text-paper-faint">(optional, shown)</span>
        </label>
        <textarea className={`${fieldClass} min-h-24 resize-y`} id={`${id}-message`} maxLength={DONATION_LIMITS.message} name="message" placeholder="Say hi or tell me what to build next" />
      </div>

      <button
        className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-signal font-medium text-signal-ink transition-colors duration-200 hover:bg-signal-soft disabled:cursor-not-allowed disabled:opacity-60"
        disabled={submitting || !amountValid}
        type="submit"
      >
        {submitting ? <Loader2 aria-hidden="true" className="animate-spin" size={16} /> : <Heart aria-hidden="true" size={16} />}
        {submitting ? "Creating payment…" : `Donate${amountValid ? ` ${formatPrice(amount)}` : ""} with QRIS`}
      </button>
      <p aria-live="polite" className="text-sm text-paper-faint">
        {state === "error" ? (
          <span className="text-danger">
            {error || "The payment could not be started."}{" "}
            <a className="underline underline-offset-4" href={`mailto:${fallbackEmail}?subject=${encodeURIComponent("Donation")}`}>
              Email me instead
            </a>
            .
          </span>
        ) : (
          "You'll pay on a secure KQRIS page with any bank or e-wallet app. Your email is only used to say thank you."
        )}
      </p>
    </form>
  );
}
