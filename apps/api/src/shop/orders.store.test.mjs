import assert from "node:assert/strict";
import { test } from "node:test";
import { openDatabase } from "./database.ts";
import { OrdersStore } from "./orders.store.ts";

const base = { slug: "taskwidget", productName: "TaskWidget", price: 99000, couponCode: null, discount: 0 };
const created = new Date("2026-12-04T07:00:00.000Z");

function seeded() {
  const store = new OrdersStore(openDatabase(":memory:", { seed: false }));
  store.record({ ...base, token: "a", customerName: "Budi", customerEmail: "Budi@Example.com", totalAmount: 99001, expiresAt: "2026-12-04T07:15:00.000Z" }, created);
  store.record({ ...base, token: "b", customerName: "Budi S.", customerEmail: "budi@example.com", totalAmount: 99002, expiresAt: "2026-12-04T07:15:00.000Z" }, new Date("2026-12-04T08:00:00.000Z"));
  store.record({ slug: "kelolain", productName: "Kelolain", price: 29000, couponCode: null, discount: 0, token: "c", customerName: "Sari", customerEmail: "sari@example.com", totalAmount: 29001, expiresAt: "2026-12-04T09:15:00.000Z" }, created);
  return store;
}

test("paid orders drive revenue, product sales and customers; stale pending orders read as expired", () => {
  const store = seeded();
  assert.equal(store.markPaid("a", { totalAmount: 99001, issuer: "GoPay", paidAt: "2026-12-04T07:05:00.000Z" }), true);
  assert.equal(store.markPaid("a", { totalAmount: 1, issuer: "x", paidAt: null }), true, "second webhook keeps the first payment");
  assert.equal(store.markPaid("unknown", { totalAmount: 1, issuer: null, paidAt: null }), false);

  const now = new Date("2026-12-04T08:30:00.000Z");
  assert.deepEqual({ ...store.summary(now) }, { revenue: 99001, paidOrders: 1, pendingOrders: 1, customers: 1 });
  assert.deepEqual(store.orders(now).map((order) => [order.token, order.status]), [["b", "expired"], ["a", "paid"], ["c", "pending"]]);
  assert.deepEqual(store.productSales().map((row) => ({ ...row })), [{ slug: "taskwidget", productName: "TaskWidget", paidOrders: 1, revenue: 99001 }]);

  const [budi, sari] = store.customers();
  assert.equal(budi.email, "budi@example.com", "emails are grouped case-insensitively");
  assert.equal(budi.name, "Budi S.", "latest name wins");
  assert.equal(budi.paidOrders, 1);
  assert.equal(budi.totalSpent, 99001);
  assert.equal(sari.paidOrders, 0, "unpaid checkouts still list the customer");
});
