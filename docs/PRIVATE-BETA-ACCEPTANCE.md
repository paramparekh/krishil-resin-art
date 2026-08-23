# Private-beta acceptance checklist

Target handoff: August 28, 2026.

## Identity and access

- [ ] The production hostname is protected by Cloudflare Access before it is shared.
- [ ] The giver and owner can sign in independently.
- [ ] An unapproved email cannot open the beta.
- [ ] `/api/admin/*` rejects missing, expired, incorrectly issued and wrong-audience Access assertions.
- [ ] No owner token appears in source, browser storage, URLs or logs.

## Customer journeys

- [ ] Home, shop, product, bag and checkout work at 360, 390, 430 and desktop widths.
- [ ] A fixed-price cash-on-pickup order produces one reference and survives a retry with the same idempotency key.
- [ ] A quote-only item produces one inquiry and takes no payment.
- [ ] Price manipulation in the browser cannot change the server total.
- [ ] Order and quote tracking require the matching reference and email.
- [ ] Customization routes, uploads and design terminology are absent.

## Owner journeys

- [ ] A new order appears without re-deploying or editing code.
- [ ] Order detail contains customer contact, items, quantities, total, note and history.
- [ ] Valid order transitions persist after refresh; invalid transitions are rejected.
- [ ] Delays require a new date and useful note.
- [ ] Cancellation requires explicit confirmation.
- [ ] Quote contact, price, expected date, acceptance and decline persist.
- [ ] Catalogue edits change the public storefront without a deployment.
- [ ] Product pause immediately prevents new checkout.
- [ ] Image upload rejects unsupported or oversized files.

## Operations and recovery

- [ ] Typecheck, tests, production build and browser smoke checks pass in CI.
- [ ] Fresh and upgrade-path D1 migrations both pass.
- [ ] A production D1 recovery bookmark is recorded before acceptance testing.
- [ ] Worker rollback and D1 Time Travel steps are understood by the account owner.
- [ ] Test orders are labelled and reconciled before gift handoff.
- [ ] The owner has the quick-start guide and Cloudflare recovery access.

## Public-launch blockers that may remain after the gift

- [ ] Real product photos, prices, lead times and capacity are owner-approved.
- [ ] Public email, WhatsApp, pickup details and business hours are approved.
- [ ] Privacy, cancellation, refund and consumer-grievance copy is reviewed.
- [ ] Turnstile is enabled and validated server-side on public forms.
- [ ] Transactional email domain and outbox delivery are verified.
- [ ] A final domain is connected while owner paths remain Access-protected.
