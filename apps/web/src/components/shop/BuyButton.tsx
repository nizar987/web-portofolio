"use client";

import { ArrowUpRight, Loader2 } from "lucide-react";
import { FormEvent, useId, useState } from "react";
import { formatPrice, publicApiUrl } from "@/lib/shop";

type BuyState = "closed" | "open" | "submitting" | "error";

interface BuyButtonProps {
  slug: string;
  productName: string;
  label: string;
  price: number;
  fallbackEmail: string;
}

interface Quote {
  discount: number;
  finalPrice: number;
  coupon: string;
}

// Mirrors the limits in apps/api/src/shop/checkout.dto.ts.
const LIMITS = { name: 80, email: 120, coupon: 32 };

const fieldClass =
  "w-full rounded-xl border border-ink-line-strong bg-ink px-4 py-2.5 text-sm text-paper outline-none transition-colors duration-200 placeholder:text-paper-faint hover:border-paper-faint focus:border-signal focus-visible:outline-none";
const buttonClass =
  "inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-signal font-medium text-signal-ink transition-colors duration-200 hover:bg-signal-soft disabled:cursor-wait disabled:opacity-70";

/** Turns an API error body into text a buyer can act on; only coupon, validation and rate-limit messages are shown. */
async function messageFrom(response: Response): Promise<string> {
  if (response.status !== 400 && response.status !== 404 && response.status !== 429) return "";
  const body = (await response.json().catch(() => null)) as { message?: string | string[] } | null;
  const message = Array.isArray(body?.message) ? body.message[0] : body?.message;
  return message ?? "";
}

export function BuyButton({ slug, productName, label, price, fallbackEmail }: BuyButtonProps) {
  const [state, setState] = useState<BuyState>("closed");
  const [error, setError] = useState("");
  const [coupon, setCoupon] = useState("");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [couponMessage, setCouponMessage] = useState("");
  const [checkingCoupon, setCheckingCoupon] = useState(false);
  const id = useId();

  async function applyCoupon() {
    const code = coupon.trim();
    if (!code) return;
    setCheckingCoupon(true);
    setCouponMessage("");
    try {
      const response = await fetch(`${publicApiUrl}/shop/quote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, coupon: code })
      });
      if (response.ok) {
        setQuote((await response.json()) as Quote);
      } else {
        setQuote(null);
        setCouponMessage((await messageFrom(response)) || "The coupon could not be checked.");
      }
    } catch {
      setQuote(null);
      setCouponMessage("The coupon could not be checked.");
    } finally {
      setCheckingCoupon(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const code = coupon.trim();
    setState("submitting");

    try {
      const response = await fetch(`${publicApiUrl}/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug,
          name: String(formData.get("name") ?? "").trim(),
          email: String(formData.get("email") ?? "").trim(),
          ...(code ? { coupon: code } : {})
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

  if (state === "closed") {
    return (
      <button className={buttonClass} onClick={() => setState("open")} type="button">
        {label}
        <span className="sr-only">{productName}</span>
        <ArrowUpRight aria-hidden="true" size={16} />
      </button>
    );
  }

  const submitting = state === "submitting";
  const total = quote?.coupon === coupon.trim().toUpperCase() ? quote.finalPrice : price;

  return (
    <form aria-label={`Buy ${productName}`} className="space-y-3" onSubmit={handleSubmit}>
      <label className="sr-only" htmlFor={`${id}-name`}>
        Your name
      </label>
      <input autoComplete="name" autoFocus className={fieldClass} id={`${id}-name`} maxLength={LIMITS.name} name="name" placeholder="Your name" required type="text" />
      <label className="sr-only" htmlFor={`${id}-email`}>
        Email for delivery
      </label>
      <input autoComplete="email" className={fieldClass} id={`${id}-email`} maxLength={LIMITS.email} name="email" placeholder="Email for delivery" required type="email" />

      <div className="flex gap-2">
        <label className="sr-only" htmlFor={`${id}-coupon`}>
          Coupon code (optional)
        </label>
        <input
          autoCapitalize="characters"
          className={`${fieldClass} uppercase placeholder:normal-case`}
          id={`${id}-coupon`}
          maxLength={LIMITS.coupon}
          onChange={(event) => {
            setCoupon(event.target.value);
            setCouponMessage("");
          }}
          placeholder="Coupon (optional)"
          type="text"
          value={coupon}
        />
        <button
          className="shrink-0 rounded-xl border border-ink-line-strong px-4 text-sm text-paper transition-colors hover:border-paper-faint disabled:opacity-50"
          disabled={!coupon.trim() || checkingCoupon}
          onClick={() => void applyCoupon()}
          type="button"
        >
          {checkingCoupon ? "Checking…" : "Apply"}
        </button>
      </div>
      <p aria-live="polite" className="text-sm">
        {couponMessage ? <span className="text-danger">{couponMessage}</span> : null}
        {!couponMessage && quote?.coupon === coupon.trim().toUpperCase() ? (
          <span className="text-ok">
            {quote.coupon} applied: −{formatPrice(quote.discount)}
          </span>
        ) : null}
      </p>

      <button className={buttonClass} disabled={submitting} type="submit">
        {submitting ? <Loader2 aria-hidden="true" className="animate-spin" size={16} /> : null}
        {submitting ? "Creating payment…" : `Pay ${formatPrice(total)} with QRIS`}
      </button>
      <p aria-live="polite" className="text-sm text-paper-faint">
        {state === "error" ? (
          <span className="text-danger">
            {error || "Payment could not be started."}{" "}
            <a className="underline underline-offset-4" href={`mailto:${fallbackEmail}?subject=${encodeURIComponent(`Order: ${productName}`)}`}>
              Order by email instead
            </a>
            .
          </span>
        ) : (
          "You'll pay on a secure KQRIS page. Access is sent to this email."
        )}
      </p>
    </form>
  );
}
