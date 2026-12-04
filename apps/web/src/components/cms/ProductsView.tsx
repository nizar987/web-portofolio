"use client";

import { Pencil, Plus } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { formatRupiah } from "@/lib/cms";
import { listProducts, type AdminProduct } from "@/lib/cms-shop";
import { periodLabel, statusLabels } from "@/lib/shop";
import { ProductImage } from "../shop/ProductImage";
import { ProductEditor } from "./ProductEditor";
import { primaryButtonClass, runAction, secondaryButtonClass } from "./ui";

type Editing = { mode: "new" } | { mode: "edit"; slug: string } | null;

interface ProductsViewProps {
  token: string;
  onSessionExpired: () => void;
}

export function ProductsView({ token, onSessionExpired }: ProductsViewProps) {
  const [products, setProducts] = useState<AdminProduct[] | null>(null);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<Editing>(null);

  const load = useCallback(async () => {
    setError("");
    const result = await runAction(() => listProducts(token), onSessionExpired, setError);
    if (result) setProducts(result);
  }, [token, onSessionExpired]);

  useEffect(() => {
    void load();
  }, [load]);

  if (editing) {
    const product = editing.mode === "edit" ? products?.find((item) => item.slug === editing.slug) : undefined;
    return (
      <ProductEditor
        onChanged={async (slug) => {
          await load();
          setEditing({ mode: "edit", slug });
        }}
        onClose={() => setEditing(null)}
        onDeleted={async () => {
          await load();
          setEditing(null);
        }}
        onSessionExpired={onSessionExpired}
        product={product}
        token={token}
      />
    );
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-title font-semibold text-paper">Products</h1>
        <button className={primaryButtonClass} onClick={() => setEditing({ mode: "new" })} type="button">
          <Plus aria-hidden="true" size={16} />
          New product
        </button>
      </div>

      {error ? (
        <p className="mt-8 text-sm text-danger" role="alert">
          {error}{" "}
          <button className="text-paper underline underline-offset-4" onClick={() => void load()} type="button">
            Try again
          </button>
        </p>
      ) : null}
      {!products && !error ? <p className="mt-8 text-paper-dim">Loading products…</p> : null}
      {products && products.length === 0 ? (
        <p className="mt-8 rounded-2xl border border-dashed border-ink-line-strong px-6 py-10 text-center text-sm text-paper-dim">
          No products yet. Add the first one with New product.
        </p>
      ) : null}

      {products && products.length > 0 ? (
        <ul className="mt-8 border-t border-ink-line">
          {products.map((product) => (
            <li className="flex items-center gap-4 border-b border-ink-line py-4" key={product.slug}>
              <ProductImage className="h-14 w-20 shrink-0 rounded-lg text-base" imageId={product.imageIds[0]} name={product.name} />
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2">
                  <span className="font-medium text-paper">{product.name}</span>
                  {!product.published ? (
                    <span className="rounded border border-ink-line-strong px-1.5 py-0.5 font-mono text-[10px] uppercase leading-none tracking-wider text-paper-faint">
                      Draft
                    </span>
                  ) : null}
                </p>
                <p className="mt-1 truncate font-mono text-meta uppercase text-paper-faint">
                  {statusLabels[product.status]} · {product.imageIds.length} photo{product.imageIds.length === 1 ? "" : "s"} · /shop/{product.slug}
                </p>
              </div>
              <p className="hidden shrink-0 text-right tabular-nums text-paper sm:block">
                {formatRupiah(product.price)}
                <span className="block text-sm text-paper-faint">{periodLabel(product.period)}</span>
              </p>
              <button className={secondaryButtonClass} onClick={() => setEditing({ mode: "edit", slug: product.slug })} type="button">
                <Pencil aria-hidden="true" size={14} />
                Edit<span className="sr-only"> {product.name}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </>
  );
}
