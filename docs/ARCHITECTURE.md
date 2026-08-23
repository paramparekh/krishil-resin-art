# Krishil Resin Art architecture

## Delivery shape

Version 1 is a modular monolith: one React/TypeScript web client and one Hono Worker API backed by Cloudflare D1. It avoids microservices, a paid database and a separate admin application while keeping clear module boundaries.

The launch is India-only, INR-only, web-only, guest-checkout enabled and optimized for phones. Fulfilment is Vadodara pickup. Version 1 sells catalog-defined products and contains no customer customization studio, photo upload or design payload.

```text
Mobile or desktop browser
  |- Storefront and catalog
  |- Local, versioned shopping bag
  |- Guest checkout or product inquiry
  `- Owner workspace
             | same-origin /api
             v
Cloudflare Worker (Hono + Zod)
  |- catalog-authoritative pricing
  |- order and inquiry workflows
  |- idempotency and validation
  |- customer order lookup
  `- protected owner operations
             |
             v
Cloudflare D1
  |- product_catalog
  |- orders and immutable order_items
  |- quote_requests
  |- order_status_history
  `- outbox_events
```

## Module boundaries

- `src/data` owns the read-only launch catalog used by the storefront.
- `src/features/cart` owns browser cart state and versioned persistence. It stores product identifiers and quantities; it does not decide prices.
- `src/pages` composes customer and owner workflows.
- `worker/schemas.ts` owns untrusted API input validation.
- `worker/catalog.ts` is the Worker fallback catalog. D1 is authoritative after migrations.
- `worker/index.ts` owns HTTP orchestration and computes totals from the server catalog.

## Commerce invariants

1. Money is stored as integer paise.
2. Browser-submitted prices are never accepted or persisted.
3. Fixed-price orders and quote-required inquiries use different workflows.
4. Every write requires an `Idempotency-Key`; a replay returns the original reference.
5. Order items retain the server catalog name and accepted unit price.
6. Quantity is an integer from 1 to 20 per line.
7. Online payments stay disabled until merchant onboarding and signed callbacks exist.
8. Owner operations fail closed unless owner authentication is configured.

## API summary

| Method | Route | Purpose |
|---|---|---|
| `GET` | `/api/health` | Deployment and binding health |
| `GET` | `/api/catalog` | Active server catalog |
| `POST` | `/api/orders` | Create a fixed-price pickup order |
| `POST` | `/api/quotes` | Submit a product inquiry for owner review |
| `GET` | `/api/orders/:reference?email=` | Privacy-scoped guest tracking lookup |
| `GET` | `/api/admin/operations` | Protected owner queue |
| `PATCH` | `/api/admin/orders/:reference/delay` | Save a new date and queue a customer message |

Errors use `{ "error": { "code", "message", "requestId" } }`. Request bodies are limited to 256 KB. Version 1 accepts no customer image uploads.

## Reliability and security

D1 batch writes keep each order, its items, initial history record and outbox event together. The outbox is the seam for later email, WhatsApp and payment processing. Static UI and API remain same-origin on Cloudflare's free tier.

- Strict schemas reject extra input fields.
- Customer details require a matching reference and normalized email.
- Owner APIs fail closed when admin credentials are absent.
- Logs contain request identifiers, not customer payloads.
- Security headers apply to API responses.
- D1 constraints protect pricing modes, quantities and replay keys.

## Mobile requirements

The storefront and owner workspace start at 360 px, use controls at least 44 px high and progressively enhance into desktop columns. Catalog, bag and checkout must work without horizontal scrolling or hover-only controls. Checkout uses semantic fields, mobile keyboard hints and clear validation.
