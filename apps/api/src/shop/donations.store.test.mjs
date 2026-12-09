import assert from "node:assert/strict";
import { test } from "node:test";
import { openDatabase } from "./database.ts";
import { DonationsStore } from "./donations.store.ts";

const donation = (token, goalId, amount) => ({ token, goalId, name: "", email: "D@Example.com", message: "", amount, totalAmount: amount + 7, expiresAt: null });

test("a goal counts only its own paid donations, and a new goal starts from zero", () => {
  const donations = new DonationsStore(openDatabase(":memory:", { seed: false }));
  assert.equal(donations.currentGoal(), undefined);
  assert.equal(donations.updateGoal({ title: "x", description: "", target: 1, active: true }), undefined, "nothing to edit before the first goal");

  const first = donations.startGoal({ title: "New laptop", description: "", target: 15_000_000, active: true });
  donations.record(donation("t1", first.id, 50_000), new Date("2026-12-09T09:00:00Z"));
  donations.record(donation("t2", first.id, 20_000), new Date("2026-12-09T09:30:00Z"));
  assert.equal(donations.currentGoal().raised, 0, "unpaid donations do not count");

  assert.equal(donations.markPaid("t1", { totalAmount: 50_012, issuer: "GoPay", paidAt: "2026-12-09T10:00:00Z" }), true);
  assert.equal(donations.markPaid("t1", { totalAmount: 1, issuer: null, paidAt: null }), true, "a repeat webhook is known but changes nothing");
  assert.equal(donations.markPaid("nope", { totalAmount: 1, issuer: null, paidAt: null }), false);
  assert.deepEqual([donations.currentGoal().raised, donations.currentGoal().donors], [50_012, 1]);

  const edited = donations.updateGoal({ title: "Faster laptop", description: "M5", target: 20_000_000, active: false });
  assert.deepEqual([edited.id, edited.title, edited.active, edited.raised], [first.id, "Faster laptop", false, 50_012]);

  const second = donations.startGoal({ title: "Server", description: "", target: 3_000_000, active: true });
  assert.notEqual(second.id, first.id);
  assert.equal(second.raised, 0);
  assert.equal(donations.totalRaised(), 50_012);

  assert.deepEqual(donations.supporters().map((s) => ({ ...s })), [{ name: "", message: "", paidAt: "2026-12-09T10:00:00.000Z" }]);
  assert.deepEqual(donations.list().map((d) => [d.token, d.status, d.email]), [
    ["t2", "pending", "d@example.com"],
    ["t1", "paid", "d@example.com"]
  ]);
});
