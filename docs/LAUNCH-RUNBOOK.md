# Protected private-beta launch runbook

Target: a protected Raksha Bandhan 2026 gift release. This runbook does not authorize a public store. Keep the entire beta hostname behind Cloudflare Access until the public-launch gates below are complete.

## 1. Provision accounts and resources

- Confirm recovery access for the GitHub and Cloudflare accounts.
- Create D1 database `krishil-resin-art` and R2 bucket `krishil-resin-art-products`.
- Create the Cloudflare Zero Trust organization and a self-hosted Access application covering the complete beta hostname.
- Allow exactly the giver and sister email addresses. Record the team domain and application audience.
- Create the GitHub `private-beta` environment with `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, and `CLOUDFLARE_D1_DATABASE_ID` secrets.
- Configure Worker `ACCESS_TEAM_DOMAIN`, `ACCESS_AUD`, and `OWNER_EMAILS` as production variables/secrets through the approved Cloudflare deployment configuration. Never commit them.
- Leave Turnstile and Resend secrets unset for the Access-protected beta unless they are intentionally configured and tested.

## 2. Verify locally and in CI

```bash
npm install
npx wrangler d1 migrations apply krishil-resin-art --local
npm run typecheck
npm test
npm run build
```

Confirm a fresh local D1 applies all migrations and an existing preview database upgrades without losing orders or quotes. CI on the accepted commit must pass the same three quality gates. Do not run formatters or migration rewrites against production data.

## 3. Deploy through the manual workflow

1. Run **Deploy private beta** from GitHub Actions only after CI passes.
2. Confirm the workflow builds with `VITE_PRIVATE_BETA=true`, generates a temporary config containing the real D1 ID, applies remote migrations, and deploys successfully.
3. Protect the resulting hostname with whole-site Access before sharing the URL.
4. Verify `/api/health` reports the database configured and `/api/catalog` returns only active products.
5. Confirm the storefront visibly says **Private beta**.

The workflow does not create Cloudflare resources, Access policies, Worker secrets, or owner email addresses. Those are required operator inputs.

## 4. Security and owner acceptance

- Sign in with each approved email and open `/owner`.
- Attempt access with an unapproved email and without an Access session; both must fail.
- Confirm admin requests rely on the Access session and that no token is stored in local/session storage.
- Verify order detail shows customer contact, items, total, note, payment method, and full history.
- Exercise allowed order transitions through received, confirmed, in production, delayed with revised date/note, ready for pickup, and completed.
- Confirm cancelled and completed records cannot be reopened and destructive transitions require confirmation in the UI.
- Exercise quote review, contacted, accepted with price/date, and declined paths.
- Edit a product, pause it, change stock state/lead time, and verify the public catalogue updates.
- Upload a valid image under 5 MB and reject oversized, unsupported, or content-type-mismatched files.
- Confirm owner email and notes are retained in admin history but owner identity is absent from customer tracking responses.

## 5. Customer journey acceptance

- At 360, 390, and 430 px plus desktop, test home → shop → product → bag → checkout without horizontal scrolling.
- Verify checkout offers only Vadodara pickup and cash on pickup.
- Place one fixed-price order; replay the request with the same idempotency key and confirm one reference/order.
- Submit one quote-only request and confirm no payment is requested.
- Use `/track` with the correct reference/email to view items and history; verify a wrong email returns no record.
- Mark an order delayed and confirm the revised date/note appears in tracking.
- Confirm inactive and out-of-stock products cannot be ordered even if a stale cart is manipulated.
- Confirm no `/studio` route, design canvas, personalization upload, or customization language remains.

When Turnstile is enabled, repeat order, quote, and tracking tests with valid, missing, expired, wrong-action, and wrong-hostname tokens. Keep tokens in write bodies or the tracking header, never in tracking URLs.

## 6. Data recovery and release acceptance

- Record the deployed commit and D1 recovery timestamp before beta test orders.
- Export/review current production references before any restore exercise.
- Rehearse D1 Time Travel into a safe recovery target or approved maintenance window, then reconcile expected order/quote counts and history.
- Verify Cloudflare deployment rollback using a non-data-changing release.
- Remove or clearly identify beta test records using an approved, recoverable procedure; do not manually delete production rows ad hoc.
- Give the sister the owner quick-start guide and confirm she can independently find an order, update it, review a quote, and pause a product.
- Tag the accepted commit only after all checks pass.

## 7. Go/no-go boundaries

Stop or keep the hostname private if Access, checkout integrity, D1 writes, tracking privacy, owner status history, image validation, or recovery rehearsal fails. Preserve D1 and reconcile every affected reference before retrying.

Do not remove whole-site Access for a public launch until all of the following are approved and tested:

- Final catalogue prices, photos, lead times, capacity, and care details
- Real public contact, pickup, privacy, cancellation, refund, and grievance information
- Turnstile production keys and hostname/action validation on all public forms
- Active transactional notifications or an owner-approved alternative that customers can rely on
- Final domain and path-scoped Access for `/owner*` and `/api/admin/*`
- Owner acceptance on real Android/iPhone devices and a successful recovery/rollback rehearsal

Shipping, customization, online payments, customer accounts, and multilingual content remain out of scope even after the storefront becomes public unless separately implemented and approved.
