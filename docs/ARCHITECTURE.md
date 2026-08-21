# Krishil Resin Art architecture

## Delivery shape

Version 1 is a modular monolith: one React/TypeScript web client and one Hono Worker API backed by Cloudflare D1. It intentionally avoids microservices, a paid database, and a separate admin application. This is enough for the expected initial traffic while keeping the boundaries needed to replace an integration later.

The initial launch is India-only, INR-only, web-only, guest-checkout enabled, and optimized for phones. Fulfilment is Vadodara pickup. The first customization templates are constrained, product-specific experiences rather than an unrestricted design canvas.

```text
Mobile or desktop browser
  ├─ Storefront/catalog
  ├─ Constrained customization studio
  ├─ Local, versioned shopping bag
  ├─ Guest checkout / quote request
  └─ Owner workspace
             │ same-origin /api
             ▼
Cloudflare Worker (Hono + Zod)
  ├─ catalog-authoritative pricing
  ├─ orders and quote workflows
  ├─ idempotency and validation
  ├─ customer order lookup
  └─ protected owner operations
             │
             ▼
Cloudflare D1
  ├─ product_catalog
  ├─ orders / immutable order_items
  ├─ quote_requests
  ├─ order_status_history
  └─ outbox_events
```

## Module boundaries

- `src/data` owns the read-only launch catalog used by the storefront.
- `src/features/customizer` owns templates, design-state constraints, and snapshot production.
- `src/features/cart` owns the browser cart contract and versioned persistence. It accepts ready-made and customized items. It does not decide prices.
- `src/pages` composes customer and owner workflows.
- `worker/schemas.ts` owns untrusted API-input validation.
- `worker/catalog.ts` is the Worker fallback catalog. D1 is authoritative after migrations.
- `worker/index.ts` owns HTTP orchestration. It computes totals from the server catalog and never accepts browser prices.

## Commerce invariants

1. Money is stored as integer paise.
2. A browser-submitted price is neither accepted nor persisted.
3. Fixed-price and quote-required lines use different API workflows.
4. Every order and quote write requires an `Idempotency-Key`; a replay returns the original reference.
5. A submitted customization is stored as a JSON snapshot on its order item. Later template changes cannot mutate the order.
6. Quantity is an integer between 1 and 20 per line in v1.
7. Online-payment UI stays disabled until merchant onboarding and signed payment callbacks exist.
8. Owner operations remain unavailable unless an owner secret/authentication layer is configured.

## API summary

| Method | Route | Purpose |
|---|---|---|
| `GET` | `/api/health` | Deployment and binding health |
| `GET` | `/api/catalog` | Active server catalog |
| `POST` | `/api/orders` | Create a fixed-price Vadodara-pickup order |
| `POST` | `/api/quotes` | Submit owner-reviewed selections |
| `GET` | `/api/orders/:reference?email=` | Privacy-scoped guest tracking lookup |
| `GET` | `/api/admin/operations` | Protected owner queue |
| `PATCH` | `/api/admin/orders/:reference/delay` | Save a new date and queue a customer message |

Error responses have `{ "error": { "code", "message", "requestId" } }`. Request bodies are limited to 256 KB at this boundary. Image files must use private object storage later; the API accepts only a short preview URL, never an image data URL.

## Reliability

D1 batch writes keep the order, items, first history record, and outbox event together. The outbox is the seam for later email, WhatsApp, and payment processing. Consumers must be idempotent and mark events processed only after successful delivery.

Cloudflare's free tier is the intended initial deployment. The static client and Worker stay same-origin to avoid fragile CORS configuration. The repository can later move the UI to Vercel, but that would introduce a second deployment and cross-origin API configuration without helping the first release.

## Security posture

- Strict Zod schemas reject extra input fields.
- Customer details are returned only when reference and normalized email match.
- Owner APIs fail closed if an admin credential is absent.
- Logs contain request identifiers and internal errors, not request bodies or customer data.
- Security headers are applied to API responses.
- D1 constraints protect pricing modes, quantities, and unique replay keys.
- Production must add real owner identity/MFA before the sample owner workspace is connected to customer data.

## Mobile requirements

The storefront and owner workspace start at a 360 px viewport, use controls at least 44 px high, and progressively enhance into desktop columns. The customization studio must provide touch drag, pinch/explicit zoom, large resize/rotate controls, undo/redo, image crop, and non-drag numeric controls. Checkout uses semantic native fields and mobile keyboard hints. Every canvas operation needs an accessible control alternative.
