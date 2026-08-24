# Krishil Resin Art owner quick start

## Sign in

1. Open the private-beta URL and choose the approved email address.
2. Complete the Cloudflare Access sign-in or one-time email code.
3. Open **Owner** from the footer, or go directly to `/owner`.

Access is limited to the configured owner email list. Never share a login code or browser session. If access is lost, the Cloudflare account administrator must update the Access allow policy.

For local development only, start the app with `npm run dev` and open `http://127.0.0.1:5173/owner`. The loopback workspace uses a local development identity; it does not bypass authentication on any deployed hostname.

## Manage orders

- **Received** means a customer submitted a cash-on-pickup order.
- Confirm the product, quantity, customer contact and requested note before starting work.
- Move valid work through **Confirmed**, **In production**, **Ready for pickup**, and **Completed**.
- Use **Delayed** only with a revised date and a customer-safe explanation.
- Use **Cancelled** only after confirming the decision; cancellation is treated as destructive.
- Every saved change is written to the order history with the signed-in owner identity.

## Manage quote inquiries

- Review the requested product, quantity and customer note.
- Mark the inquiry **Contacted** after speaking with the customer.
- Record the agreed price and expected date before marking it **Accepted**.
- Mark it **Declined** when Krishil cannot take the work.

The beta does not collect payment for quotes and does not automatically convert an accepted quote into a paid order.

## Manage the catalogue

- Keep prices in rupees and confirm whether an item is fixed-price or quote-only.
- Pause an item instead of deleting it when capacity is unavailable.
- Keep lead times realistic and update them before seasonal peaks.
- Upload only Krishil-owned JPEG, PNG or WebP product photos. The app compresses large photos before upload.
- Review the public product page after every catalogue change.

## Daily operating routine

1. Open the **Needs attention** view.
2. Respond to received orders and quote inquiries.
3. Update production and pickup states.
4. Pause products that exceed current capacity.
5. Escalate unexpected errors with the order reference; do not send customer details in screenshots or public messages.

## Recovery

- If owner access fails, verify the email is still allowed in Cloudflare Access.
- If ordering fails, leave catalogue browsing available and stop sharing the checkout URL.
- Use Cloudflare deployment rollback for a bad application release.
- Use D1 Time Travel to restore data only after identifying the exact recovery point and exporting current records.
- Never edit production tables manually without a verified backup and a written reconciliation list.
