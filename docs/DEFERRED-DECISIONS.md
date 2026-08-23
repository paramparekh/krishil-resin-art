# Deferred decisions and launch assumptions

This register keeps incomplete preview decisions visible. A deferred item must not silently become a production assumption.

## Blocking before real customers

| Decision | Current safe behavior | Owner input needed |
|---|---|---|
| Real prices | Catalog values are suggested launch prices | Confirm selling prices, GST, discounts and change process |
| Legal identity and GSTIN | Brand name only | Trading name, registration and invoice requirements |
| Public contact details | Placeholder contact information | Business email, WhatsApp, pickup address and hours |
| Owner authentication | Dashboard uses sample data; APIs fail closed | Account owner, recovery, MFA and staff roles |
| Payment merchant | Cash on pickup only; prepaid disabled | Razorpay KYC, settlement, refunds and webhooks |
| Capacity and lead times | Suggested ranges | Weekly capacity, blackout dates and delay thresholds |
| Pickup process | Confirmed manually | Pickup windows, identity check and missed-pickup policy |
| Privacy/legal pages | Data is minimized; final notices absent | Reviewed privacy, cancellation, grievance and tax text |

## Explicitly deferred

| Topic | V1 boundary | Revisit trigger |
|---|---|---|
| Product customization | No canvas, uploads or customer-controlled product options | A separately approved future release |
| Shipping and courier | Vadodara pickup only | Owner chooses India-wide shipping |
| Damage claims | No automated workflow | Before courier delivery |
| Fragile packaging | Brand bag and card only | Before shipped orders |
| Varmala inspection | Inquiry only; no receipt checklist | Before accepting a physical varmala |
| Bulk-order deposit | Inquiry only | Before the first bulk job |
| Refund automation | Owner authority; no automated action | Before online payment |
| Best sellers and margins | No invented ranking | Owner supplies sales and cost data |
| Testimonials and photos | No invented testimonials/customer photos | Written consent and source assets |
| Languages | English only | Owner approves Gujarati/Hindi copy |
| Domain | Generated preview hostname | Before public launch |

## Customization boundary

Version 1 contains no design canvas, customer photo upload, freeform text, color/material selection, decorations or personalization controls. Products are sold exactly as represented in the catalog. Reconsidering this requires a separate manufacturing-rule, privacy, storage, pricing and mobile-accessibility review.

## Data still needed from the owner

- Original logo/vector files, brand preferences and business story
- High-resolution product photos and permission to reuse Instagram assets
- Approved WhatsApp, email, business hours and pickup area
- Dimensions, care instructions, constraints and lead time for every SKU
- Stocked versus made-to-order status and COD eligibility
- Notification wording and delay-response ownership
