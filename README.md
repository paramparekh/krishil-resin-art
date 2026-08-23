# Krishil Resin Art

A mobile-first e-commerce application for a Vadodara resin-art studio. Customers can browse handcrafted products, order fixed-price pieces for local pickup, and submit an owner-reviewed inquiry when an item needs inspection before pricing.

## Version 1 scope

- Responsive home, catalog, product, bag, checkout and owner routes
- Versioned, `localStorage`-persisted shopping bag for catalog products
- Guest checkout with Vadodara pickup and cash on pickup
- Quote-first inquiry flow for products without an approved final price
- Mobile owner workspace prototype for orders, inquiries, production, pickup and delays
- Hono Worker API, strict Zod validation, D1 schema, server-authoritative pricing and idempotent writes
- Free-tier-first Cloudflare deployment configuration

Customer-facing product customization is intentionally outside version 1. Products are sold as listed; a future personalization workflow must be separately designed and approved.

Online payments, shipping, real customer notifications and public owner access remain disabled until their operational and security prerequisites are complete. See [deferred decisions](docs/DEFERRED-DECISIONS.md).

## Run locally

Requires Node.js 22+ and npm.

```bash
npm install
npx wrangler d1 migrations apply krishil-resin-art --local
npm run dev
```

Quality checks:

```bash
npm run typecheck
npm test
npm run build
```

The Vite app is served at the URL printed by the development command. API health is at `/api/health`.

## Deploy

Create a Cloudflare D1 database, replace the placeholder database ID in `wrangler.jsonc`, apply remote migrations and run:

```bash
npx wrangler d1 migrations apply krishil-resin-art --remote
npm run deploy
```

Do not commit secrets. Follow the complete [launch runbook](docs/LAUNCH-RUNBOOK.md) before accepting real orders.

## Engineering notes

- [System architecture](docs/ARCHITECTURE.md)
- [Deferred owner and operational decisions](docs/DEFERRED-DECISIONS.md)
- [Launch and handoff runbook](docs/LAUNCH-RUNBOOK.md)

All displayed launch prices and lead times are suggestions until approved by the owner of Krishil Resin Art.
