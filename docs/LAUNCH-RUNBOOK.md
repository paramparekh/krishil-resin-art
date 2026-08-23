# Launch runbook

Target: public-ready gift release for Raksha Bandhan 2026. Set an internal code freeze at least two weeks before the confirmed launch date.

## 1. Accounts and ownership

Use the gift giver's accounts during development, then invite or transfer the sister as owner before handoff.

- GitHub repository with recovery access and branch protection
- Cloudflare account with Workers and D1 on the free tier
- Business-owned Razorpay merchant account before prepaid payments
- Real business inbox and approved public contact details
- Domain registration after the final name is approved

Never commit tokens. Use `wrangler secret put`, and keep preview and production databases separate.

## 2. Local and production setup

```bash
npm install
npx wrangler d1 migrations apply krishil-resin-art --local
npm run typecheck
npm test
npm run build
npm run dev
```

Smoke-test `/api/health` and `/api/catalog`, then place one fixed-price pickup order and one quote inquiry. Replaying either request with its original idempotency key must return the original reference.

For production, create D1, replace the placeholder ID in `wrangler.jsonc`, apply remote migrations, configure owner authentication, deploy and inspect logs without recording customer payloads.

## 3. Product acceptance

- Owner approves every product name, photo, dimension, price, lead time and care note.
- Every active product has a working detail route.
- The owner verifies one representative item from every launch family.
- The storefront passes at 360-430 px on representative Android and iPhone devices.
- Discovery, quantity, add-to-bag and checkout work without horizontal scrolling.
- Quote-required products never display or charge an invented final price.

## 4. Commerce acceptance

- Refresh and browser restart preserve the bag; corrupt storage fails safely.
- Quantity, removal and subtotal work for every catalog line.
- Browser price manipulation cannot change server totals.
- Guest contact validation accepts valid Indian details and rejects invalid input.
- Fixed items create one pickup order; duplicate submissions create one reference.
- Quote-only items create a basic owner inquiry and take no payment.
- Online payment remains unavailable until KYC, webhook signatures, replay protection, refunds and reconciliation pass staging.

## 5. Owner handoff

- Owner signs in with MFA and can recover access.
- Owner can review, start, mark ready and report a delay.
- A delay records the revised date and queues one customer-safe message.
- Customer contact details are masked except where fulfilment requires them.
- Empty, loading, error and no-results states work on mobile.
- Sister owns or administers GitHub, Cloudflare, inbox, domain and merchant accounts.

## 6. Go/no-go and rollback

Do not open the store with dummy contacts, unapproved prices, public sample admin data, absent privacy/consumer disclosures, no restore test or payment without verified webhooks.

At code freeze, restore a D1 export into a disposable database, run all checks, test a real-device matrix, confirm capacity and place one final pickup test. If checkout integrity, privacy or owner access fails after launch, disable ordering, preserve D1 and reconcile every affected reference before reopening.
