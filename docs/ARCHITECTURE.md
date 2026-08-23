# Krishil Resin Art architecture

## Delivery shape

The application is a modular monolith: one React/TypeScript client and one Hono Worker API backed by Cloudflare D1 and R2. The protected private beta is India-only, INR-only, web-only, optimized from 360 px upward, and limited to guest checkout with Vadodara pickup and cash on pickup.

```text
Customer browser                         Owner browser
  |- API-backed catalogue                  `- /owner
  |- versioned local shopping bag               |
  |- guest order or quote                       | Cloudflare Access session
  `- reference + email tracking                 v
              |                           /api/admin/*
              `---------- same-origin ----------|
                               v
                     Cloudflare Worker
                       |- Hono + Zod validation
                       |- Access JWT and owner allowlist
                       |- server pricing and state machines
                       |- optional Turnstile Siteverify
                       `- idempotent commerce writes
                         |                    |
                         v                    v
                    Cloudflare D1        Cloudflare R2
                    commerce/history     product images
```

The private-beta hostname is additionally protected as a whole by a Cloudflare Access application. Before a later public launch, whole-host protection is replaced with protection for `/owner*` and `/api/admin/*`; the Worker continues to validate the Access assertion on every admin API request.

## Module and data boundaries

- `src/features/catalog` fetches `/api/catalog`; the API is authoritative for identity, price, active state, stock state, lead time, and images. Local presentation data keeps browsing usable during a temporary catalogue failure, but checkout always reprices against the Worker catalogue.
- `src/features/cart` owns versioned browser persistence. Cart prices are display data only.
- `src/features/admin` owns typed calls from the live owner workspace. No admin credential is stored in browser storage.
- `worker/schemas.ts` validates untrusted JSON. Unknown fields are rejected.
- `worker/index.ts` owns pricing, idempotency, state transitions, Access validation, tracking privacy, Turnstile verification, and R2 upload validation.
- D1 stores `product_catalog`, orders and immutable order items, quote requests and their items, order/quote status history with actor identity, and transactional outbox events.
- R2 stores product images. D1 holds the current object key and same-origin image URL.

## Commerce and security invariants

1. Money is integer paise; browser-submitted prices are never accepted.
2. Orders accept only `vadodara_pickup` and `cash_on_pickup`.
3. Fixed-price orders and quote-required products use separate write paths.
4. Order and quote creation require a valid `Idempotency-Key`; safe replay returns the original reference.
5. Order items snapshot the server catalogue name and accepted unit price.
6. Out-of-stock or inactive products cannot be ordered or quoted.
7. Customer tracking requires an exact reference and normalized email match; owner identity is removed from public history.
8. When `TURNSTILE_SECRET_KEY` is configured, order, quote, and tracking requests must pass Siteverify with the expected action and allowed hostname. Tokens are sent in JSON for writes and `x-turnstile-token` for tracking so they do not appear in URLs.
9. Production admin APIs require a valid Cloudflare Access JWT with the configured issuer/audience and an email in `OWNER_EMAILS`. Missing configuration fails closed. `DEV_ADMIN_TOKEN` works only when `ENVIRONMENT=development`.
10. Every owner status or quote change records time, owner email, note, and applicable price/date. Terminal states cannot be reopened through the API.
11. Images must be JPEG, PNG, or WebP, at most 5 MB, and pass byte-signature validation before R2 storage.

## Implemented API

| Method | Route | Purpose |
|---|---|---|
| `GET` | `/api/health` | Service and D1 binding health |
| `GET` | `/api/catalog` | Active D1 catalogue, with Worker fallback if storage is unavailable |
| `GET` | `/api/product-images/*` | Same-origin R2 product-image delivery |
| `POST` | `/api/orders` | Create an idempotent fixed-price pickup order |
| `POST` | `/api/quotes` | Create an idempotent owner-reviewed quote request |
| `GET` | `/api/orders/:reference?email=` | Privacy-scoped order items and status history |
| `GET` | `/api/quotes/:reference?email=` | Privacy-scoped quote items, price/date, and history |
| `GET` | `/api/admin/orders` | Paginated/filterable owner order queue |
| `GET` | `/api/admin/orders/:reference` | Full order, customer, item, and history detail |
| `PATCH` | `/api/admin/orders/:reference/status` | Validated persistent order transition |
| `GET` | `/api/admin/quotes` | Paginated/filterable quote queue |
| `GET` | `/api/admin/quotes/:reference` | Full quote and history detail |
| `PATCH` | `/api/admin/quotes/:reference` | Quote status, price, date, and note update |
| `GET` | `/api/admin/products` | Complete owner catalogue, including inactive products |
| `POST` | `/api/admin/products` | Create a catalogue product |
| `PATCH` | `/api/admin/products/:id` | Update product copy, price, availability, and ordering |
| `POST` | `/api/admin/products/:id/image` | Validate and store a product image in R2 |

`GET /api/admin/operations` remains only as a compatibility endpoint for the earlier preview. New clients use the resource-specific APIs. Errors use `{ "error": { "code", "message", "requestId" } }`; JSON request bodies are limited to 256 KB.

## State and reliability model

- Orders move `received → confirmed → in_production → ready_for_pickup → completed`, with validated delayed and cancellation branches.
- Quotes move from `owner_review` to `contacted`, `accepted`, or `declined`; accepted quotes require a quoted price.
- D1 batch writes keep creation, line items, history, and outbox records together.
- A five-minute scheduled processor delivers outbox events through Resend when `RESEND_API_KEY` and `RESEND_FROM_EMAIL` are configured. It uses leases, retry backoff, a maximum-attempt limit, and idempotency keys; without those secrets it remains inert and the owner dashboard is the private-beta notification surface.
- CI runs typecheck, tests, and production build on pull requests and `main`. Production deployment is a separate manual workflow.
- D1 Time Travel is the initial recovery mechanism; a restore rehearsal is a release gate, not an automated application feature.

## Deliberate boundaries

There is no customer customization, personalization upload, shipping, online payment capture, automatic email/WhatsApp delivery, customer account, refund automation, or multilingual content. Placeholder legal pages are visibly non-production until owner-reviewed copy replaces them.
