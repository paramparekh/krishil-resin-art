# Krishil Resin Art

A mobile-first e-commerce gift for a Vadodara resin-art studio. Customers can shop ready-made products, submit owner-reviewed quote requests, and create constrained product designs without the manufacturing risk of an unrestricted Canva clone.

## Current production slice

- Responsive storefront routes and two initial customization-studio routes
- Versioned, `localStorage`-persisted bag for standard and customized items
- Guest checkout with free Vadodara pickup and cash on pickup
- Quote-first workflow for products without an approved final price
- Mobile owner workspace prototype with review, production, pickup and delay states
- Hono Worker API, strict Zod validation, D1 schema, server-authoritative pricing and idempotent writes
- Free-tier-first Cloudflare deployment configuration

Online payments, shipping, real customer notifications and public owner access are intentionally disabled until their operational and security prerequisites are complete. See [deferred decisions](docs/DEFERRED-DECISIONS.md).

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

The initial deployment targets Cloudflare Workers + D1 because both can remain on free tiers and keep the browser/API same-origin. Create a D1 database, replace the placeholder database ID in `wrangler.jsonc`, apply remote migrations, and run:

```bash
npx wrangler d1 migrations apply krishil-resin-art --remote
npm run deploy
```

Do not add secrets to the repository. Follow the complete [launch runbook](docs/LAUNCH-RUNBOOK.md) before accepting real orders.

## Design and engineering notes

- [System architecture](docs/ARCHITECTURE.md)
- [Deferred owner and operational decisions](docs/DEFERRED-DECISIONS.md)
- [Launch and handoff runbook](docs/LAUNCH-RUNBOOK.md)

All displayed launch prices and lead times are suggestions until approved by the owner of Krishil Resin Art.
