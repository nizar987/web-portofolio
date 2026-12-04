// CMS calls for products, photos and coupons (apps/api/src/admin/admin-shop.controller.ts).
import { adminRequest } from "./cms";
import type { BillingPeriod, ProductStatus } from "./shop";

export interface ProductInput {
  name: string;
  summary: string;
  description: string;
  price: number;
  period: BillingPeriod;
  license: string;
  status: ProductStatus;
  published: boolean;
}

export interface AdminProduct extends ProductInput {
  slug: string;
  imageIds: string[];
  createdAt: string;
  updatedAt: string;
}

export type CouponKind = "percent" | "fixed";

export interface CouponInput {
  code: string;
  productSlug: string | null;
  kind: CouponKind;
  value: number;
  expiresAt: string | null;
  maxUses: number | null;
}

export interface AdminCoupon extends CouponInput {
  active: boolean;
  uses: number;
  createdAt: string;
}

// Mirrors the API's limits (admin-shop.dto.ts, products.store.ts).
export const PRODUCT_LIMITS = { name: 80, summary: 200, description: 5000, license: 120, slug: 60, minPrice: 1000 };
export const MAX_IMAGES = 8;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

/** "My New App!" → "my-new-app". */
export function slugify(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, PRODUCT_LIMITS.slug);
}

export const listProducts = (token: string) => adminRequest<AdminProduct[]>(token, "/admin/products");

export const createProduct = (token: string, slug: string, input: ProductInput) =>
  adminRequest<AdminProduct>(token, "/admin/products", { method: "POST", body: JSON.stringify({ slug, ...input }) });

export const updateProduct = (token: string, slug: string, input: ProductInput) =>
  adminRequest<AdminProduct>(token, `/admin/products/${encodeURIComponent(slug)}`, { method: "PUT", body: JSON.stringify(input) });

export const deleteProduct = (token: string, slug: string) =>
  adminRequest<void>(token, `/admin/products/${encodeURIComponent(slug)}`, { method: "DELETE" });

export function uploadImage(token: string, slug: string, file: File): Promise<{ id: string }> {
  const form = new FormData();
  form.append("file", file);
  return adminRequest(token, `/admin/products/${encodeURIComponent(slug)}/images`, { method: "POST", body: form });
}

export const deleteImage = (token: string, id: string) => adminRequest<void>(token, `/admin/images/${id}`, { method: "DELETE" });

export const makeCover = (token: string, id: string) => adminRequest<void>(token, `/admin/images/${id}/cover`, { method: "POST" });

export const listCoupons = (token: string) => adminRequest<AdminCoupon[]>(token, "/admin/coupons");

export const createCoupon = (token: string, input: CouponInput) =>
  adminRequest<AdminCoupon>(token, "/admin/coupons", { method: "POST", body: JSON.stringify(input) });

export const setCouponActive = (token: string, code: string, active: boolean) =>
  adminRequest<AdminCoupon>(token, `/admin/coupons/${encodeURIComponent(code)}`, { method: "PATCH", body: JSON.stringify({ active }) });

export const deleteCoupon = (token: string, code: string) =>
  adminRequest<void>(token, `/admin/coupons/${encodeURIComponent(code)}`, { method: "DELETE" });
