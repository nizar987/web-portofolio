// Run with `pnpm --filter @web-cv/api test` (Node 22.6+ strips the types from signature.ts).
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { test } from "node:test";
import { isValidSignature } from "./signature.ts";

const secret = "whsec_test";
const body = Buffer.from('{"event":"payment.success","token":"abc","total_amount":25001}');
const sign = (bytes, key = secret) => `sha256=${createHmac("sha256", key).update(bytes).digest("hex")}`;

test("accepts the signature KQRIS computes over the raw body", () => {
  assert.equal(isValidSignature(body, sign(body), secret), true);
});

test("rejects a tampered body, a wrong secret, and malformed headers", () => {
  assert.equal(isValidSignature(Buffer.from(body.toString().replace("25001", "1")), sign(body), secret), false);
  assert.equal(isValidSignature(body, sign(body, "other"), secret), false);
  assert.equal(isValidSignature(body, sign(body).replace("sha256=", ""), secret), false);
  assert.equal(isValidSignature(body, "sha256=zz", secret), false);
  assert.equal(isValidSignature(body, undefined, secret), false);
});
