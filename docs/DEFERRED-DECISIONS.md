# Deferred decisions and required inputs

This register separates implemented private-beta behavior from the decisions still required for real public customers. A placeholder must not silently become a business promise.

## Required before the protected beta can be shared

| Input or action | Current implementation | Required completion |
|---|---|---|
| Owner identities | Worker supports an exact email allowlist | Supply the giver and sister email addresses; configure the same people in the Access policy and `OWNER_EMAILS` |
| Production resources | D1/R2 bindings and manual workflow exist | Create D1 and R2, add the real D1 ID to GitHub secrets, and configure Cloudflare credentials |
| Access application | Worker validates Access JWTs | Protect the full beta hostname, set team domain/audience, test both allowed users, and verify a third email is denied |
| Catalogue approval | D1 catalogue and owner editor are implemented | Owner approves every active name, price, stock state, lead time, description, care note, and image |
| Beta disclaimer | `VITE_PRIVATE_BETA` marker is implemented | Ensure the deployment workflow builds with the variable set and never shares an unmarked beta |
| Recovery | Forward-only migrations and D1 history are available | Capture a recovery point and complete a restore rehearsal before gift-day acceptance |

## Blocking before public ordering

| Decision | Current safe behavior | Owner/business input needed |
|---|---|---|
| Legal identity and tax | Brand display only; no invoice/tax claims | Legal trading name, registration status, GSTIN/invoice requirements, and reviewed tax treatment |
| Public contact | Contact page is explicitly an unapproved placeholder | Business email, WhatsApp/phone, hours, responsible person, and approved Instagram usage |
| Pickup operation | Vadodara pickup; exact details confirmed manually | Address/area, available windows, identity check, storage window, missed pickup, and accessibility instructions |
| Privacy and consumer terms | Routes exist but state that copy is not approved | Lawyer/owner-reviewed privacy, cancellation, refund, grievance, terms, and consent wording |
| Capacity | Catalogue can pause or mark products out of stock | Weekly capacity, seasonal limits, blackout dates, and acceptable delay thresholds |
| Turnstile | Client and Worker integration are implemented but optional when no secret is set | Production site/secret keys, allowed hostnames, and successful action/hostname tests before removing whole-site Access |
| Notifications | Outbox records events; dashboard is the only active beta notification surface | Approved email sender/domain, templates, Resend credentials, delivery/retry policy, and customer consent |
| Domain | `workers.dev` private-beta hostname | Approved domain, ownership, DNS, Access-path cutover, contact consistency, and public smoke test |

## Explicitly deferred capabilities

| Topic | Current boundary | Revisit trigger |
|---|---|---|
| Product customization | No canvas, customer photo upload, freeform text, material/color tools, or personalization fields | Separately approved manufacturing, privacy, pricing, storage, and mobile design project |
| Shipping/courier | Vadodara pickup only | Owner approves packaging, courier, rates, serviceable locations, claims, and return handling |
| Online/prepaid payment | Cash on pickup only | Business merchant account, KYC, signed webhooks, reconciliation, refunds, and failure recovery pass staging |
| Customer accounts | Reference-and-email guest tracking only | A demonstrated service need and approved identity/privacy model |
| Refund automation | Owner decision outside the app; policy placeholder only | Approved refund policy and payment integration |
| Varmala intake | Quote request only; no inspection/receipt checklist | Before accepting a physical garland |
| Bulk-order deposit | Quote request only | Before the first bulk job is accepted |
| Damage claims | No workflow | Before shipping begins |
| Fragile shipping packaging | Brand bag/card is the only recorded initial packaging choice | Before shipping begins |
| Gujarati/Hindi | English only | Owner supplies and approves translations |
| Testimonials/customer photos | None invented | Written consent and source assets are received |
| Analytics/marketing | No production commitment | Privacy review and owner-approved goals |

## Content still needed from the owner

- Original logo/vector files, brand colors/fonts, approved business story, and image rights
- Final product photography in JPEG, PNG, or WebP under 5 MB per upload
- Product dimensions, materials, care instructions, stock/made-to-order classification, and realistic lead time
- Approved prices, quote rules, capacity, pickup process, and customer-message wording
- Public contact details, business hours, grievance contact, and reviewed legal text
- Final ownership/transfer plan for GitHub, Cloudflare, domain, inbox, and future merchant accounts

The owner workspace is implemented and live-data-backed; owner authentication is no longer a sample-dashboard decision. The remaining authentication work is production resource configuration and acceptance testing with the two real email addresses.
