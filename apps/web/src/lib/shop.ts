// Products are managed in the CMS and served by the API (apps/api/src/shop/products.store.ts).
export type BillingPeriod = "one-time" | "month";
export type ProductStatus = "available" | "in_development";

export interface ShopProduct {
  slug: string;
  name: string;
  summary: string;
  description: string;
  /** Price in Rupiah. */
  price: number;
  period: BillingPeriod;
  license: string;
  status: ProductStatus;
  /** Image ids in display order; the first is the cover. */
  imageIds: string[];
}

/** API base URL as the browser sees it. */
export const publicApiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";
/** API base URL for server components; API_URL lets a deployment use a private address. */
const serverApiUrl = process.env.API_URL ?? publicApiUrl;

export type Loaded<T> = { ok: true; data: T } | { ok: false; notFound: boolean };

export async function load<T>(path: string): Promise<Loaded<T>> {
  try {
    const response = await fetch(`${serverApiUrl}${path}`, { cache: "no-store" });
    if (!response.ok) return { ok: false, notFound: response.status === 404 };
    return { ok: true, data: (await response.json()) as T };
  } catch (error) {
    console.error(`Shop API request to ${path} failed:`, error);
    return { ok: false, notFound: false };
  }
}

export function fetchProducts(): Promise<Loaded<ShopProduct[]>> {
  return load<ShopProduct[]>("/shop/products");
}

export function fetchProduct(slug: string): Promise<Loaded<ShopProduct>> {
  return load<ShopProduct>(`/shop/products/${encodeURIComponent(slug)}`);
}

export function imageUrl(id: string): string {
  return `${publicApiUrl}/shop/images/${id}`;
}

export const statusLabels: Record<ProductStatus, string> = {
  available: "Available",
  in_development: "In development"
};

export function buyLabel(status: ProductStatus): string {
  return status === "available" ? "Buy" : "Pre-order";
}

export function periodLabel(period: BillingPeriod): string {
  return period === "month" ? "/ month" : "one-time";
}

const rupiah = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });

export function formatPrice(price: number): string {
  return rupiah.format(price);
}
