import assert from "node:assert/strict";
import { test } from "node:test";
import { CouponsStore, MIN_CHARGE, priceWith } from "./coupons.store.ts";
import { openDatabase } from "./database.ts";
import { OrdersStore } from "./orders.store.ts";

test("discounts apply by percent or Rupiah and never take the price below the KQRIS minimum", () => {
  assert.deepEqual(priceWith(99000, null), { price: 99000, discount: 0, finalPrice: 99000 });
  assert.deepEqual(priceWith(99000, { kind: "percent", value: 20 }), { price: 99000, discount: 19800, finalPrice: 79200 });
  assert.deepEqual(priceWith(99000, { kind: "fixed", value: 10000 }), { price: 99000, discount: 10000, finalPrice: 89000 });
  assert.equal(priceWith(99000, { kind: "percent", value: 100 }).finalPrice, MIN_CHARGE);
  assert.equal(priceWith(5000, { kind: "fixed", value: 999999 }).finalPrice, MIN_CHARGE);
  assert.equal(priceWith(500, { kind: "percent", value: 50 }).discount, 0, "prices under the minimum get no discount");
});

test("a coupon is usable only while active, unexpired, for its app, and under its use limit", () => {
  const db = openDatabase(":memory:", { seed: false });
  const coupons = new CouponsStore(db);
  const orders = new OrdersStore(db);
  const now = new Date("2026-12-04T08:00:00.000Z");

  assert.equal(coupons.create("hemat20", { productSlug: "taskwidget", kind: "percent", value: 20, expiresAt: "2026-12-31T00:00:00.000Z", maxUses: 1 }, now), true);
  assert.equal(coupons.create("HEMAT20", { productSlug: null, kind: "fixed", value: 1, expiresAt: null, maxUses: null }, now), false, "codes are case-insensitive and unique");

  assert.ok("coupon" in coupons.check(" hemat20 ", "taskwidget", now));
  assert.deepEqual(coupons.check("NOPE", "taskwidget", now), { problem: "unknown" });
  assert.deepEqual(coupons.check("HEMAT20", "kelolain", now), { problem: "wrong_product" });
  assert.deepEqual(coupons.check("HEMAT20", "taskwidget", new Date("2027-01-01T00:00:00.000Z")), { problem: "expired" });

  orders.record({ token: "t1", slug: "taskwidget", productName: "TaskWidget", customerName: "B", customerEmail: "b@example.com", price: 99000, totalAmount: 79201, expiresAt: null, couponCode: "HEMAT20", discount: 19800 }, now);
  assert.ok("coupon" in coupons.check("HEMAT20", "taskwidget", now), "unpaid orders do not use up a coupon");
  orders.markPaid("t1", { totalAmount: 79201, issuer: "GoPay", paidAt: null });
  assert.deepEqual(coupons.check("HEMAT20", "taskwidget", now), { problem: "used_up" });

  coupons.setActive("hemat20", false);
  assert.deepEqual(coupons.check("HEMAT20", "taskwidget", now), { problem: "inactive" });
});
