# Web CV Portfolio

Personal portfolio monorepo built with Next.js, NestJS, Tailwind CSS, TypeScript, and pnpm workspaces.

## Structure

- `apps/web` - Next.js portfolio UI with Tailwind CSS
- `apps/api` - NestJS API for portfolio metadata and contact form

## Run Locally

```bash
pnpm install
pnpm dev
```

Web: `http://localhost:3001`

API:

- `GET http://localhost:4000/api/health`
- `GET http://localhost:4000/api/portfolio`
- `POST http://localhost:4000/api/contact`
- `POST http://localhost:4000/api/checkout` - creates a KQRIS QRIS payment for a shop app
- `POST http://localhost:4000/api/webhooks/kqris` - KQRIS `payment.success` webhook (HMAC-verified)

## Shop payments (KQRIS)

Set `KQRIS_API_KEY` and `KQRIS_WEBHOOK_SECRET` for the API (see `.env.example`), and point the webhook URL in the KQRIS CMS to `<public API URL>/api/webhooks/kqris`. Products, prices and photos are managed in the CMS. Paid orders show up in the KQRIS transaction list and as `PAID` lines in the API log; delivery to the buyer is manual for now.

Products, photos, coupons and orders are saved in one SQLite file (`SHOP_DB_PATH`, default `apps/api/data/shop.db`). On first start it is filled with the apps from `apps/api/src/shop/seed-products.ts`, all as "In development" (Pre-order) with placeholder prices. Use a host with a persistent disk for the API, or products, photos and order history are lost on redeploy.

## CMS

`/cms` has three sections:

- **Sales**: revenue, orders and customers.
- **Products**: add or edit apps (description, price, billing, status, draft), and upload up to 8 photos each (JPEG, PNG or WebP, 5 MB). The first photo is the cover. Status "Available" shows a Buy button; "In development" shows Pre-order.
- **Coupons**: percent or fixed-amount codes for one app or all apps, with an optional expiry date and use limit (paid orders count as uses). A price never drops below Rp 1.000.

The CMS is not linked from the site and is marked `noindex`. Only `ADMIN_EMAIL` with the matching password can sign in; sessions last 12 hours, and 5 failed logins lock an IP for 15 minutes.

```bash
pnpm --filter @web-cv/api hash-password   # prints ADMIN_PASSWORD_HASH
openssl rand -hex 32                      # use as ADMIN_SESSION_SECRET
```

Run the API tests (signature, login/session, orders, products, coupons) with `pnpm --filter @web-cv/api test`.

## Customize

Edit portfolio content in `apps/web/src/lib/portfolio.ts`. The API sample data is in `apps/api/src/portfolio.data.ts`.

Copy `.env.example` to `.env` if you want to change the API URL, port, or CORS origin.
