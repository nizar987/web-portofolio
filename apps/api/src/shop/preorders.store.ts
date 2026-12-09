import type { DatabaseSync } from "node:sqlite";
import { database } from "./database.ts";

/** Apps that take free pre-orders, by slug. Their pages live in the web app (apps/web/src/app/pre-order). */
export const preorderApps: Readonly<Record<string, string>> = { tandai: "Tandai" };

export interface Preorder {
  id: number;
  productSlug: string;
  /** The app's name, or its slug when it no longer takes pre-orders. */
  productName: string;
  name: string;
  email: string;
  createdAt: string;
}

export class PreordersStore {
  private readonly db: DatabaseSync;

  constructor(db: DatabaseSync) {
    this.db = db;
  }

  /** Signing up twice for the same app keeps the first sign-up; returns false then. */
  add(productSlug: string, signup: { name: string; email: string }, now = new Date()): boolean {
    const result = this.db
      .prepare("INSERT OR IGNORE INTO preorders (product_slug, name, email, created_at) VALUES (?, ?, ?, ?)")
      .run(productSlug, signup.name, signup.email.toLowerCase(), now.toISOString());
    return result.changes > 0;
  }

  list(): Preorder[] {
    const rows = this.db
      .prepare("SELECT id, product_slug AS productSlug, name, email, created_at AS createdAt FROM preorders ORDER BY created_at DESC, id DESC")
      .all() as unknown as Omit<Preorder, "productName">[];
    return rows.map((row) => ({ ...row, productName: preorderApps[row.productSlug] ?? row.productSlug }));
  }

  remove(id: number): boolean {
    return this.db.prepare("DELETE FROM preorders WHERE id = ?").run(id).changes > 0;
  }
}

let defaultStore: PreordersStore | undefined;

export function preordersStore(): PreordersStore {
  defaultStore ??= new PreordersStore(database());
  return defaultStore;
}
