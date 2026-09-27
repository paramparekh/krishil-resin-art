# Next steps and release gates

This is the single source of truth for unfinished work after the September 27, 2026 engineering handoff. Update the checkboxes and notes as work is completed. Do not infer production readiness from code completion alone.

## Current handoff facts

- The protected-private-beta feature set is implemented in the repository.
- Local typechecking and 32 tests passed immediately before handoff; the final commit must also pass the production build and CI.
- The latest recorded `main` CI run before handoff passed on August 24, 2026.
- GitHub Actions shows no recorded run of the manual **Deploy private beta** workflow.
- `wrangler.jsonc` identifies a production D1 database, and the previous setup record says migrations `0001` through `0005` were applied on August 23, 2026.
- Current Cloudflare D1, R2, Access, Worker, Turnstile, and Resend state could not be re-verified during handoff because this machine has no Cloudflare API token. Treat each as requiring verification.
- The storefront must remain private until the private-beta gates below are signed off. Public ordering has additional blockers.

## P0: Team onboarding and ownership

- [ ] Confirm the team has owner/admin access to the GitHub repository and Cloudflare account.
- [ ] Assign named owners for application code, Cloudflare infrastructure, catalogue/content, customer operations, and legal approval.
- [ ] Confirm repository branch protection, required CI checks, review rules, and emergency access.
- [ ] Inventory all production credentials and rotate any that were shared outside the team’s approved secret manager.
- [ ] Confirm `.dev.vars`, Cloudflare secrets, and GitHub environment secrets contain no stale personal credentials.
- [ ] Record the production hostname, Cloudflare account, D1 database, R2 bucket, Access application, email domain, and recovery contacts in the team’s private operations system.

## P0: Verify production infrastructure

- [ ] Authenticate Wrangler with the owning Cloudflare account and confirm the configured D1 database exists.
- [ ] Verify migrations `0001` through `0005` are applied to production and that existing orders/quotes remain intact.
- [ ] Verify R2 bucket `krishil-resin-art-products` exists and the Worker binding can read/write test images.
- [ ] Verify the Worker exists, identify its last deployed commit/version, and compare it with `main`.
- [ ] Verify the whole private-beta hostname is protected by Cloudflare Access.
- [ ] Configure and test `ACCESS_TEAM_DOMAIN`, `ACCESS_AUD`, and the exact `OWNER_EMAILS` allowlist.
- [ ] Confirm both approved owners can sign in and an unapproved email is denied.
- [ ] Create or verify the GitHub `private-beta` environment and its Cloudflare credentials/D1 ID.
- [ ] Record a D1 recovery point and complete a restore rehearsal before acceptance testing.

## P0: Private-beta acceptance

### Customer journeys

- [ ] Test home, shop, product, bag, and checkout at 360, 390, 430 px and desktop widths.
- [ ] Confirm checkout offers only Vadodara pickup and cash on pickup.
- [ ] Confirm one fixed-price order produces one reference and an idempotent retry does not duplicate it.
- [ ] Confirm a quote-only item creates one inquiry and never requests payment.
- [ ] Confirm browser price manipulation cannot change the server-calculated total.
- [ ] Confirm order and quote tracking require the matching reference and email.
- [ ] Confirm inactive/out-of-stock products cannot be ordered from a stale or manipulated cart.
- [ ] Confirm customization routes, customer uploads, design tools, and unsupported promises are absent.

### Owner journeys

- [ ] Confirm new orders and quotes appear without a deployment or source edit.
- [ ] Verify order detail, history, valid transitions, delay notes/dates, cancellation confirmation, and terminal-state protection.
- [ ] Verify quote contact, price, expected date, acceptance, and decline persist after refresh.
- [ ] Verify catalogue edits update the public storefront and product pausing immediately prevents checkout.
- [ ] Verify valid image uploads and rejection of oversized, unsupported, or signature-mismatched files.
- [ ] Confirm owner identity remains in admin history but is absent from public tracking responses.

### Operations

- [ ] Run typecheck, tests, production build, and browser smoke tests in CI on the release commit.
- [ ] Run the manual private-beta deployment workflow and record its successful run URL and deployed commit.
- [ ] Verify `/api/health`, `/api/catalog`, order creation, quote creation, tracking, and owner APIs on the protected hostname.
- [ ] Label and reconcile all beta test orders/quotes before handoff to daily operations.
- [ ] Confirm the owner can independently follow `OWNER-QUICK-START.md`.
- [ ] Test Worker rollback and document the exact D1 Time Travel recovery procedure.

## P1: Business and content decisions required before public ordering

- [ ] Approve every active product name, description, price/quote rule, stock state, lead time, dimension, material, care note, and image.
- [ ] Replace placeholder photography with rights-cleared final images under the upload limit.
- [ ] Approve weekly capacity, blackout periods, seasonal limits, and delay thresholds.
- [ ] Supply the legal trading identity, tax/GST and invoice requirements, and reviewed tax treatment.
- [ ] Approve public email, phone/WhatsApp, business hours, responsible contact, and Instagram usage.
- [ ] Approve pickup address/area, windows, identity check, storage period, missed-pickup handling, and accessibility instructions.
- [ ] Replace placeholder privacy, terms, cancellation, refund, grievance, and consent copy with reviewed text.
- [ ] Configure production Turnstile keys and validate expected actions and allowed hostnames for orders, quotes, and tracking.
- [ ] Configure a verified Resend sender/domain, approve templates and consent wording, and test outbox delivery/retries.
- [ ] Connect the final domain and protect `/owner*` and `/api/admin/*` with path-scoped Access before removing whole-host protection.
- [ ] Complete real-device acceptance on Android and iPhone and repeat recovery/rollback testing.

## P2: Explicitly deferred product work

These items are not defects in the private-beta scope. Start them only after separate product, privacy, pricing, and operational approval.

- Product customization, design canvas, freeform text, customer photo upload, and personalization options
- Shipping/courier rates, packaging, serviceability, damage claims, and returns
- Online/prepaid payments, merchant onboarding, webhooks, reconciliation, and automated refunds
- Customer accounts and account-related identity/privacy workflows
- Varmala intake/inspection and bulk-order deposit workflows
- Gujarati/Hindi content and translation review
- Testimonials, customer photos, analytics, and marketing integrations

## Definition of done

The protected beta is ready to share only when every P0 checkbox is complete and recorded. Public ordering is ready only when all P0 and P1 items are complete, the owner approves the catalogue and policies, and the release runbook has been executed successfully.
