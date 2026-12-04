import type { DatabaseSync } from "node:sqlite";
import { database } from "./database.ts";

export type OrderStatus = "pending" | "paid" | "expired";

export interface NewOrder {
  token: string;
  slug: string;
  productName: string;
  customerName: string;
  customerEmail: string;
  price: number;
  /** Price minus discount plus the KQRIS unique code: what the buyer is asked to pay. */
  totalAmount: number;
  expiresAt: string | null;
  couponCode: string | null;
  discount: number;
}

export interface Payment {
  totalAmount: number | null;
  issuer: string | null;
  paidAt: string | null;
}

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

export interface SalesSummary {
  revenue: number;
  paidOrders: number;
  pendingOrders: number;
  customers: number;
}

const MAX_LISTED_ORDERS = 500;

// Pending orders past their KQRIS expiry are reported as expired without rewriting the row.
const STATUS_SQL = `CASE WHEN status = 'pending' AND expires_at IS NOT NULL AND expires_at < :now THEN 'expired' ELSE status END`;

function toIso(value: string | null | undefined): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export class OrdersStore {
  private readonly db: DatabaseSync;

  constructor(db: DatabaseSync) {
    this.db = db;
  }

  record(order: NewOrder, now = new Date()): void {
    this.db
      .prepare(
        `INSERT OR IGNORE INTO orders
           (token, slug, product_name, customer_name, customer_email, price, total_amount, created_at, expires_at, coupon_code, discount)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        order.token,
        order.slug,
        order.productName,
        order.customerName,
        order.customerEmail.toLowerCase(),
        order.price,
        order.totalAmount,
        now.toISOString(),
        toIso(order.expiresAt),
        order.couponCode,
        order.discount
      );
  }

  /** Marks an order paid; returns false when the token is unknown. Paying twice keeps the first payment. */
  markPaid(token: string, payment: Payment): boolean {
    const result = this.db
      .prepare(
        `UPDATE orders
            SET status = 'paid',
                total_amount = COALESCE(?, total_amount),
                issuer = ?,
                paid_at = COALESCE(?, ?)
          WHERE token = ? AND status != 'paid'`
      )
      .run(payment.totalAmount, payment.issuer, toIso(payment.paidAt), new Date().toISOString(), token);
    if (result.changes > 0) return true;
    return this.db.prepare("SELECT 1 FROM orders WHERE token = ?").get(token) !== undefined;
  }

  orders(now = new Date()): Order[] {
    return this.db
      .prepare(
        `SELECT token, slug, product_name AS productName, customer_name AS customerName,
                customer_email AS customerEmail, price, total_amount AS totalAmount,
                ${STATUS_SQL} AS status, issuer, created_at AS createdAt,
                expires_at AS expiresAt, paid_at AS paidAt, coupon_code AS couponCode, discount
           FROM orders ORDER BY created_at DESC LIMIT ${MAX_LISTED_ORDERS}`
      )
      .all({ now: now.toISOString() }) as unknown as Order[];
  }

  summary(now = new Date()): SalesSummary {
    return this.db
      .prepare(
        `SELECT COALESCE(SUM(CASE WHEN status = 'paid' THEN total_amount END), 0) AS revenue,
                COUNT(CASE WHEN status = 'paid' THEN 1 END) AS paidOrders,
                COUNT(CASE WHEN ${STATUS_SQL} = 'pending' THEN 1 END) AS pendingOrders,
                COUNT(DISTINCT CASE WHEN status = 'paid' THEN customer_email END) AS customers
           FROM orders`
      )
      .get({ now: now.toISOString() }) as unknown as SalesSummary;
  }

  productSales(): ProductSales[] {
    return this.db
      .prepare(
        `SELECT slug, MAX(product_name) AS productName, COUNT(*) AS paidOrders, SUM(total_amount) AS revenue
           FROM orders WHERE status = 'paid'
          GROUP BY slug ORDER BY revenue DESC`
      )
      .all() as unknown as ProductSales[];
  }

  /** Everyone who placed an order, paid or not, so abandoned checkouts can be followed up. */
  customers(): Customer[] {
    return this.db
      .prepare(
        `SELECT customer_email AS email,
                (SELECT customer_name FROM orders latest WHERE latest.customer_email = o.customer_email
                  ORDER BY created_at DESC LIMIT 1) AS name,
                COUNT(CASE WHEN status = 'paid' THEN 1 END) AS paidOrders,
                COALESCE(SUM(CASE WHEN status = 'paid' THEN total_amount END), 0) AS totalSpent,
                MIN(created_at) AS firstOrderAt,
                MAX(created_at) AS lastOrderAt
           FROM orders o
          GROUP BY customer_email
          ORDER BY totalSpent DESC, lastOrderAt DESC`
      )
      .all() as unknown as Customer[];
  }
}

let defaultStore: OrdersStore | undefined;

export function ordersStore(): OrdersStore {
  defaultStore ??= new OrdersStore(database());
  return defaultStore;
}
