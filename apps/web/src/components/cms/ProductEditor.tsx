"use client";

import { ArrowLeft, Loader2, Trash2 } from "lucide-react";
import { FormEvent, useState } from "react";
import {
  createProduct,
  deleteProduct,
  PRODUCT_LIMITS,
  slugify,
  updateProduct,
  type AdminProduct,
  type ProductInput
} from "@/lib/cms-shop";
import type { BillingPeriod, ProductStatus } from "@/lib/shop";
import { ProductPhotos } from "./ProductPhotos";
import { dangerButtonClass, fieldClass, labelClass, primaryButtonClass, runAction, secondaryButtonClass } from "./ui";

interface ProductEditorProps {
  token: string;
  /** Undefined when creating a new product. */
  product: AdminProduct | undefined;
  onChanged: (slug: string) => Promise<void>;
  onDeleted: () => Promise<void>;
  onClose: () => void;
  onSessionExpired: () => void;
}

function inputFrom(form: FormData): ProductInput {
  return {
    name: String(form.get("name") ?? "").trim(),
    summary: String(form.get("summary") ?? "").trim(),
    description: String(form.get("description") ?? ""),
    price: Number(form.get("price")),
    period: String(form.get("period")) as BillingPeriod,
    license: String(form.get("license") ?? "").trim(),
    status: String(form.get("status")) as ProductStatus,
    published: form.get("published") === "on"
  };
}

export function ProductEditor({ token, product, onChanged, onDeleted, onClose, onSessionExpired }: ProductEditorProps) {
  const isNew = !product;
  const [name, setName] = useState(product?.name ?? "");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  // Stays mounted after "Create", when the saved product arrives as a prop.
  const effectiveSlug = product?.slug ?? (slugEdited ? slug : slugify(name));

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = inputFrom(new FormData(event.currentTarget));
    setSaving(true);
    setMessage(null);
    const saved = await runAction(
      () => (isNew ? createProduct(token, effectiveSlug, input) : updateProduct(token, product.slug, input)),
      onSessionExpired,
      (text) => setMessage({ kind: "error", text })
    );
    setSaving(false);
    if (!saved) return;
    await onChanged(saved.slug);
    setMessage({ kind: "ok", text: isNew ? "Product created. You can add photos below." : "Changes saved." });
  }

  async function handleDelete() {
    if (!product || !window.confirm(`Delete ${product.name} and its photos? Past orders keep their records. This cannot be undone.`)) return;
    const done = await runAction(
      async () => {
        await deleteProduct(token, product.slug);
        return true;
      },
      onSessionExpired,
      (text) => setMessage({ kind: "error", text })
    );
    if (done) await onDeleted();
  }

  return (
    <div className="max-w-3xl">
      <button className="inline-flex items-center gap-2 text-sm text-paper-dim transition-colors hover:text-paper" onClick={onClose} type="button">
        <ArrowLeft aria-hidden="true" size={15} />
        All products
      </button>
      <h1 className="mt-4 text-title font-semibold text-paper">{isNew ? "New product" : product.name}</h1>

      <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor="product-name">
              Name
            </label>
            <input className={fieldClass} id="product-name" maxLength={PRODUCT_LIMITS.name} name="name" onChange={(event) => setName(event.target.value)} required value={name} />
          </div>
          <div>
            <label className={labelClass} htmlFor="product-slug">
              Link
            </label>
            <div className="flex items-center rounded-xl border border-ink-line-strong bg-ink pl-4 text-sm text-paper-faint focus-within:border-signal">
              /shop/
              <input
                aria-describedby="product-slug-hint"
                className="w-full bg-transparent py-2.5 pr-4 text-paper outline-none disabled:opacity-60"
                disabled={!isNew}
                id="product-slug"
                maxLength={PRODUCT_LIMITS.slug}
                onChange={(event) => {
                  setSlug(event.target.value.toLowerCase());
                  setSlugEdited(true);
                }}
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                required
                value={effectiveSlug}
              />
            </div>
            <p className="mt-1.5 text-xs text-paper-faint" id="product-slug-hint">
              {isNew ? "Lowercase letters, numbers and dashes. Cannot be changed later." : "The link cannot be changed."}
            </p>
          </div>
        </div>

        <div>
          <label className={labelClass} htmlFor="product-summary">
            Summary
          </label>
          <input className={fieldClass} defaultValue={product?.summary} id="product-summary" maxLength={PRODUCT_LIMITS.summary} name="summary" placeholder="One line shown on the shop card" />
        </div>

        <div>
          <label className={labelClass} htmlFor="product-description">
            Description
          </label>
          <textarea
            className={`${fieldClass} min-h-48 resize-y leading-relaxed`}
            defaultValue={product?.description}
            id="product-description"
            maxLength={PRODUCT_LIMITS.description}
            name="description"
            placeholder="Shown on the product page. Leave a blank line between paragraphs."
          />
        </div>

        <div className="grid gap-6 sm:grid-cols-3">
          <div>
            <label className={labelClass} htmlFor="product-price">
              Price (Rp)
            </label>
            <input className={`${fieldClass} tabular-nums`} defaultValue={product?.price} id="product-price" inputMode="numeric" min={PRODUCT_LIMITS.minPrice} name="price" required step={1} type="number" />
          </div>
          <div>
            <label className={labelClass} htmlFor="product-period">
              Billing
            </label>
            <select className={fieldClass} defaultValue={product?.period ?? "one-time"} id="product-period" name="period">
              <option value="one-time">One-time</option>
              <option value="month">Per month</option>
            </select>
          </div>
          <div>
            <label className={labelClass} htmlFor="product-status">
              Status
            </label>
            <select className={fieldClass} defaultValue={product?.status ?? "available"} id="product-status" name="status">
              <option value="available">Available (Buy)</option>
              <option value="in_development">In development (Pre-order)</option>
            </select>
          </div>
        </div>

        <div>
          <label className={labelClass} htmlFor="product-license">
            License
          </label>
          <input className={fieldClass} defaultValue={product?.license} id="product-license" maxLength={PRODUCT_LIMITS.license} name="license" placeholder="e.g. Lifetime license · 1 Mac" />
        </div>

        <label className="flex items-center gap-3 text-sm text-paper">
          <input className="h-4 w-4 accent-[#ff6a2b]" defaultChecked={product?.published ?? true} name="published" type="checkbox" />
          Show in the shop (unchecked keeps it as a hidden draft)
        </label>

        <div className="flex flex-wrap items-center gap-3 border-t border-ink-line pt-6">
          <button className={primaryButtonClass} disabled={saving} type="submit">
            {saving ? <Loader2 aria-hidden="true" className="animate-spin" size={15} /> : null}
            {isNew ? "Create product" : "Save changes"}
          </button>
          <button className={secondaryButtonClass} onClick={onClose} type="button">
            Cancel
          </button>
          {!isNew ? (
            <button className={`${dangerButtonClass} sm:ml-auto`} onClick={() => void handleDelete()} type="button">
              <Trash2 aria-hidden="true" size={14} />
              Delete product
            </button>
          ) : null}
        </div>
        <p aria-live="polite" className={`min-h-5 text-sm ${message?.kind === "error" ? "text-danger" : "text-ok"}`} role="status">
          {message?.text}
        </p>
      </form>

      {product ? (
        <ProductPhotos onChanged={() => onChanged(product.slug)} onSessionExpired={onSessionExpired} product={product} token={token} />
      ) : (
        <p className="mt-6 text-sm text-paper-faint">Photos can be added after the product is created.</p>
      )}
    </div>
  );
}
