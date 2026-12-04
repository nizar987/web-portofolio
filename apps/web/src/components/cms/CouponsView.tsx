"use client";

import { Loader2, Trash2 } from "lucide-react";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { formatDateTime, formatRupiah } from "@/lib/cms";
import {
  createCoupon,
  deleteCoupon,
  listCoupons,
  listProducts,
  setCouponActive,
  type AdminCoupon,
  type AdminProduct,
  type CouponInput,
  type CouponKind
} from "@/lib/cms-shop";
import { dangerButtonClass, fieldClass, labelClass, primaryButtonClass, runAction } from "./ui";

interface CouponsViewProps {
  token: string;
  onSessionExpired: () => void;
}

const th = "px-4 py-3 text-left font-mono text-meta font-normal uppercase text-paper-faint";
const td = "px-4 py-3.5 align-top";

function inputFrom(form: FormData): CouponInput {
  const expires = String(form.get("expiresAt") ?? "");
  const maxUses = String(form.get("maxUses") ?? "");
  return {
    code: String(form.get("code") ?? "").trim().toUpperCase(),
    productSlug: String(form.get("productSlug") ?? "") || null,
    kind: String(form.get("kind")) as CouponKind,
    value: Number(form.get("value")),
    // A date picks the whole day, so the coupon ends at the end of it (local time).
    expiresAt: expires ? new Date(`${expires}T23:59:59`).toISOString() : null,
    maxUses: maxUses ? Number(maxUses) : null
  };
}

const discountLabel = (coupon: AdminCoupon) => (coupon.kind === "percent" ? `${coupon.value}%` : formatRupiah(coupon.value));

