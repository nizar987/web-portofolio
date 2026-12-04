// Mirrors the shapes returned by GET /api/admin/dashboard (apps/api/src/shop/orders.store.ts).
export type OrderStatus = "pending" | "paid" | "expired";

export interface Order {
  token: string;
  slug: string;
  productName: string;
  customerName: string;
  customerEmail: string;
  price: number;
  totalAmount: number;
  status: OrderStatus;
  issuer: string | null;
  createdAt: string;
  expiresAt: string | null;
  paidAt: string | null;
  couponCode: string | null;
  discount: number;
}

export interface ProductSales {
  slug: string;
  productName: string;
  paidOrders: number;
  revenue: number;
}

export interface Customer {
  email: string;
  name: string;
  paidOrders: number;
  totalSpent: number;
  firstOrderAt: string;
  lastOrderAt: string;
}

export interface Dashboard {
  summary: { revenue: number; paidOrders: number; pendingOrders: number; customers: number };
  products: ProductSales[];
  orders: Order[];
  customers: Customer[];
  generatedAt: string;
}

export class SessionExpiredError extends Error {}

/** A non-2xx API answer; `message` is the API's own text, safe to show in the CMS. */
export class ApiError extends Error {}

export const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";

const SESSION_KEY = "cms-session";

export function loadSession(): string | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw) as { token?: string; expiresAt?: string };
    if (!session.token || !session.expiresAt || Date.parse(session.expiresAt) <= Date.now()) return null;
    return session.token;
  } catch {
    return null;
  }
}

export function saveSession(token: string, expiresAt: string): void {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify({ token, expiresAt }));
}

export function clearSession(): void {
  sessionStorage.removeItem(SESSION_KEY);
}

/** Returns null on success, or a message to show on the login form. */
export async function login(email: string, password: string): Promise<string | null> {
  try {
    const response = await fetch(`${apiBaseUrl}/admin/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });
    const result = (await response.json().catch(() => null)) as { token?: string; expiresAt?: string } | null;
    if (response.ok && result?.token && result.expiresAt) {
      saveSession(result.token, result.expiresAt);
      return null;
    }
    if (response.status === 429) return "Too many attempts. Try again in 15 minutes.";
    if (response.status === 503) return "Login is not configured on the server yet.";
    return "Wrong email or password.";
  } catch {
    return "Could not reach the API. Check that it is running.";
  }
}

/** Calls an admin endpoint with the session token; a 401 clears the session and throws SessionExpiredError. */
export async function adminRequest<T>(token: string, path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${token}`);
  if (typeof init.body === "string") headers.set("Content-Type", "application/json");

  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl}${path}`, { ...init, headers, cache: "no-store" });
  } catch {
    throw new ApiError("Could not reach the API. Check that it is running.");
  }
  if (response.status === 401) {
    clearSession();
    throw new SessionExpiredError();
  }
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { message?: string | string[] } | null;
    const message = Array.isArray(body?.message) ? body.message.join(" ") : body?.message;
    throw new ApiError(message || `Request failed (${response.status}).`);
  }
  return (response.status === 204 ? undefined : await response.json()) as T;
}

export function fetchDashboard(token: string): Promise<Dashboard> {
  return adminRequest<Dashboard>(token, "/admin/dashboard");
}

const rupiah = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });
const dateTime = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short" });

export const formatRupiah = (value: number): string => rupiah.format(value);
export const formatDateTime = (iso: string | null): string => (iso ? dateTime.format(new Date(iso)) : "—");
