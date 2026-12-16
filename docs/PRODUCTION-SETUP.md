# Private-beta production setup

This setup intentionally fails closed until the required Cloudflare resources and secrets exist.

## Verification status — September 27, 2026

- The repository config identifies production D1 `krishil-resin-art`; the previous operator record says migrations `0001` through `0005` were applied on August 23, 2026.
- The repository config also declares R2 bucket `krishil-resin-art-products`, a whole-host Access requirement, optional Turnstile, and optional Resend delivery.
- These Cloudflare resources and settings were not re-verified during handoff because the local environment had no Cloudflare API token.
- GitHub Actions shows no recorded run of the manual private-beta deployment workflow.

The incoming team must verify every resource and secret below before treating the protected beta as deployed. Track completion in [Next steps](NEXT-STEPS.md).

## Required Cloudflare resources

1. Authenticate Wrangler with the Cloudflare account that owns the project.
2. Confirm or create a D1 database named `krishil-resin-art` and record its database ID.
3. Confirm or create an R2 Standard bucket named `krishil-resin-art-products`.
4. Confirm or create the Cloudflare Zero Trust organization.
5. Create a Cloudflare Access self-hosted application for the complete private-beta hostname.
6. Add only the approved owner email addresses to its Allow policy.
7. Record the Access team domain and application audience tag in the team’s private operations system.

Before public launch, replace whole-host Access with path protection for `/owner*` and `/api/admin/*`.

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

Create or verify a GitHub environment named `private-beta` with:

- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`
- `CLOUDFLARE_D1_DATABASE_ID`
- `OWNER_EMAILS` secret containing the comma-separated owner email addresses approved for this beta
- `ACCESS_TEAM_DOMAIN` and `ACCESS_AUD` environment variables from the whole-host Cloudflare Access application
- environment variable `VITE_TURNSTILE_SITE_KEY` when applicable

Require manual environment approval if the GitHub plan supports it. Run the **Deploy private beta** workflow only after quality gates pass.

## First deployment

1. Apply migrations to the production D1 database.
2. Deploy the Worker and assets through the manual GitHub workflow.
3. Protect the resulting hostname with Access before sharing it.
4. Verify an unauthorized email cannot open the application.
5. Place one cash-on-pickup order and one quote inquiry with labelled test identities.
6. Confirm both appear in the owner workspace and update their status.
7. Record a D1 recovery point before acceptance testing and reconcile test records afterward.

## Public-launch cutover

Do not remove whole-host Access until real catalogue content, contact details, legal pages, Turnstile, transactional email, and owner acceptance have passed. Keep owner paths protected after the storefront becomes public.
