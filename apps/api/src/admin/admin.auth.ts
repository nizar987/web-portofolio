import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const SCRYPT_KEY_LENGTH = 64;
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const MIN_SECRET_LENGTH = 32;

export interface AdminConfig {
  email: string;
  passwordHash: string;
  sessionSecret: string;
}

/** Reads the admin env vars; null (and the CMS stays locked) when any is missing or too weak. */
export function adminConfig(): AdminConfig | null {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const passwordHash = process.env.ADMIN_PASSWORD_HASH?.trim();
  const sessionSecret = process.env.ADMIN_SESSION_SECRET ?? "";
  if (!email || !passwordHash?.startsWith("scrypt$") || sessionSecret.length < MIN_SECRET_LENGTH) return null;
  return { email, passwordHash, sessionSecret };
}

/** Produces `scrypt$<salt hex>$<hash hex>` for ADMIN_PASSWORD_HASH. */
export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, SCRYPT_KEY_LENGTH);
  return `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, saltHex, hashHex] = stored.split("$");
  if (scheme !== "scrypt" || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const actual = scryptSync(password, Buffer.from(saltHex, "hex"), expected.length || SCRYPT_KEY_LENGTH);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

/** Checks both email and password; the password hash always runs so a wrong email takes as long as a wrong password. */
export function checkCredentials(email: string, password: string, config: AdminConfig): boolean {
  const passwordOk = verifyPassword(password, config.passwordHash);
  return safeEqual(email.trim().toLowerCase(), config.email) && passwordOk;
}

function sign(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

export function createSessionToken(email: string, secret: string, now = Date.now()): { token: string; expiresAt: string } {
  const exp = now + SESSION_TTL_MS;
  const payload = Buffer.from(JSON.stringify({ sub: email, exp })).toString("base64url");
  return { token: `${payload}.${sign(payload, secret)}`, expiresAt: new Date(exp).toISOString() };
}

/** Valid when the signature matches, it has not expired, and it was issued to the current admin email. */
export function verifySessionToken(token: string, config: AdminConfig, now = Date.now()): boolean {
  const [payload, signature] = token.split(".");
  if (!payload || !signature || !safeEqual(signature, sign(payload, config.sessionSecret))) return false;
  try {
    const claims = JSON.parse(Buffer.from(payload, "base64url").toString()) as { sub?: unknown; exp?: unknown };
    return claims.sub === config.email && typeof claims.exp === "number" && claims.exp > now;
  } catch {
    return false;
  }
}
