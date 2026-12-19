# Security & Stability Walkthrough

# Security Summary

This walkthrough covers the security and reliability fixes applied across the Youthasia Consultancy Services platform (`Youthasia-gem`). Five critical data isolation and financial risks plus four high-priority authentication, document storage, and test-stability defects were repaired while preserving all existing application routes, Supabase Auth integration, Razorpay checkout flows, and Resend notifications.

- **Database Tenant Isolation & Stage Gating (`supabase/migrations/20261218000100_fix_rls_ambiguous_org_policies.sql`):** Fixed unqualified column comparisons inside PostgreSQL Row-Level Security policies where `m.organization_id = organization_id` and `m.organization_id = id` previously compared membership columns to themselves, and qualified `ycs_notifications.recipient_org_id`. Added explicit table references across organization-scoped tables, gated employer visibility of candidate applications and resumes strictly to `Shortlisted` / `Interview Scheduled` stages, and restricted employer document access to `compliance_contract` records matching their active organization membership.
- **Session Revocation & Single-Use MFA Challenges (`src/lib/auth/session-auth.ts`, `src/lib/database/ycs-repository.ts`):** Added a persistent `token_version` (`tv` claim) to user accounts and signed session tokens so password resets, MFA deactivation, and account suspension immediately invalidate prior Bearer tokens across all Workers. Added unique challenge identifiers (`jti`) backed by atomic database claim checks so MFA login challenges cannot be replayed, and enforced HTTP `429` rate-limit lockouts on failed MFA enrollment confirmations.
- **Payment Idempotency & Webhook Integrity (`src/app/api/payments/razorpay/order/route.ts`, `src/app/api/payments/razorpay/webhook/route.ts`, `src/lib/database/ycs-repository.ts`, `src/modules/platform/store.ts`):** Reused open `"created"` payment orders for duplicate checkout attempts instead of minting redundant Razorpay orders. Hardened webhook reconciliation to require valid raw-body HMAC signatures, `"INR"` currency, exact server-order `amountPaise` equality, non-empty `payment.id` on capture, non-settlement on `payment.failed`, HTTP `409` rejection for already-settled invoices backed by partial unique index `ux_ycs_payment_events_paid_invoice`, and HTTP `503` retry signals when Postgres writes fail.
- **Private Document Validation, Integrity & Erasure Cleanup (`src/lib/storage/private-documents.ts`, `src/app/api/documents/route.ts`, `src/app/api/documents/download/route.ts`, `src/modules/platform/store.ts`):** Added magic-byte file signature verification alongside MIME/extension checks, blocked unsafe `objectKey` traversal paths on download and signed URL creation, verified SHA-256 checksums before streaming downloaded bytes, deleted uploaded storage objects when database persistence fails or a user deletes a document, and corrected DPDP account erasure to purge stored document blobs by record ID.
- **CI/CD & E2E Reliability (`eslint.config.mjs`, `playwright.config.ts`, `tests/e2e/public-and-auth.spec.ts`, `tests/e2e/portal-workflows.spec.ts`):** Ignored `.open-next/**` in ESLint so linting never stalls after Cloudflare builds, and serialized Playwright CI workers with hydration-safe wait/retry helpers.

---

## PoC Verification

All core fixes were verified through automated Vitest API/unit regression suites, ESLint, strict TypeScript checking, Next.js production builds, and OpenNext Cloudflare Worker bundling in this workspace:

### 1. Cross-Tenant Document, Payment & Stage Isolation
- **`src/app/api/documents/documents.test.ts`:**
  - Magic-byte spoofing (`spoofed.pdf` containing HTML/script bytes) rejected (`ok: false`).
  - Traversal object keys (`../etc/passwd`, `candidate_cv/../../secret.pdf`, `/etc/passwd`, `candidate_cv\\secret.pdf`) rejected by `isSafeDocumentObjectKey` (`src/lib/storage/private-documents.ts:55`).
  - Candidate CV uploaded against a `"Submitted"` application returns HTTP `404` to the employer before shortlisting, HTTP `404` for an organization-tagged `statement_archive` file, HTTP `200` with verified bytes after advancing the application to `"Shortlisted"`, and HTTP `422` when stored blob bytes fail SHA-256 checksum verification (`src/app/api/documents/download/route.ts`).
- **`src/lib/database/rls-policies.test.ts`:**
  - Static SQL regression check confirms Migration `20261218000100_fix_rls_ambiguous_org_policies.sql` explicitly qualifies `membership.organization_id = %I.organization_id`, `ycs_organizations.id`, `ycs_notifications.recipient_org_id`, stage filters, and `compliance_contract` restrictions without ambiguous unqualified joins.

### 2. Razorpay Order Idempotency & Webhook Reconciliation
- **`src/app/api/payments/payments.test.ts`:**
  - Duplicate checkout `POST /api/payments/razorpay/order` requests for the same invoice return the existing order (`200`, `idempotentReuse: true`) instead of minting a second order (`src/app/api/payments/razorpay/order/route.ts:173-193`).
  - Signed webhooks with `"USD"` currency (`422`), tampered amount (`422`), empty `payment.id` (`422`), unknown `order_id` (`404`), or forged signature (`401`) fail closed.
  - `payment.failed` returns `200` without changing invoice status from `"Issued"`.
  - Settling an already-paid invoice rejects with HTTP `409`; database commit failure returns HTTP `503` (`retryable: true`) so Razorpay retries safely (`src/lib/database/ycs-repository.ts:2324`, `src/app/api/payments/razorpay/webhook/route.ts:91`).

### 3. Session Revocation, MFA Replay Protection & Enrollment Rate Limiting
- **`src/lib/auth/session-auth.test.ts`:**
  - Pre-reset Bearer token returns `200` before reset and `401` immediately after `POST /api/auth/reset-password` increments `tokenVersion` (`src/lib/auth/session-auth.ts:3466-3467`).
  - Five consecutive invalid `confirm_enroll` TOTP submissions lock enrollment with HTTP `429`.
  - Replaying a consumed `mfaChallengeToken` even with a newly generated subsequent TOTP code is rejected with HTTP `401` (`tryClaimMfaChallenge` at `src/lib/auth/session-auth.ts:215`).

### 4. Suite & Build Command Outcomes
- `bun run check` (`eslint . && tsc --noEmit && vitest run`): **Passed** (`21` test files / `100` tests passed; `1` skipped integration file requiring live PostgreSQL).
- `env -u NODE_ENV bun run build`: **Passed** (`62/62` routes built cleanly).
- `env -u NODE_ENV bun run cf:build`: **Passed** (`.open-next/worker.js` generated cleanly).
- **Host-Only Verification Pending on Termux (`~/ycs-platform`):** Live SQL migration execution + `private-function-runner.integration.test.ts` against `ycs-test` (port `55432`) and Playwright Chromium E2E (`bun run test:e2e`) could not execute inside this sandbox due to absence of PostgreSQL daemon and Chromium binary; exact commands are documented in `docs/TEST_REPORT.md` and `docs/DEPLOYMENT_READINESS.md`.
