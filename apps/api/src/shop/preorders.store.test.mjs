import assert from "node:assert/strict";
import { test } from "node:test";
import { openDatabase } from "./database.ts";
import { PreordersStore } from "./preorders.store.ts";

test("one sign-up per email and app, listed newest first with the app's name", () => {
  const preorders = new PreordersStore(openDatabase(":memory:", { seed: false }));

  assert.equal(preorders.add("tandai", { name: "Ani", email: "Ani@Example.com" }, new Date("2026-12-01T00:00:00Z")), true);
  assert.equal(preorders.add("tandai", { name: "Ani again", email: "ani@example.com" }), false, "emails are case-insensitive");
  assert.equal(preorders.add("old-app", { name: "", email: "b@example.com" }, new Date("2026-12-02T00:00:00Z")), true);

  const list = preorders.list();
  assert.deepEqual(list.map((p) => [p.productName, p.email, p.name]), [
    ["old-app", "b@example.com", ""],
    ["Tandai", "ani@example.com", "Ani"]
  ]);

  assert.equal(preorders.remove(list[0].id), true);
  assert.equal(preorders.remove(list[0].id), false);
  assert.equal(preorders.list().length, 1);
});
