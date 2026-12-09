import type { DatabaseSync } from "node:sqlite";
import { database } from "./database.ts";
import type { OrderStatus, Payment } from "./orders.store.ts";

/** QRIS caps one payment at Rp10.000.000; KQRIS needs at least Rp1.000. */
export const DONATION_LIMITS = { min: 1000, max: 10_000_000 };

export interface GoalFields {
  title: string;
  description: string;
  /** Target in Rupiah. */
  target: number;
  /** Hidden goals keep counting but the public page shows no progress bar. */
  active: boolean;
}

export interface Goal extends GoalFields {
  id: number;
  /** Paid Rupiah for this goal. */
  raised: number;
  donors: number;
  createdAt: string;
  updatedAt: string;
}

export interface NewDonation {
  token: string;
  goalId: number | null;
  name: string;
  email: string;
  message: string;
  amount: number;
  /** Amount plus the KQRIS unique code: what the donor is asked to pay. */
  totalAmount: number;
  expiresAt: string | null;
}

export interface Donation extends Omit<NewDonation, "expiresAt"> {
  status: OrderStatus;
  issuer: string | null;
  createdAt: string;
  expiresAt: string | null;
  paidAt: string | null;
}

/** What the public page shows of a paid donation: never the email or the amount. */
export interface Supporter {
  name: string;
  message: string;
  paidAt: string;
}

const MAX_LISTED_DONATIONS = 500;
const STATUS_SQL = `CASE WHEN status = 'pending' AND expires_at IS NOT NULL AND expires_at < :now THEN 'expired' ELSE status END`;

const SELECT_GOALS = `
  SELECT g.id, g.title, g.description, g.target, g.active, g.created_at AS createdAt, g.updated_at AS updatedAt,
         COALESCE((SELECT SUM(total_amount) FROM donations d WHERE d.goal_id = g.id AND d.status = 'paid'), 0) AS raised,
         (SELECT COUNT(*) FROM donations d WHERE d.goal_id = g.id AND d.status = 'paid') AS donors
    FROM donation_goals g`;

interface GoalRow extends Omit<Goal, "active"> {
  active: number;
}

function toIso(value: string | null | undefined): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export class DonationsStore {
  private readonly db: DatabaseSync;

  constructor(db: DatabaseSync) {
    this.db = db;
  }

  /** The newest goal, active or not, or undefined before the first one is set. */
  currentGoal(): Goal | undefined {
    const row = this.db.prepare(`${SELECT_GOALS} ORDER BY g.id DESC LIMIT 1`).get() as unknown as GoalRow | undefined;
    return row ? { ...row, active: row.active === 1 } : undefined;
  }

  /** Starts a new goal, so its progress starts from zero; earlier goals keep their donations. */
  startGoal(fields: GoalFields, now = new Date()): Goal {
    this.db
      .prepare("INSERT INTO donation_goals (title, description, target, active, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)")
      .run(fields.title, fields.description, fields.target, fields.active ? 1 : 0, now.toISOString(), now.toISOString());
    return this.currentGoal() as Goal;
  }

  /** Edits the current goal without touching its progress; returns undefined when there is none. */
  updateGoal(fields: GoalFields, now = new Date()): Goal | undefined {
    const goal = this.currentGoal();
    if (!goal) return undefined;
    this.db
      .prepare("UPDATE donation_goals SET title = ?, description = ?, target = ?, active = ?, updated_at = ? WHERE id = ?")
      .run(fields.title, fields.description, fields.target, fields.active ? 1 : 0, now.toISOString(), goal.id);
    return this.currentGoal();
  }

  record(donation: NewDonation, now = new Date()): void {
    this.db
      .prepare(
        `INSERT OR IGNORE INTO donations (token, goal_id, name, email, message, amount, total_amount, created_at, expires_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        donation.token,
        donation.goalId,
        donation.name,
        donation.email.toLowerCase(),
        donation.message,
        donation.amount,
        donation.totalAmount,
        now.toISOString(),
        toIso(donation.expiresAt)
      );
  }

  /** Marks a donation paid; returns false when the token is unknown. Paying twice keeps the first payment. */
  markPaid(token: string, payment: Payment): boolean {
    const result = this.db
      .prepare(
        `UPDATE donations
            SET status = 'paid', total_amount = COALESCE(?, total_amount), issuer = ?, paid_at = COALESCE(?, ?)
          WHERE token = ? AND status != 'paid'`
      )
      .run(payment.totalAmount, payment.issuer, toIso(payment.paidAt), new Date().toISOString(), token);
    if (result.changes > 0) return true;
    return this.db.prepare("SELECT 1 FROM donations WHERE token = ?").get(token) !== undefined;
  }

  list(now = new Date()): Donation[] {
    return this.db
      .prepare(
        `SELECT token, goal_id AS goalId, name, email, message, amount, total_amount AS totalAmount,
                ${STATUS_SQL} AS status, issuer, created_at AS createdAt, expires_at AS expiresAt, paid_at AS paidAt
           FROM donations ORDER BY created_at DESC LIMIT ${MAX_LISTED_DONATIONS}`
      )
      .all({ now: now.toISOString() }) as unknown as Donation[];
  }

  /** Newest paid donations, any goal; anonymous ones keep their message. */
  supporters(limit = 8): Supporter[] {
    return this.db
      .prepare(
        `SELECT name, message, paid_at AS paidAt FROM donations
          WHERE status = 'paid' ORDER BY paid_at DESC LIMIT ?`
      )
      .all(limit) as unknown as Supporter[];
  }

  /** All paid donations, across every goal. */
  totalRaised(): number {
    const row = this.db.prepare("SELECT COALESCE(SUM(total_amount), 0) AS total FROM donations WHERE status = 'paid'").get() as { total: number };
    return row.total;
  }
}

let defaultStore: DonationsStore | undefined;

export function donationsStore(): DonationsStore {
  defaultStore ??= new DonationsStore(database());
  return defaultStore;
}
