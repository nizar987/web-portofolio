import { createHmac, timingSafeEqual } from "node:crypto";

/** Checks KQRIS's `x-karuhun-signature` header: `sha256=<hex HMAC-SHA256 of the raw body>`. */
export function isValidSignature(rawBody: Buffer, header: string | undefined, secret: string): boolean {
  if (!header?.startsWith("sha256=")) return false;

  const expected = createHmac("sha256", secret).update(rawBody).digest();
  const received = Buffer.from(header.slice("sha256=".length), "hex");
  return received.length === expected.length && timingSafeEqual(received, expected);
}
