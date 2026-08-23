# Private-beta production setup

This setup intentionally fails closed until the required Cloudflare resources and secrets exist.

## Provisioning status — August 23, 2026

- Production D1 `krishil-resin-art` is created and migrations `0001` through `0005` are applied.
- R2 activation and the `krishil-resin-art-products` bucket are still required.
- The whole-host Access application is still required; its allowlist needs the giver and sister email addresses.
- Turnstile and Resend remain optional for the protected beta and required before public ordering/notifications.

## Required Cloudflare resources

1. Authenticate Wrangler with the Cloudflare account that will own the gift.
2. Create a D1 database named `krishil-resin-art` and record its database ID.
3. Create an R2 Standard bucket named `krishil-resin-art-products`.
4. Create a Zero Trust organization.
5. Create a Cloudflare Access self-hosted application for the complete private-beta `workers.dev` hostname.
6. Add only the giver and owner email addresses to its Allow policy.
7. Record the Access team domain and application audience tag.

Before the later public launch, replace the whole-host Access application with path protection for `/owner*` and `/api/admin/*`.

## Worker configuration

Non-secret variables:

- `ENVIRONMENT=production`
- `PRIVATE_BETA=true`
- `ACCESS_TEAM_DOMAIN=https://<team>.cloudflareaccess.com`
- `ACCESS_AUD=<access-application-audience>`
- `OWNER_EMAILS=<comma-separated-exact-emails>`
- `TURNSTILE_HOSTNAMES=<comma-separated-public-hostnames>` when public forms are enabled

Secrets:

- `TURNSTILE_SECRET_KEY` before public ordering
- `RESEND_API_KEY` and a verified `RESEND_FROM_EMAIL` before automated email

`DEV_ADMIN_TOKEN` is local-development-only and must never be configured in production.

Build-time variables:

- `VITE_PRIVATE_BETA=true`
- `VITE_TURNSTILE_SITE_KEY=<public-site-key>` when Turnstile is enabled

## GitHub private-beta environment

Create a GitHub environment named `private-beta` and configure:

- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`
- `CLOUDFLARE_D1_DATABASE_ID`
- environment variable `VITE_TURNSTILE_SITE_KEY` when applicable

Require manual environment approval if the GitHub plan supports it. Run the **Deploy private beta** workflow only after quality gates pass.

## First deployment

1. Apply migrations to the production D1 database.
2. Deploy the Worker and assets.
3. Protect the resulting hostname with Access before sharing it.
4. Verify an unauthorized email cannot open the application.
5. Place one cash-on-pickup order and one quote inquiry with test identities.
6. Confirm both appear in the owner workspace and update their status.
7. Export or bookmark the recovery point before deleting test records.

## Public-launch cutover

Do not remove whole-site Access until real catalogue content, contact details, legal pages, Turnstile, transactional email and owner acceptance have passed. Keep owner paths protected after the storefront becomes public.
