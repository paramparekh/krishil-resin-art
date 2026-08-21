# Deferred decisions and launch assumptions

This register makes the intentionally incomplete parts of the gift preview visible. A deferred item must not silently become a production assumption.

## Blocking before real customers

| Decision | Current safe behavior | Owner input needed |
|---|---|---|
| Real prices and option surcharges | Catalog values are clearly suggested launch prices | Confirm selling price, GST inclusion, discounts, customization increments and change process |
| Legal identity and GSTIN | Brand name only; no registration claim | Trading/legal name, GST registration and invoice requirements |
| Public contact details | `.example` placeholder email and no street address/phone | Business email, phone/WhatsApp, pickup address and opening hours |
| Owner authentication | Dashboard is labelled sample data; customer APIs stay protected/unconfigured | Account owner, recovery method, MFA and staff roles |
| Payment merchant | Cash on pickup only; online option disabled | Razorpay ownership, KYC, settlement account, refund process and webhook credentials |
| Capacity and lead times | Suggested ranges only | Weekly capacity by product, blackout dates, rush-order rules and delay thresholds |
| Pickup process | Exact address/date confirmed manually | Pickup windows, identity check, handover evidence and missed-pickup policy |
| Privacy/legal pages | Engineering minimizes data, but final notices are absent | Lawyer/CA-reviewed privacy, custom-order cancellation, consumer grievance and tax text |

## Explicitly deferred by the gift owner

| Topic | V1 boundary | Revisit trigger |
|---|---|---|
| Shipping prices and courier | Vadodara pickup only; no address or shipping charge | Owner chooses India-wide shipping |
| Damage claims | No automated claim workflow | Before courier delivery starts |
| Fragile packaging specification | Displayed as brand bag and card; no protective standard claimed | Before shipped orders or operational handoff |
| Varmala inspection | Quote/enquiry only; no receipt or condition checklist | Before accepting a physical varmala |
| Bulk-order deposit | Quote request only; no deposit collection | Before accepting the first bulk job |
| Corrected-proof approval | Owner may contact customer manually; no approval state | Before owner edits a paid design |
| Production job sheet | Customization snapshot is retained; format undecided | During first physical template trial |
| Refund details | Owner has authority; no automated policy/action | Before taking online payment |
| Best sellers and margins | No ranking based on invented performance | After owner supplies sales/cost data |
| Seasonal demand | Generic merchandising only | Owner interview or six months of order data |
| Testimonials/photo consent | No invented testimonials and no customer photos | Written consent and source assets received |
| Languages | English-only | Owner approves Gujarati/Hindi copy and sacred text |
| Domain | Cloudflare preview hostname initially | Before public launch; register and transfer to sister |
| India-wide delivery | UI marks it as later | Courier, packaging and pricing policies confirmed |

## Customizer assumptions requiring physical validation

- Launch with only two polished product types. A template is not publishable until the owner produces one physical sample from its saved design snapshot.
- Customer movement is limited to explicit text, photo and decorative elements. Product silhouette, safe margins, hanging hardware, clock mechanism, sacred-text composition, and functional zones stay locked.
- One photo per photo-enabled launch template; JPEG/PNG only; suggested minimum 1800 × 1800 pixels and maximum 10 MB before client compression. Private upload storage is not connected yet.
- Mantras, spellings, symbols and artwork must come from an owner-approved library. No freeform sacred text should ship.
- Fonts should be owner-approved and licensed for web/commercial use. Initial text should be English; a maximum around 35 characters for names/dedications is a starting point, not a manufacturing truth.
- Suggested surcharges and lead-time modifiers are merchandising placeholders until the owner confirms material and labour costs.

## Data still needed from the owner

- Original logo/vector files, brand palette preference, typography preference and business story.
- Original high-resolution product photos and permission to reuse Instagram assets.
- Approved WhatsApp number, email, business hours and pickup area.
- Dimensions, packed weight, care instructions, material constraints and lead time for every active SKU.
- Which pieces are stocked versus made to order, and what can be sold on COD.
- Approved mantra library and exact spelling review owner.
- Customer-notification wording and who responds when an order is delayed.
