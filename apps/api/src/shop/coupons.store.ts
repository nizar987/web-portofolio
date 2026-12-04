import type { DatabaseSync } from "node:sqlite";
import { database } from "./database.ts";

export type CouponKind = "percent" | "fixed";

export const couponKinds: CouponKind[] = ["percent", "fixed"];

/** KQRIS needs a positive amount; discounts never take a price below this. */
export const MIN_CHARGE = 1000;

export interface CouponFields {
  /** Null means the coupon works on every app. */
  productSlug: string | null;
  kind: CouponKind;
  /** Percent (1–100) or Rupiah, depending on kind. */
  value: number;
  expiresAt: string | null;
  maxUses: number | null;
}

export interface Coupon extends CouponFields {
  code: string;
  active: boolean;
  /** Paid orders that used this coupon. */
  uses: number;
  createdAt: string;
}

export type CouponProblem = "unknown" | "inactive" | "expired" | "wrong_product" | "used_up";

export const couponProblemMessages: Record<CouponProblem, string> = {
  unknown: "This coupon code does not exist.",
  inactive: "This coupon is no longer active.",
  expired: "This coupon has expired.",
  wrong_product: "This coupon is not valid for this app.",
  used_up: "This coupon has been used up."
};

export interface Quote {
  price: number;
  discount: number;
  finalPrice: number;
}

export function normalizeCode(code: string): string {
  return code.trim().toUpperCase();
}

/** The price after a coupon, never below MIN_CHARGE (prices already below it get no discount). */
export function priceWith(price: number, coupon: Pick<Coupon, "kind" | "value"> | null): Quote {
  if (!coupon) return { price, discount: 0, finalPrice: price };
  const raw = coupon.kind === "percent" ? Math.floor((price * Math.min(coupon.value, 100)) / 100) : coupon.value;
  const discount = Math.max(0, Math.min(raw, price - MIN_CHARGE));
  return { price, discount, finalPrice: price - discount };
}

interface CouponRow extends Omit<Coupon, "active"> {
  active: number;
}

const SELECT_COUPONS = `
  SELECT c.code, c.product_slug AS productSlug, c.kind, c.value, c.active, c.expires_at AS expiresAt,
         c.max_uses AS maxUses, c.created_at AS createdAt,
         (SELECT COUNT(*) FROM orders o WHERE o.coupon_code = c.code AND o.status = 'paid') AS uses
    FROM coupons c`;

function toCoupon(row: CouponRow): Coupon {
  return { ...row, active: row.active === 1 };
}

export class CouponsStore {
  private readonly db: DatabaseSync;

  constructor(db: DatabaseSync) {
    this.db = db;
  }

  list(): Coupon[] {
    return (this.db.prepare(`${SELECT_COUPONS} ORDER BY c.created_at DESC`).all() as unknown as CouponRow[]).map(toCoupon);
  }

  find(code: string): Coupon | undefined {
    const row = this.db.prepare(`${SELECT_COUPONS} WHERE c.code = ?`).get(normalizeCode(code)) as unknown as CouponRow | undefined;
    return row ? toCoupon(row) : undefined;
  }

  /** Returns false when the code is already taken. */
  create(code: string, fields: CouponFields, now = new Date()): boolean {
    if (this.find(code)) return false;
    this.db
      .prepare("INSERT INTO coupons (code, product_slug, kind, value, active, expires_at, max_uses, created_at) VALUES (?, ?, ?, ?, 1, ?, ?, ?)")
      .run(normalizeCode(code), fields.productSlug, fields.kind, fields.value, fields.expiresAt, fields.maxUses, now.toISOString());
    return true;
  }

  setActive(code: string, active: boolean): boolean {
    return this.db.prepare("UPDATE coupons SET active = ? WHERE code = ?").run(active ? 1 : 0, normalizeCode(code)).changes > 0;
  }

  /** Orders keep the code they used, so removing a coupon does not change sales history. */
  remove(code: string): boolean {
    return this.db.prepare("DELETE FROM coupons WHERE code = ?").run(normalizeCode(code)).changes > 0;
  }

  /** The coupon if it can be used on this product right now, otherwise why not. */
  check(code: string, productSlug: string, now = new Date()): { coupon: Coupon } | { problem: CouponProblem } {
    const coupon = this.find(code);
    if (!coupon) return { problem: "unknown" };
    if (!coupon.active) return { problem: "inactive" };
    if (coupon.expiresAt && Date.parse(coupon.expiresAt) <= now.getTime()) return { problem: "expired" };
    if (coupon.productSlug && coupon.productSlug !== productSlug) return { problem: "wrong_product" };
    if (coupon.maxUses !== null && coupon.uses >= coupon.maxUses) return { problem: "used_up" };
    return { coupon };
  }
}

let defaultStore: CouponsStore | undefined;

export function couponsStore(): CouponsStore {
  defaultStore ??= new CouponsStore(database());
  return defaultStore;
}
