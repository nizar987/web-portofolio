import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { seedProducts } from "./seed-products.ts";

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS orders (
    token TEXT PRIMARY KEY,
    slug TEXT NOT NULL,
    product_name TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    customer_email TEXT NOT NULL,
    price INTEGER NOT NULL,
    total_amount INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    issuer TEXT,
    created_at TEXT NOT NULL,
    expires_at TEXT,
    paid_at TEXT
  );
  CREATE INDEX IF NOT EXISTS orders_email ON orders (customer_email);

  CREATE TABLE IF NOT EXISTS products (
    slug TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    summary TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    price INTEGER NOT NULL,
    period TEXT NOT NULL,
    license TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL,
    published INTEGER NOT NULL DEFAULT 1,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS product_images (
    id TEXT PRIMARY KEY,
    product_slug TEXT NOT NULL REFERENCES products (slug) ON DELETE CASCADE,
    mime TEXT NOT NULL,
    data BLOB NOT NULL,
    position INTEGER NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS product_images_slug ON product_images (product_slug, position);

  CREATE TABLE IF NOT EXISTS coupons (
    code TEXT PRIMARY KEY,
    product_slug TEXT,
    kind TEXT NOT NULL,
    value INTEGER NOT NULL,
    active INTEGER NOT NULL DEFAULT 1,
    expires_at TEXT,
    max_uses INTEGER,
    created_at TEXT NOT NULL
  );

  -- Free pre-order sign-ups (see preorders.store.ts for the apps that take them).
  CREATE TABLE IF NOT EXISTS preorders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_slug TEXT NOT NULL,
    name TEXT NOT NULL DEFAULT '',
    email TEXT NOT NULL,
    created_at TEXT NOT NULL,
    UNIQUE (product_slug, email)
  );

  -- The goal with the highest id is the current one; starting a new goal resets the progress bar.
  CREATE TABLE IF NOT EXISTS donation_goals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    target INTEGER NOT NULL,
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS donations (
    token TEXT PRIMARY KEY,
    goal_id INTEGER,
    name TEXT NOT NULL DEFAULT '',
    email TEXT NOT NULL,
    message TEXT NOT NULL DEFAULT '',
    amount INTEGER NOT NULL,
    total_amount INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    issuer TEXT,
    created_at TEXT NOT NULL,
    expires_at TEXT,
    paid_at TEXT
  );
  CREATE INDEX IF NOT EXISTS donations_goal ON donations (goal_id, status);
`;

interface SeedProduct {
  slug: string;
  name: string;
  summary: string;
  description: string;
  price: number;
  period: string;
  license: string;
  status: string;
}

function addColumnIfMissing(db: DatabaseSync, table: string, column: string, definition: string): void {
  const columns = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
  if (!columns.some((existing) => existing.name === column)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
}

/** First run only: fills the catalog with the apps the shop launched with, so the shop is never empty. */
function seedCatalog(db: DatabaseSync): void {
  const { count } = db.prepare("SELECT COUNT(*) AS count FROM products").get() as { count: number };
  if (count > 0) return;
  const now = new Date().toISOString();
  const insert = db.prepare(
    `INSERT INTO products (slug, name, summary, description, price, period, license, status, published, sort_order, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)`
  );
  (seedProducts satisfies SeedProduct[]).forEach((product, index) => {
    insert.run(product.slug, product.name, product.summary, product.description, product.price, product.period, product.license, product.status, index, now, now);
  });
}

export function openDatabase(path: string, { seed = true } = {}): DatabaseSync {
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec("PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;");
  db.exec(SCHEMA);
  // Columns added after the first release of the orders table.
  addColumnIfMissing(db, "orders", "coupon_code", "TEXT");
  addColumnIfMissing(db, "orders", "discount", "INTEGER NOT NULL DEFAULT 0");
  if (seed) seedCatalog(db);
  return db;
}

let shared: DatabaseSync | undefined;

/** The shared database, opened on first use at SHOP_DB_PATH (default: apps/api/data/shop.db). */
export function database(): DatabaseSync {
  shared ??= openDatabase(process.env.SHOP_DB_PATH ?? join(process.cwd(), "data", "shop.db"));
  return shared;
}
