# YCS Platform Security Remediation Report

**Target Repository:** `Youthasia-gem` (`ycs-platform`)
**Remediation Date:** 2026-12-18
**Target Branch:** `fix/ycs-security-and-stability` -> `main`

---

## 1. PostgreSQL Row-Level Security & Tenant Isolation

- **Finding:** Unqualified correlated column references (`m.organization_id = organization_id`, `m.organization_id = id`, and unqualified `recipient_org_id`) in `supabase/migrations/20261215000100_enforce_organization_id_isolation.sql` allowed any active employer with an active membership to read cross-organization records and prevented `ycs_organizations` self-read. Additionally, `ycs_applications` and `ycs_documents` lacked stage and category restrictions.
- **Remediation:**
  - Created additive migration `supabase/migrations/20261218000100_fix_rls_ambiguous_org_policies.sql` recreating:
    - `ycs_organizations_member_select` (`membership.organization_id = ycs_organizations.id`)
    - `ycs_employer_org_member_select` across all organization-scoped operational tables (`membership.organization_id = %I.organization_id`), with `ycs_applications` explicitly gated to `ycs_applications.stage IN ('Shortlisted', 'Interview Scheduled')`
    - `ycs_documents_employer_org_select` restricted to `ycs_documents.category = 'compliance_contract'` and explicitly qualified `ycs_documents.organization_id`, plus controlled candidate CV visibility only when connected via active shortlisted/interview-scheduled applications
    - `ycs_notifications_member_select` with explicit `ycs_notifications.recipient_org_id`
  - Aligned fallback store filtering and search (`src/modules/platform/store.ts` `isDocumentVisibleToScope` and `searchPortalRecords`) with `src/lib/database/scoped-queries.ts`.

---

## 2. Authentication, MFA & Session Revocation

- **Findings:**
  - Bearer sessions (`SessionPayload`) lacked server-checked token revocation versions, allowing pre-reset/pre-MFA-disable/pre-suspension tokens to stay active until expiry.
  - `mfaChallengeToken` could be replayed before expiry across separate verification requests.
  - Failed `confirm_enroll` attempts did not return HTTP `429` upon rate-limit lockout.
- **Remediation:**
  - Added `token_version` (`INTEGER NOT NULL DEFAULT 1`) to `private.ycs_auth_accounts` in Migration 0012 (`20261218000100`) and wired `tokenVersion` (`tv` JWT claim) into `src/lib/database/ycs-repository.ts` and `src/lib/auth/session-auth.ts`.
  - `resolveRequestSession` (`src/lib/auth/session-auth.ts:3466-3467`) rejects any session whose `tv` disagrees with the live `tokenVersion` (returns `null` -> HTTP `401`).
  - `tokenVersion` increments automatically on password reset (`dbCompletePasswordReset`), MFA disable (`dbSetMfaConfiguration`), and account suspension (`dbUpdateAuthAccountStatus`), plus best-effort `admin.auth.admin.signOut(userId, "global")` when Supabase service role is active.
  - Added unique `jti` on `mfa_challenge` tokens and atomic single-use `tryClaimMfaChallenge` (`src/lib/auth/session-auth.ts:215`, `2945`, `3023`) backed by both process-local cache and PostgreSQL rate-limit bucket `mfa_jti:<jti>`.
  - Returned HTTP `429` with `retryAfterSeconds` on MFA `confirm_enroll` lockout.

---

## 3. Razorpay Financial & Webhook Integrity

- **Findings:**
  - Webhook reconciliation skipped strict `currency === "INR"` enforcement, accepted omitted `amount`, permitted empty `razorpayPaymentId` values on capture, did not reject already-settled invoices (`409`), and lacked a database partial unique constraint against concurrent double-settlement.
  - Checkout creation (`POST /api/payments/razorpay/order`) created duplicate Razorpay orders on repeated clicks for the same open invoice.
- **Remediation:**
  - Added partial unique index `ux_ycs_payment_events_paid_invoice` on `private.ycs_payment_events (invoice_id) WHERE status IN ('Captured', 'Settled')` in Migration 0012.
  - Enforced server-authoritative GST total (`Math.round(invoice.totalInr * 100)`) and idempotent reuse of existing open `"created"` orders (`dbFindOpenPaymentOrderForInvoice` / `findOpenPaymentOrderForInvoice` in `src/app/api/payments/razorpay/order/route.ts:173-193`).
  - Hardened `reconcileRazorpayWebhookInPostgres` (`src/lib/database/ycs-repository.ts:2324`) and `reconcileRazorpayWebhook` (`src/modules/platform/store.ts:3804`) to require raw-body HMAC verification, `currency === "INR"`, finite positive integer `amountPaise === order.amountPaise`, non-empty `razorpayPaymentId`, safe `payment.failed` handling without settling invoices, HTTP `409` on already-paid invoices or PostgreSQL `23505` unique conflicts, and HTTP `503` on transient DB commit failures so Razorpay retries safely.

---

## 4. Private Document Storage & DPDP Erasure

- **Findings:**
  - Uploaded files validated extension and declared MIME only, without magic-byte header verification.
  - `objectKey` traversal validation was absent on download and signed URL minting; downloads did not compare stored bytes against expected `sha256Checksum`.
  - Uploaded bytes were orphaned on database rollback or `DELETE /api/documents`.
  - `eraseUserPersonalDataFromStore` deleted `__ycsDocumentBlobs[doc.objectKey]` instead of `[doc.id]`.
- **Remediation:**
  - Added `isSafeDocumentObjectKey`, `hasValidDocumentMagicBytes` (PDF/PNG/JPEG/DOCX/DOC), and `deletePrivateDocumentBytes` in `src/lib/storage/private-documents.ts` (`lines 55, 67, 288`).
  - Wired `deletePrivateDocumentBytes` into `POST` DB-error rollback and `DELETE /api/documents` (`src/app/api/documents/route.ts:274, 333`).
  - Enforced `isSafeDocumentObjectKey` and SHA-256 checksum comparison (`422` on tamper mismatch) in `src/app/api/documents/download/route.ts`.
  - Fixed `eraseUserPersonalDataFromStore` in `src/modules/platform/store.ts` to purge both `[doc.id]` and `[doc.objectKey]`.

---

## 5. CI/CD, Linting & E2E Stabilization

- Added `".open-next/**"` to `globalIgnores` in `eslint.config.mjs` so `bun run check` never scans OpenNext build output.
- Configured sequential CI execution (`fullyParallel: !process.env.CI`, `workers: process.env.CI ? 1 : undefined`) in `playwright.config.ts` and hydration-safe assertions in `tests/e2e/public-and-auth.spec.ts` and `tests/e2e/portal-workflows.spec.ts`.
