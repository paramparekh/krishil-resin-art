# Launch runbook

Target: gift and public-ready release for Raksha Bandhan 2026. Confirm the exact calendar date and set an internal code freeze at least two weeks earlier.

## 1. Create accounts and ownership

Use the gift giver's accounts during development, then transfer or invite the sister as owner before handoff.

- GitHub repository with branch protection and recovery email.
- Cloudflare account with Workers/D1 enabled on the free tier.
- Razorpay merchant account owned by the business; do not put settlement access in a developer account.
- A real business inbox. Keep `.example` addresses only in preview builds.
- Domain registration after the final name is approved. Cloudflare's generated hostname is adequate for private previews.

Never commit tokens. Configure secrets using `wrangler secret put`. Keep preview and production D1 databases separate.

## 2. Local setup

```bash
npm install
npm run typecheck
npm test
npm run dev
```

Create the local database:

```bash
npx wrangler d1 migrations apply krishil-resin-art --local
```

Smoke-test `/api/health` and `/api/catalog`, then place one fixed-price pickup order and one quote request. Retrying the same request with the same idempotency key must return the same reference.

## 3. Production provisioning

1. Create the production D1 database.
2. Replace `local-development-placeholder` in `wrangler.jsonc` with its ID.
3. Apply migrations remotely: `npx wrangler d1 migrations apply krishil-resin-art --remote`.
4. Configure an owner authentication secret only as a temporary staging measure. Replace it with identity + MFA before exposing real customer data.
5. Build and deploy with `npm run deploy`.
6. Check Worker logs without logging payloads, emails, phones, or uploaded designs.

## 4. Product acceptance

- Owner confirms every active name, photo, dimension, suggested price, lead time and care note.
- Each active customizer produces a reloadable design snapshot.
- The owner physically makes at least one product from each launch template.
- The mobile studio passes on a representative Android phone and iPhone at 360–430 px widths.
- Touch selection, move, resize, crop, undo, reset and add-to-bag are tested without accidental page scrolling.
- Invalid combinations and low-resolution photos are blocked with useful messages.
- Quote-required products never display or charge an invented final price.

## 5. Commerce acceptance

- Refresh and browser restart preserve the bag; corrupt storage fails safely.
- Quantity, remove and subtotal work for ready and customized lines.
- Server totals are unchanged by browser price manipulation.
- Guest contact validation accepts a valid Indian mobile number and rejects invalid data.
- Fixed items produce one pickup order; duplicate submissions produce one reference.
- Quote items produce an owner-review request and take no payment.
- Mixed bags submit quote items first and leave fixed-price items for checkout.
- Online payment remains visibly unavailable until KYC, signature verification, webhook replay protection, refunds and reconciliation pass staging.

## 6. Owner handoff acceptance

- Owner signs in with MFA and can recover access.
- Owner can review, start, mark ready, report a delay and see the status history.
- A delay records the revised date and queues one customer-safe message.
- Customer phone/email are masked except where fulfilment requires them.
- Empty, loading, error and no-results states work on mobile.
- Sister owns or has administrator access to GitHub, Cloudflare, business inbox, domain and merchant account.

## 7. Go/no-go gate

Do not open the store if any of these remain: dummy contacts, unapproved prices, untested physical template, public sample admin, absent privacy/consumer disclosures, no restore test, or payment enabled without verified webhooks.

At code freeze:

1. Export D1 and restore it into a disposable database.
2. Run typecheck, unit tests, production build and browser smoke suite.
3. Test a small real device matrix on throttled mobile data.
4. Confirm the owner's weekly capacity and disable products beyond it.
5. Place a final end-to-end pickup test under a non-customer test identity.
6. Publish, observe errors and submissions closely for the first 48 hours.

## 8. Rollback

If checkout integrity, customer privacy, or owner access fails, disable ordering immediately and leave catalog browsing available. Roll back the Worker deployment, preserve the D1 database, and reconcile every reference created during the incident before re-opening.
