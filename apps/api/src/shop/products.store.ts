import { randomBytes } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { database } from "./database.ts";

export type BillingPeriod = "one-time" | "month";
export type ProductStatus = "available" | "in_development";

export const billingPeriods: BillingPeriod[] = ["one-time", "month"];
export const productStatuses: ProductStatus[] = ["available", "in_development"];

export interface ProductFields {
  name: string;
  summary: string;
  description: string;
  /** Price in Rupiah. */
  price: number;
  period: BillingPeriod;
  /** What one purchase covers, e.g. seats or devices. */
  license: string;
  status: ProductStatus;
  published: boolean;
}

export interface Product extends ProductFields {
  slug: string;
  /** Image ids in display order; the first is the cover. */
  imageIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface ProductImage {
  mime: string;
  data: Uint8Array;
}

interface ProductRow extends Omit<Product, "published" | "imageIds"> {
  published: number;
  imageIds: string | null;
}

const SELECT_PRODUCTS = `
  SELECT p.slug, p.name, p.summary, p.description, p.price, p.period, p.license, p.status, p.published,
         p.created_at AS createdAt, p.updated_at AS updatedAt,
         (SELECT group_concat(id, ',') FROM (SELECT id FROM product_images i WHERE i.product_slug = p.slug ORDER BY position, created_at)) AS imageIds
    FROM products p`;

export const MAX_IMAGES_PER_PRODUCT = 8;

function toProduct(row: ProductRow): Product {
  return { ...row, published: row.published === 1, imageIds: row.imageIds ? row.imageIds.split(",") : [] };
}

export class ProductsStore {
  private readonly db: DatabaseSync;

  constructor(db: DatabaseSync) {
    this.db = db;
  }

  list({ publishedOnly }: { publishedOnly: boolean }): Product[] {
    const where = publishedOnly ? "WHERE p.published = 1" : "";
    const rows = this.db.prepare(`${SELECT_PRODUCTS} ${where} ORDER BY p.sort_order, p.created_at`).all() as unknown as ProductRow[];
    return rows.map(toProduct);
  }

  find(slug: string, { publishedOnly }: { publishedOnly: boolean }): Product | undefined {
    const where = publishedOnly ? "AND p.published = 1" : "";
    const row = this.db.prepare(`${SELECT_PRODUCTS} WHERE p.slug = ? ${where}`).get(slug) as unknown as ProductRow | undefined;
    return row ? toProduct(row) : undefined;
  }

  /** Returns false when the slug is already taken. */
  create(slug: string, fields: ProductFields, now = new Date()): boolean {
    if (this.find(slug, { publishedOnly: false })) return false;
    const { next } = this.db.prepare("SELECT COALESCE(MAX(sort_order), -1) + 1 AS next FROM products").get() as { next: number };
    this.db
      .prepare(
        `INSERT INTO products (slug, name, summary, description, price, period, license, status, published, sort_order, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(slug, fields.name, fields.summary, fields.description, fields.price, fields.period, fields.license, fields.status, fields.published ? 1 : 0, next, now.toISOString(), now.toISOString());
    return true;
  }

  /** Returns false when the product does not exist. */
  update(slug: string, fields: ProductFields, now = new Date()): boolean {
    const result = this.db
      .prepare(
        `UPDATE products SET name = ?, summary = ?, description = ?, price = ?, period = ?, license = ?, status = ?, published = ?, updated_at = ?
          WHERE slug = ?`
      )
      .run(fields.name, fields.summary, fields.description, fields.price, fields.period, fields.license, fields.status, fields.published ? 1 : 0, now.toISOString(), slug);
    return result.changes > 0;
  }

  /** Deletes the product and its images; past orders keep their own copy of the name and price. */
  remove(slug: string): boolean {
    return this.db.prepare("DELETE FROM products WHERE slug = ?").run(slug).changes > 0;
  }

  imageCount(slug: string): number {
    const { count } = this.db.prepare("SELECT COUNT(*) AS count FROM product_images WHERE product_slug = ?").get(slug) as { count: number };
    return count;
  }

  addImage(slug: string, image: ProductImage, now = new Date()): string {
    const id = randomBytes(16).toString("hex");
    const { next } = this.db
      .prepare("SELECT COALESCE(MAX(position), -1) + 1 AS next FROM product_images WHERE product_slug = ?")
      .get(slug) as { next: number };
    this.db
      .prepare("INSERT INTO product_images (id, product_slug, mime, data, position, created_at) VALUES (?, ?, ?, ?, ?, ?)")
      .run(id, slug, image.mime, image.data, next, now.toISOString());
    return id;
  }

  image(id: string): ProductImage | undefined {
    return this.db.prepare("SELECT mime, data FROM product_images WHERE id = ?").get(id) as unknown as ProductImage | undefined;
  }

  removeImage(id: string): boolean {
    return this.db.prepare("DELETE FROM product_images WHERE id = ?").run(id).changes > 0;
  }

  /** Moves an image to the front so it becomes the cover. */
  makeCover(id: string): boolean {
    const row = this.db.prepare("SELECT product_slug AS slug FROM product_images WHERE id = ?").get(id) as { slug: string } | undefined;
    if (!row) return false;
    this.db
      .prepare("UPDATE product_images SET position = (SELECT MIN(position) - 1 FROM product_images WHERE product_slug = ?) WHERE id = ?")
      .run(row.slug, id);
    return true;
  }
}

let defaultStore: ProductsStore | undefined;

export function productsStore(): ProductsStore {
  defaultStore ??= new ProductsStore(database());
  return defaultStore;
}
