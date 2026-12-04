import assert from "node:assert/strict";
import { test } from "node:test";
import { detectImageType } from "../admin/image-type.ts";
import { openDatabase } from "./database.ts";
import { ProductsStore } from "./products.store.ts";

const fields = { name: "TaskWidget", summary: "Menu-bar tasks", description: "Long text", price: 99000, period: "one-time", license: "1 Mac", status: "available", published: true };

test("the first run seeds the launch catalog", () => {
  const products = new ProductsStore(openDatabase(":memory:"));
  assert.equal(products.list({ publishedOnly: true }).length, 6);
});

test("drafts stay out of the public list, images keep their order and the cover can change", () => {
  const products = new ProductsStore(openDatabase(":memory:", { seed: false }));
  assert.equal(products.create("taskwidget", fields), true);
  assert.equal(products.create("taskwidget", fields), false, "slugs are unique");
  assert.equal(products.create("draft-app", { ...fields, name: "Draft", published: false }), true);

  assert.deepEqual(products.list({ publishedOnly: true }).map((p) => p.slug), ["taskwidget"]);
  assert.equal(products.find("draft-app", { publishedOnly: true }), undefined);
  assert.equal(products.find("draft-app", { publishedOnly: false })?.published, false);

  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const first = products.addImage("taskwidget", { mime: "image/png", data: png });
  const second = products.addImage("taskwidget", { mime: "image/png", data: png });
  assert.deepEqual(products.find("taskwidget", { publishedOnly: true })?.imageIds, [first, second]);
  assert.equal(products.makeCover(second), true);
  assert.deepEqual(products.find("taskwidget", { publishedOnly: true })?.imageIds, [second, first]);
  assert.deepEqual([...(products.image(first)?.data ?? [])], [...png]);

  assert.equal(products.update("taskwidget", { ...fields, price: 120000 }), true);
  assert.equal(products.find("taskwidget", { publishedOnly: true })?.price, 120000);
  assert.equal(products.remove("taskwidget"), true);
  assert.equal(products.image(first), undefined, "deleting an app deletes its photos");
});

test("uploads are recognised by their bytes, not their name or MIME type", () => {
  assert.equal(detectImageType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0])), "image/jpeg");
  assert.equal(detectImageType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), "image/png");
  assert.equal(detectImageType(new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 ")), "image/webp");
  assert.equal(detectImageType(new TextEncoder().encode("<svg onload=alert(1)>")), null);
  assert.equal(detectImageType(new TextEncoder().encode("GIF89a")), null);
});
