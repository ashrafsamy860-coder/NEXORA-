# NEXORA Store

A multi-department storefront built with Next.js App Router, React, TypeScript, Tailwind CSS and Redux Toolkit. The application does not require a SQL database or database credentials.

## Requirements

- Node.js 20.19 or newer (22.x recommended)
- npm
- Internet access for the live product catalogue

## Quick start

```bash
npm install
npm run dev
```

Open http://localhost:3000. No `.env` file or environment variables are required.

## Product catalogue

Product data is fetched server-side from DummyJSON (`https://dummyjson.com/products?limit=0`) and cached/revalidated every five minutes. Results are normalized into the store's `Product` type. If the external service is unavailable or returns invalid data, a small built-in fallback catalogue keeps product browsing and checkout available. Search, category filtering, sorting and pagination are applied by the existing product browser.

## Browser storage and checkout

- Redux Toolkit holds the active cart and wishlist; both are hydrated from and persisted to localStorage.
- Checkout validates customer fields in the browser and checks product availability and prices against the server-fetched catalogue. Only product IDs and quantities are sent to the server for total calculation; customer and delivery details stay in localStorage.
- This project has no order persistence service, payment processor, stock reservation, customer accounts or cross-device synchronization. Checkout only creates a reference and saves a summary (including the entered contact and delivery details) in the current browser's localStorage. It does not submit an order or process payment.
- `/orders` shows checkout summaries saved in that browser. Browser storage can be cleared or unavailable, and these records are not backed up or available on other devices.

Do not use the demo checkout for real sales. To accept orders, integrate a trusted order service and payment provider, and update the privacy notice and production policies accordingly.

## Main routes

- `/` — homepage and departments
- `/departments/[slug]` — department landing pages
- `/products` — searchable, filterable and sortable catalogue
- `/products/[id]` — product details
- `/cart`, `/wishlist`, `/checkout` — shopping flow
- `/orders` — browser-local checkout history
- `/api/products` — product lookup for saved wishlist items
- `/api/orders` — validates checkout fields, checks the current catalogue and returns a non-persistent checkout summary

## Deployment

Use the standard `npm run build` command. No database or application environment variables are required on Vercel. The live catalogue does require outbound access to DummyJSON; the bundled fallback is intentionally limited and is not a substitute for the full external catalogue.

## Production checklist

Before handling real customers, implement and test persistent order storage, authentication and authorization where needed, verified payment webhooks, stock reservation and order status workflows, rate limiting, audit logs, monitoring, backups, and a privacy policy reviewed for the business and applicable laws.
