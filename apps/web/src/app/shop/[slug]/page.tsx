import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Footer } from "@/components/Footer";
import { BuyButton } from "@/components/shop/BuyButton";
import { ProductGallery } from "@/components/shop/ProductGallery";
import { ShopStatusBadge } from "@/components/shop/ProductImage";
import { profile } from "@/lib/portfolio";
import { buyLabel, fetchProduct, formatPrice, periodLabel } from "@/lib/shop";

export const dynamic = "force-dynamic";

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const result = await fetchProduct((await params).slug);
  if (!result.ok) return { title: "Shop — Muhammad Nizar Aulia" };
  return { title: `${result.data.name} — Shop`, description: result.data.summary };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const result = await fetchProduct((await params).slug);
  if (!result.ok && result.notFound) notFound();

  return (
    <>
      <main className="mx-auto w-full max-w-shell px-gutter py-10 lg:py-14" id="top">
        <Link className="inline-flex items-center gap-2 text-sm text-paper-dim transition-colors hover:text-paper" href="/shop">
          <ArrowLeft aria-hidden="true" size={15} />
          All apps
        </Link>

        {!result.ok ? (
          <p className="mt-8 rounded-2xl border border-ink-line bg-ink-raised p-6 text-paper-dim" role="alert">
            This app could not be loaded right now. Please try again in a moment.
          </p>
        ) : (
          <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-7">
              <ProductGallery imageIds={result.data.imageIds} name={result.data.name} />
            </div>

            <div className="lg:col-span-5">
              <ShopStatusBadge status={result.data.status} />
              <h1 className="mt-4 text-title font-semibold text-paper">{result.data.name}</h1>
              <p className="mt-4 text-lead text-paper-dim">{result.data.summary}</p>

              <div className="mt-8 rounded-2xl border border-ink-line bg-ink-raised p-6">
                <p>
                  <span className="text-3xl font-semibold tracking-tight text-paper">{formatPrice(result.data.price)}</span>
                  <span className="ml-1.5 text-sm text-paper-dim">{periodLabel(result.data.period)}</span>
                </p>
                <p className="mt-1 text-sm text-paper-faint">{result.data.license}</p>
                <div className="mt-6">
                  <BuyButton
                    fallbackEmail={profile.email}
                    label={buyLabel(result.data.status)}
                    price={result.data.price}
                    productName={result.data.name}
                    slug={result.data.slug}
                  />
                </div>
              </div>
            </div>

            {result.data.description ? (
              <section aria-labelledby="about-app" className="lg:col-span-7">
                <h2 className="font-mono text-meta uppercase text-paper-faint" id="about-app">
                  About this app
                </h2>
                {/* Plain text from the CMS: paragraphs split on blank lines, never rendered as HTML. */}
                <div className="mt-4 max-w-[65ch] space-y-4 whitespace-pre-line text-paper-dim">
                  {result.data.description.split(/\n{2,}/).map((paragraph, index) => (
                    <p key={index}>{paragraph}</p>
                  ))}
                </div>
              </section>
            ) : null}
          </div>
        )}
      </main>
      <Footer />
    </>
  );
}
