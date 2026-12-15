# Youthasia Consultancy Services (YCS) Platform

**Tagline:** Building Workforce, Shaping Tomorrow.

Youthasia Consultancy Services (YCS) is a full-stack recruitment, workforce staffing, payroll, training, compliance document vault, and INR billing platform built with Next.js App Router, React 19, TypeScript, Tailwind CSS v4, Supabase Auth & PostgreSQL, Resend, Razorpay, Google Maps Platform, and Cloudflare Workers (`@opennextjs/cloudflare` + Hyperdrive).

## Implemented Capabilities

- **Public Portal & Lead Capture (`/`, `/jobs`, `/jobs/[id]`, `/training`, `/for-employers`, `/blog`, `/contact`)**:
  - Public job board with filtering, candidate job applications (with identity-collision checks), employer hiring mandates, training cohort registration, enquiry capture, editorial articles, and interactive West Bengal hub coverage via Google Maps.
- **Role-Gated Workspace (`/portal`, `/login`)**:
  - **Candidate Portal**: Track job applications, withdraw applications, view scheduled interviews, check private notifications, and manage CVs in the Private Document Vault.
  - **Employer Portal**: Submit and review hiring mandates, approve staffing deployments, download signed GST invoices, and initiate INR billing via Razorpay Checkout.
  - **Staff Operations**: Manage open roles, triage candidate applications across pipeline stages, schedule interviews, track deployed attendance & leave requests, execute monthly payroll batches, curate training & partners, and respond to enquiries/tickets.
  - **Admin & Governance**: Issue GST invoices, create single-use internal staff invitations, manage verified user account states (active/pending review/suspended), inspect audit trails, and monitor email outbox delivery.
- **Authoritative Supabase Authentication (`/api/auth/*`, `/auth/callback`)**:
  - Consolidates signup, password login, OTP/email confirmation (`verifyOtp`, `resend`, and `/auth/callback` PKCE exchange), SSR session cookies (`@supabase/ssr` + `src/proxy.ts`), Bearer JWT verification, single-use staff invitations, and one-time administrator bootstrap (`YCS_ADMIN_BOOTSTRAP_TOKEN`) directly on Supabase Auth (`app_metadata.ycs_role` + `app_metadata.account_status`).
  - Sliding-window rate limiting on login, OTP verification, registration, invite redemption, and admin bootstrap attempts (`private.ycs_auth_rate_limits` when PostgreSQL is connected, in-memory fallback offline).
  - Unconfigured local/CI test fallback activates only when `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are absent so unit and E2E checks run offline without live cloud secrets.
- **PostgreSQL & Hyperdrive Persistence (`supabase/migrations/`)**:
  - Hydrates and synchronizes operational records, audit logs, outbox events, document metadata, and payment orders to `private.*` tables over Cloudflare Hyperdrive (`HYPERDRIVE_PRIVATE`) in Workers or TLS PostgreSQL (`YCS_DATABASE_URL`) in Node.js.
- **Private Document Vault, Email & Billing**:
  - Mime/extension/size-validated CV & contract uploads persisted to Supabase Storage private buckets (`ycs-candidate-cvs`, `ycs-compliance-contracts`, `ycs-generated-statements`) with short-lived signed URLs (`YCS_SESSION_SECRET` HMAC signing for `/api/documents/download` fallback).
  - Transactional email notifications via Resend (`RESEND_API_KEY`, `YCS_EMAIL_FROM`, optional `YCS_REPLY_TO`) across `en`/`bn`/`hi` templates (`account_verification`, `application_submitted`, `application_stage`, `interview_scheduled`, `enquiry_confirmation`, `enquiry_status_updated`, `invoice_issued`, `invoice_paid`, `leave_reviewed`) logged in `private.ycs_outbox_events`.
  - Razorpay INR order creation (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`), checkout verification, and HMAC webhook reconciliation (`RAZORPAY_WEBHOOK_SECRET`).

## Requirements Baseline

The original 29 YCS specification documents and master blueprint remain preserved in `docs/reference/` as the baseline source of truth.

## Tech Stack & Package Manager

- **Runtime & Package Manager**: Node.js `>=22.0.0`, **Bun** (`bun.lock`)
- **Framework**: Next.js 16 App Router, React 19, TypeScript 5.9, Tailwind CSS v4
- **Auth & Data**: `@supabase/ssr`, `@supabase/supabase-js`, `pg`, Cloudflare Hyperdrive
- **Testing**: Vitest, Testing Library, Playwright Chromium
- **Deployment Target**: Cloudflare Workers via `@opennextjs/cloudflare` and `wrangler`

## Environment Configuration

Copy `.env.example` to `.env.local` for local development and configure required Worker secrets before deploying:

```bash
cp .env.example .env.local
```

Key environment variables in `.env.example`:

- **Supabase Auth & Storage**: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- **Database**: `YCS_DATABASE_URL` (Node TLS PostgreSQL URL; Workers use the `HYPERDRIVE_PRIVATE` binding)
- **Signing & Sessions**: `YCS_SESSION_SECRET` (at least 16–32 random bytes; required across restarts/instances for signed private document download URLs and offline fallback tokens)
- **Administrator Bootstrap**: `YCS_ADMIN_BOOTSTRAP_TOKEN` (one-time secret to claim initial admin access), `YCS_ADMIN_EMAIL` (optional email allowlist for initial admin)
- **Email & Billing**: `RESEND_API_KEY`, `YCS_EMAIL_FROM`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
- **Maps & App URL**: `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`
- **Cloudflare CI/CLI**: `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`

## Local Development & Verification

```bash
# Install dependencies strictly from bun.lock
bun install --frozen-lockfile

# Run lint, TypeScript typecheck, and Vitest suite
bun run check

# Run Playwright Chromium E2E checks
bun run test:e2e

# Start local dev server on http://localhost:3000
bun run dev
```

## Cloudflare Workers Provisioning & Deployment

`wrangler.jsonc` ships with placeholder `"id": "REPLACE_WITH_HYPERDRIVE_ID"` for the `HYPERDRIVE_PRIVATE` binding until provisioned against your Cloudflare account.

Before deploying:

1. Apply all SQL migrations in `supabase/migrations/` to your Supabase PostgreSQL project.
2. Create the Cloudflare Hyperdrive config pointing to your Supabase PostgreSQL transaction/session pooler URL and replace `REPLACE_WITH_HYPERDRIVE_ID` in `wrangler.jsonc` with the returned ID:

   ```bash
   bunx wrangler hyperdrive create ycs-supabase-private --connection-string="postgres://..."
   ```

3. Upload production secrets to the Cloudflare Worker (`bunx wrangler secret put <KEY>` for Supabase, `YCS_SESSION_SECRET`, `YCS_ADMIN_BOOTSTRAP_TOKEN`, Resend, and Razorpay secrets).
4. Run preflight checks and build/deploy the OpenNext Cloudflare bundle:

   ```bash
   bun run cf:check
   bun run cf:build
   bunx wrangler deploy
   ```

## Repository Structure

```text
src/app/             Next.js App Router pages, layouts, /auth/callback, and /api/* handlers
src/components/      UI panels, AuthProvider, WorkspaceStoreProvider, and portal role views
src/modules/         Domain data models, defaults, validation, and store hydration
src/lib/             Supabase clients, auth enforcement, PostgreSQL/Hyperdrive repo, storage, billing, mailer
supabase/migrations/ Versioned PostgreSQL schema, RLS policies, and private buckets
scripts/             Cloudflare preflight checks
tests/               Playwright E2E release verification suite
docs/reference/      Original YCS baseline specifications (preserved verbatim)
```
