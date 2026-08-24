# Krishil Resin Art

A mobile-first e-commerce application for a Vadodara resin-art studio. Customers can browse the live catalogue, place fixed-price cash-on-pickup orders, submit quote requests, and track either request without creating an account. The owner can manage real D1 orders, quotes, catalogue content, availability, and product images from a protected workspace.

## Current release: protected private beta

- React/TypeScript storefront with home, shop, product, bag, checkout, tracking, and legal-placeholder routes
- Guest checkout limited to Vadodara pickup and `cash_on_pickup`
- Quote-first flow for products that require owner pricing or inspection
- D1-backed catalogue with server-authoritative prices and availability
- Live `/owner` workspace for order status, quote price/date/status, and catalogue management
- Cloudflare Access JWT validation plus an exact owner-email allowlist for `/api/admin/*`
- R2 product-image storage with JPEG, PNG, and WebP signature validation and a 5 MB limit
- Optional Cloudflare Turnstile verification for public order, quote, and tracking requests
- Manual GitHub Actions private-beta deployment after typecheck, tests, and build pass

Customer-facing customization is not part of this release. There is no design canvas, personalization, photo upload, shipping, online payment, customer account, or multilingual workflow. The private-beta hostname must remain protected by Cloudflare Access until the owner approves the catalogue, contact details, legal copy, and public operations.

## Run locally

Use Node.js 22 or newer and npm.

```bash
npm install
npm run dev
```

The development URL is printed by Vite, and `npm run dev` applies pending local D1 migrations before startup. API health is available at `/api/health`. Copy `.dev.vars.example` to `.dev.vars` for local Worker configuration; never commit real values. In development, the owner workspace is available only on `localhost`, `127.0.0.1`, or `::1`. Non-loopback development API clients require `DEV_ADMIN_TOKEN`; production owner access never uses that token and always validates Cloudflare Access.

Quality gates:

```bash
npm run typecheck
npm test
npm run build
```

## Deploy the private beta

Provision the R2 bucket, Cloudflare Zero Trust application, and two-person owner allowlist described in [production setup](docs/PRODUCTION-SETUP.md). Configure the GitHub `private-beta` environment, then manually run **Deploy private beta**. The workflow builds with `VITE_PRIVATE_BETA=true`, applies remote migrations, injects the environment's D1 ID into a generated deployment config, and deploys the Worker and assets.

Do not run a public launch from `npm run deploy`. Keep whole-host Access protection in place and follow the [launch runbook](docs/LAUNCH-RUNBOOK.md).

## Project documentation

- [System architecture](docs/ARCHITECTURE.md)
- [Deferred decisions and required owner inputs](docs/DEFERRED-DECISIONS.md)
- [Private-beta launch and acceptance runbook](docs/LAUNCH-RUNBOOK.md)
- [Production resource setup](docs/PRODUCTION-SETUP.md)
- [Owner quick start](docs/OWNER-QUICK-START.md)

All initial prices, lead times, product copy, and placeholder policy pages require explicit owner approval before the storefront becomes public.
