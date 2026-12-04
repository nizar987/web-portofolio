import assert from "node:assert/strict";
import { test } from "node:test";
import { checkCredentials, createSessionToken, hashPassword, verifySessionToken } from "./admin.auth.ts";

const config = {
  email: "owner@example.com",
  passwordHash: hashPassword("correct horse battery"),
  sessionSecret: "s".repeat(32)
};

test("only the configured email with the right password logs in", () => {
  assert.equal(checkCredentials("Owner@Example.com ", "correct horse battery", config), true);
  assert.equal(checkCredentials("owner@example.com", "wrong password", config), false);
  assert.equal(checkCredentials("someone@example.com", "correct horse battery", config), false);
});

test("session tokens expire and cannot be forged or reused for another admin email", () => {
  const now = Date.now();
  const { token } = createSessionToken(config.email, config.sessionSecret, now);

  assert.equal(verifySessionToken(token, config, now + 1000), true);
  assert.equal(verifySessionToken(token, config, now + 13 * 60 * 60 * 1000), false);
  assert.equal(verifySessionToken(token, { ...config, sessionSecret: "x".repeat(32) }, now), false);
  assert.equal(verifySessionToken(token, { ...config, email: "new@example.com" }, now), false);

  const [, signature] = token.split(".");
  const forged = Buffer.from(JSON.stringify({ sub: config.email, exp: now + 1e12 })).toString("base64url");
  assert.equal(verifySessionToken(`${forged}.${signature}`, config, now), false);
  assert.equal(verifySessionToken("garbage", config, now), false);
});
