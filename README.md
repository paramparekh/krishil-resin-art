# Krishil Resin Art

Krishil Resin Art is a mobile-first storefront and owner operations application for a resin-art studio in Vadodara. Customers can browse the catalogue, place fixed-price cash-on-pickup orders, submit quote requests, and track requests without creating an account. The owner workspace manages orders, quotes, catalogue content, availability, and product images.

## Handoff status

Status as of September 27, 2026: **the application is implemented as a protected private beta; it is not approved for public ordering**.

| Area | Status |
|---|---|
| Storefront and guest checkout | Implemented |
| Quote and reference/email tracking flows | Implemented |
| D1-backed owner order, quote, and catalogue operations | Implemented |
| R2 product-image support | Implemented in code; production bucket must be verified |
| Cloudflare Access protection | Implemented in code; production application and owner allowlist must be verified |
| Turnstile | Implemented but optional for the protected beta; required before public forms |
| Transactional email | Outbox processor implemented; Resend configuration and delivery testing remain |
| CI | Latest recorded `main` run passed on August 24, 2026 |
| Deployment | Manual workflow exists; no private-beta deployment run is recorded in GitHub Actions |
| Public launch | Blocked on business content, legal copy, production security/configuration, and acceptance testing |

The repository passed local typechecking and its 32-test suite immediately before this handoff. The final handoff commit is also expected to pass the production build and GitHub quality workflow.

The prioritized work queue and release gates live in [Next steps](docs/NEXT-STEPS.md). That file is the single source of truth for unfinished work.

## Current product scope

- React/TypeScript storefront with home, shop, product, bag, checkout, tracking, and legal-placeholder routes
- Guest checkout limited to Vadodara pickup and `cash_on_pickup`
- Separate fixed-price order and owner-reviewed quote flows
- Server-authoritative prices, availability, idempotency, and status transitions
- Protected `/owner` workspace for orders, quotes, catalogue data, and images
- Cloudflare Access JWT validation and exact owner-email allowlisting for `/api/admin/*`
- Optional Turnstile verification for order, quote, and tracking requests
- D1 persistence, R2 image storage, and an email outbox processor
- Manual GitHub Actions deployment for the protected beta

Not in scope: customization/design tools, customer uploads, shipping, online payments, customer accounts, refund automation, or multilingual content. These require separate product and operational approval.

## Technology and architecture

- React 19, TypeScript, Vite, React Router
- Hono Worker API with Zod validation
- Cloudflare Workers, D1, R2, Access, and optional Turnstile
- Vitest and Testing Library
- GitHub Actions for CI and manual private-beta deployment

The application is a modular monolith: the React client is in `src/`, the Worker API is in `worker/`, and forward-only D1 migrations are in `migrations/`. See [Architecture](docs/ARCHITECTURE.md) for API routes, security invariants, and state transitions.

## Repository map

| Path | Purpose |
|---|---|
| `src/` | React storefront, owner workspace, features, styles, and client tests |
| `worker/` | Hono API, validation, authentication, commerce rules, scheduled outbox, and API tests |
| `migrations/` | Ordered D1 schema migrations; do not rewrite applied migrations |
| `public/` | Static brand and product assets plus response headers |
| `docs/` | Architecture, operations, launch, and handoff documentation |
| `.github/workflows/` | CI and manually triggered private-beta deployment |
| `wrangler.jsonc` | Cloudflare Worker, D1, R2, cron, assets, and observability configuration |

Generated directories such as `node_modules/`, `dist/`, `.wrangler/`, and `.logs/` are intentionally ignored and should not be committed.

## Local development

Use Node.js 24 to match CI.

```bash
npm install
cp .dev.vars.example .dev.vars
npm run dev
```

The pre-development script applies pending migrations to the local D1 database. Vite prints the local URL, normally `http://127.0.0.1:5173/`; API health is available at `/api/health`.

`.dev.vars` is local-only and ignored. Do not commit real email addresses, Access values, API tokens, or service credentials. Loopback development authorizes the owner workspace without weakening deployed authentication.

## Quality gates

Run all checks before opening or merging a pull request:

```bash
npm run typecheck
npm test
npm run build
```

CI runs the same checks for pull requests and pushes to `main`.

## Configuration

Start from `.dev.vars.example`. The main runtime settings are:

- `ENVIRONMENT` and `PRIVATE_BETA`
- `ACCESS_TEAM_DOMAIN`, `ACCESS_AUD`, and `OWNER_EMAILS`
- `TURNSTILE_SECRET_KEY` and `TURNSTILE_HOSTNAMES`
- `RESEND_API_KEY` and `RESEND_FROM_EMAIL`
- `DEV_ADMIN_TOKEN` for non-browser local API clients only

Build-time settings are `VITE_PRIVATE_BETA` and, when enabled, `VITE_TURNSTILE_SITE_KEY`. Production secrets belong in Cloudflare or the protected GitHub environment, never in the repository.

## Deployment and operations

Do not use a local `npm run deploy` as the normal production path. Follow [Production setup](docs/PRODUCTION-SETUP.md), then manually run **Deploy private beta** in GitHub Actions. The workflow validates the build, applies remote migrations, and deploys the Worker and assets.

Keep the complete beta hostname behind Cloudflare Access until every private-beta release gate is complete. Before public launch, retain Access protection for `/owner*` and `/api/admin/*`, enable and validate Turnstile, approve customer-facing content and policies, and verify notifications and recovery. Use the [Launch runbook](docs/LAUNCH-RUNBOOK.md) for the release procedure and [Owner quick start](docs/OWNER-QUICK-START.md) for day-to-day operations.

## Handoff documentation

- [Next steps and release gates](docs/NEXT-STEPS.md)
- [Architecture and security model](docs/ARCHITECTURE.md)
- [Production resource setup](docs/PRODUCTION-SETUP.md)
- [Private-beta launch runbook](docs/LAUNCH-RUNBOOK.md)
- [Owner quick start](docs/OWNER-QUICK-START.md)
