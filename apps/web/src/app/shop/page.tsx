import type { Metadata } from "next";
import Link from "next/link";
import { Footer } from "@/components/Footer";
import { PageMotion } from "@/components/motion/PageMotion";
import { BuyButton } from "@/components/shop/BuyButton";
import { ProductImage, ShopStatusBadge } from "@/components/shop/ProductImage";
import { profile } from "@/lib/portfolio";
import { buyLabel, fetchProducts, formatPrice, periodLabel, type ShopProduct } from "@/lib/shop";

export const metadata: Metadata = {
  title: "Shop — Muhammad Nizar Aulia",
  description: "Buy licenses for the apps Muhammad Nizar Aulia builds and maintains."
};

// Products, prices and photos change from the CMS, so render on every request.
export const dynamic = "force-dynamic";

function ProductCard({ product }: { product: ShopProduct }) {
  const href = `/shop/${product.slug}`;

  return (
    <li className="flex flex-col overflow-hidden rounded-2xl border border-ink-line bg-ink-raised transition-colors duration-200 hover:border-ink-line-strong">
      <Link aria-hidden="true" className="block" href={href} tabIndex={-1}>
        <ProductImage className="aspect-[16/10] w-full" imageId={product.imageIds[0]} name={product.name} />
      </Link>

      <div className="flex flex-1 flex-col p-6">
        <ShopStatusBadge status={product.status} />
        <h2 className="mt-4 text-2xl font-semibold tracking-tight text-paper">
          <Link className="transition-colors hover:text-signal" href={href}>
            {product.name}
          </Link>
        </h2>
        <p className="mt-2 text-paper-dim">{product.summary}</p>

        <div className="mt-auto pt-8">
          <div className="flex items-end justify-between gap-4 border-t border-ink-line pt-5">
            <p>
              <span className="text-2xl font-semibold tracking-tight text-paper">{formatPrice(product.price)}</span>
              <span className="ml-1.5 whitespace-nowrap text-sm text-paper-dim">{periodLabel(product.period)}</span>
            </p>
            <Link className="shrink-0 text-sm text-paper-dim underline decoration-ink-line-strong underline-offset-4 hover:text-paper hover:decoration-signal" href={href}>
              Details<span className="sr-only"> about {product.name}</span>
            </Link>
          </div>
          <p className="mt-1 text-sm text-paper-faint">{product.license}</p>
          <div className="mt-5">
            <BuyButton
              fallbackEmail={profile.email}
              label={buyLabel(product.status)}
              price={product.price}
              productName={product.name}
              slug={product.slug}
            />
          </div>
        </div>
      </div>
    </li>
  );
}

export default async function ShopPage() {
  const result = await fetchProducts();

  return (
    <>
      <main className="mx-auto w-full max-w-shell px-gutter py-12 lg:py-16" id="top">
        <h1 className="mb-8 font-mono text-meta uppercase text-paper-faint">
          <span className="text-signal">Shop</span> / Apps by {profile.shortName}
        </h1>

        {!result.ok ? (
          <p className="rounded-2xl border border-ink-line bg-ink-raised p-6 text-paper-dim" role="alert">
            The shop is unavailable right now. Please try again in a moment, or{" "}
            <a className="text-paper underline underline-offset-4" href={`mailto:${profile.email}`}>
              email me
            </a>{" "}
            to order.
          </p>
        ) : result.data.length === 0 ? (
          <p className="text-paper-dim">No apps are for sale right now.</p>
        ) : (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" data-reveal>
            {result.data.map((product) => (
              <ProductCard key={product.slug} product={product} />
            ))}
          </ul>
        )}

        <p className="mt-10 text-sm text-paper-faint">
          Need a team license or a custom build?{" "}
          <a className="text-paper underline decoration-ink-line-strong underline-offset-4 hover:decoration-signal" href={`mailto:${profile.email}`}>
            Email me
          </a>
          .
        </p>
      </main>
      <Footer />
      <PageMotion />
    </>
  );
}