export function CouponsView({ token, onSessionExpired }: CouponsViewProps) {
  const [coupons, setCoupons] = useState<AdminCoupon[] | null>(null);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [kind, setKind] = useState<CouponKind>("percent");
  const [error, setError] = useState("");
  const [formMessage, setFormMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError("");
    const result = await runAction(() => Promise.all([listCoupons(token), listProducts(token)]), onSessionExpired, setError);
    if (!result) return;
    setCoupons(result[0]);
    setProducts(result[1]);
  }, [token, onSessionExpired]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const input = inputFrom(new FormData(form));
    setBusy(true);
    setFormMessage(null);
    const created = await runAction(() => createCoupon(token, input), onSessionExpired, (text) => setFormMessage({ kind: "error", text }));
    setBusy(false);
    if (!created) return;
    form.reset();
    setKind("percent");
    setFormMessage({ kind: "ok", text: `Coupon ${created.code} created.` });
    await load();
  }

  async function act(action: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    await runAction(action, onSessionExpired, setError);
    await load();
    setBusy(false);
  }

  const productName = (slug: string | null) => (slug ? (products.find((item) => item.slug === slug)?.name ?? slug) : "All apps");

  return (
    <>
      <h1 className="text-title font-semibold text-paper">Coupons</h1>

      <form className="mt-8 rounded-2xl border border-ink-line p-6" onSubmit={handleCreate}>
        <h2 className="font-mono text-meta uppercase text-paper-dim">New coupon</h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className={labelClass} htmlFor="coupon-code">
              Code
            </label>
            <input
              aria-describedby="coupon-code-hint"
              className={`${fieldClass} font-mono uppercase`}
              id="coupon-code"
              maxLength={32}
              minLength={3}
              name="code"
              pattern="[A-Za-z0-9_\-]{3,32}"
              placeholder="LAUNCH20"
              required
            />
            <p className="mt-1.5 text-xs text-paper-faint" id="coupon-code-hint">
              3 to 32 letters, numbers, - or _.
            </p>
          </div>
          <div>
            <label className={labelClass} htmlFor="coupon-product">
              Applies to
            </label>
            <select className={fieldClass} defaultValue="" id="coupon-product" name="productSlug">
              <option value="">All apps</option>
              {products.map((product) => (
                <option key={product.slug} value={product.slug}>
                  {product.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass} htmlFor="coupon-value">
              Discount
            </label>
            <div className="flex gap-2">
              <select
                aria-label="Discount type"
                className={`${fieldClass} w-28 shrink-0`}
                name="kind"
                onChange={(event) => setKind(event.target.value as CouponKind)}
                value={kind}
              >
                <option value="percent">%</option>
                <option value="fixed">Rp</option>
              </select>
              <input
                className={`${fieldClass} tabular-nums`}
                id="coupon-value"
                inputMode="numeric"
                max={kind === "percent" ? 100 : undefined}
                min={1}
                name="value"
                placeholder={kind === "percent" ? "20" : "25000"}
                required
                step={1}
                type="number"
              />
            </div>
          </div>
          <div>
            <label className={labelClass} htmlFor="coupon-expires">
              Expires <span className="normal-case text-paper-faint">(optional)</span>
            </label>
            <input className={fieldClass} id="coupon-expires" name="expiresAt" type="date" />
          </div>
          <div>
            <label className={labelClass} htmlFor="coupon-max">
              Max uses <span className="normal-case text-paper-faint">(optional)</span>
            </label>
            <input className={`${fieldClass} tabular-nums`} id="coupon-max" inputMode="numeric" min={1} name="maxUses" placeholder="Unlimited" step={1} type="number" />
          </div>
          <div className="flex items-end">
            <button className={`${primaryButtonClass} w-full`} disabled={busy} type="submit">
              {busy ? <Loader2 aria-hidden="true" className="animate-spin" size={15} /> : null}
              Create coupon
            </button>
          </div>
        </div>
        <p aria-live="polite" className={`mt-4 min-h-5 text-sm ${formMessage?.kind === "error" ? "text-danger" : "text-ok"}`} role="status">
          {formMessage?.text}
        </p>
      </form>

      {error ? (
        <p className="mt-8 text-sm text-danger" role="alert">
          {error}{" "}
          <button className="text-paper underline underline-offset-4" onClick={() => void load()} type="button">
            Try again
          </button>
        </p>
      ) : null}
      {!coupons && !error ? <p className="mt-8 text-paper-dim">Loading coupons…</p> : null}
      {coupons && coupons.length === 0 ? (
        <p className="mt-8 rounded-2xl border border-dashed border-ink-line-strong px-6 py-10 text-center text-sm text-paper-dim">
          No coupons yet. Uses count paid orders only.
        </p>
      ) : null}

      {coupons && coupons.length > 0 ? (
        <div className="mt-8 overflow-x-auto rounded-2xl border border-ink-line">
          <table className="w-full min-w-[46rem] text-sm">
            <thead className="border-b border-ink-line bg-ink-raised">
              <tr>
                <th className={th} scope="col">Code</th>
                <th className={th} scope="col">Applies to</th>
                <th className={`${th} text-right`} scope="col">Discount</th>
                <th className={`${th} text-right`} scope="col">Paid uses</th>
                <th className={th} scope="col">Expires</th>
                <th className={th} scope="col">Active</th>
                <th className={th} scope="col"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {coupons.map((coupon) => (
                <tr className="border-b border-ink-line last:border-b-0" key={coupon.code}>
                  <td className={`${td} font-mono text-paper`}>{coupon.code}</td>
                  <td className={`${td} text-paper-dim`}>{productName(coupon.productSlug)}</td>
                  <td className={`${td} text-right tabular-nums text-paper`}>{discountLabel(coupon)}</td>
                  <td className={`${td} text-right tabular-nums text-paper-dim`}>
                    {coupon.uses}
                    {coupon.maxUses ? ` / ${coupon.maxUses}` : ""}
                  </td>
                  <td className={`${td} whitespace-nowrap text-paper-dim`}>{coupon.expiresAt ? formatDateTime(coupon.expiresAt) : "Never"}</td>
                  <td className={td}>
                    <label className="inline-flex items-center gap-2 text-paper-dim">
                      <input
                        checked={coupon.active}
                        className="h-4 w-4 accent-[#ff6a2b]"
                        disabled={busy}
                        onChange={(event) => void act(() => setCouponActive(token, coupon.code, event.target.checked))}
                        type="checkbox"
                      />
                      <span className="sr-only">Coupon {coupon.code} active</span>
                      {coupon.active ? "On" : "Off"}
                    </label>
                  </td>
                  <td className={`${td} text-right`}>
                    <button
                      aria-label={`Delete coupon ${coupon.code}`}
                      className={`${dangerButtonClass} h-8 px-3`}
                      disabled={busy}
                      onClick={() => {
                        if (window.confirm(`Delete coupon ${coupon.code}? Past orders keep the code on record.`)) void act(() => deleteCoupon(token, coupon.code));
                      }}
                      type="button"
                    >
                      <Trash2 aria-hidden="true" size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </>
  );
}
