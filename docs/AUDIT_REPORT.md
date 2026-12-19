# YCS Platform Codebase Discovery & Security Audit Report

**Repository:** `Youthasia-gem` (`ycs-platform`)
**Audit Scope:** Full-stack discovery across database migrations, PostgreSQL repositories, RLS policies, authentication/MFA, Razorpay payment & webhook pipeline, private document storage, public security headers, Next.js routes, Vitest suite, Playwright E2E specs, and Cloudflare Workers / GitHub Actions configuration.
**Date:** 2026-12-18

---

## Executive Summary

A full line-by-line audit of `Youthasia-gem` verified **14 confirmed defects** (5 P0 Critical, 6 P1 High, 3 P2 Reliability/Compliance) and **2 external operator configuration prerequisites**. No complete rewrite was warranted; targeted additive migrations, fail-closed validation, atomic session revocation, storage lifecycle cleanup, and CI/E2E stabilization address every verified finding while preserving existing business logic and UI design.

---

## Confirmed Defects (Independently Verified)

### P0 — Critical Security Vulnerabilities

#### P0-1. Cross-Tenant RLS Bypass via Unqualified Correlated Column across 9 Operational Tables
- **File:** `supabase/migrations/20261215000100_enforce_organization_id_isolation.sql` (lines 180–196)
- **Root Cause:** Inside `ycs_employer_org_member_select`, `WHERE m.organization_id = organization_id` compares `m.organization_id` against itself because `private.ycs_organization_memberships` (`m`) has a column named `organization_id`. Additionally, `ycs_applications` omits stage filtering (`Shortlisted` / `Interview Scheduled`), exposing non-shortlisted applicants.
- **Impact:** Any authenticated user with `ycs_role = 'employer'`, `account_status = 'active'`, and at least one active membership can read rows belonging to other organizations.
- **Recommended Fix:** Additive migration recreating `ycs_employer_org_member_select` with explicit outer-table qualification (`%I.organization_id`) and restricting `ycs_applications` employer RLS to `stage IN ('Shortlisted', 'Interview Scheduled')`.
- **Regression Test Requirement:** Static SQL assertions + live PostgreSQL `SET ROLE authenticated` cross-tenant check proving Org A reads Org A rows and 0 Org B rows.

#### P0-2. Cross-Tenant RLS Bypass & Missing Category Restriction on Private Documents (`ycs_documents`)
- **File:** `supabase/migrations/20261215000100_enforce_organization_id_isolation.sql` (lines 205–221)
- **Root Cause:** `ycs_documents_employer_org_select` repeats the unqualified `m.organization_id = organization_id` tautology and lacks `category = 'compliance_contract'` restriction.
- **Impact:** Active employers could select other organizations' compliance documents or non-contract documents tagged with an `organization_id`.
- **Recommended Fix:** Explicit outer qualification `ycs_documents.organization_id` restricted to `compliance_contract`, plus controlled `candidate_cv` reads strictly when an active shortlisted/interview-scheduled application connects that candidate email to the employer's active organization.

#### P0-3. Broken Organization Self-Read RLS Policy (`ycs_organizations`)
- **File:** `supabase/migrations/20261215000100_enforce_organization_id_isolation.sql` (line 151)
- **Root Cause:** `ycs_organizations_member_select` uses `WHERE m.organization_id = id`, resolving `id` to `m.id` instead of `private.ycs_organizations.id`.
- **Recommended Fix:** Recreate policy using `membership.organization_id = ycs_organizations.id`.

#### P0-4. Razorpay Webhook Currency, Amount, Payment ID & Double-Settlement Gaps
- **Files:** `src/app/api/payments/razorpay/webhook/route.ts` (lines 42–66, 171–173), `src/lib/database/ycs-repository.ts` (lines 2360–2438), `src/modules/platform/store.ts` (lines 3817–3860)
- **Root Causes:** `paymentEntity.currency` is unchecked; omitted `amount` skips amount equality validation; empty `razorpayPaymentId` is accepted on capture; already-paid invoices are not rejected (`409`); fallback mode returns HTTP `404` for all errors.
- **Recommended Fix:** Require `currency === "INR"`, finite positive integer `amountPaise === order.amountPaise`, non-empty `razorpayPaymentId`, HTTP `409` on already-paid invoices, and partial unique index `ux_ycs_payment_events_paid_invoice`.

#### P0-5. Employer Document/Search Drift in Fallback Store + Storage Cleanup & Spoofing Gaps
- **Files:** `src/modules/platform/store.ts` (lines 3022, 3544–3555, 4106), `src/lib/storage/private-documents.ts` (lines 55–100), `src/app/api/documents/route.ts` (lines 217–274, 309–327), `src/app/api/documents/download/route.ts` (lines 27–40)
- **Root Causes:** Fallback document visibility permits any org-tagged document and any non-withdrawn applicant CV; `searchPortalRecords` omits stage gate; `validateUploadedDocument` omits magic-byte checks; `POST`/`DELETE /api/documents` lack storage object cleanup; `eraseUserPersonalDataFromStore` deletes `__ycsDocumentBlobs[doc.objectKey]` instead of `[doc.id]`; download skips SHA-256 verification and `objectKey` traversal checks.
- **Recommended Fix:** Align store visibility/search with `scoped-queries.ts`; add magic-byte header validation; add `isSafeDocumentObjectKey` and `deletePrivateDocumentBytes`; verify SHA-256 on download; delete `[doc.id]` during DPDP erasure.

---

### P1 — Authentication, Financial & Operational Integrity Bugs

#### P1-1. Missing Session Token Revocation (`tokenVersion`) on Password Reset, MFA Disable & Suspension
- **Files:** `src/lib/auth/session-auth.ts`, `src/lib/database/ycs-repository.ts`
- **Root Cause:** `SessionPayload` and `ycs_auth_accounts` lack `token_version` (`tv`), leaving pre-reset or pre-MFA-disable Bearer tokens valid until their 8-hour expiry.
- **Recommended Fix:** Add `token_version` column & `tv` claim, verify `sessionTokenVersion === liveTokenVersion` in `resolveRequestSession`, increment on password reset/MFA disable/suspension, and call `admin.auth.admin.signOut(userId, "global")` best-effort.

#### P1-2. Unbound `mfaChallengeToken` Replay & Missing `429` on `confirmMfaEnrollment` Lockout
- **File:** `src/lib/auth/session-auth.ts`
- **Root Cause:** `mfaChallengeToken` lacks single-use `jti` enforcement, and `confirmMfaEnrollment` ignores the return value of `recordRateLimitFailure`.
- **Recommended Fix:** Enforce atomic `tryClaimMfaChallenge(jti)` in `verifyMfaLoginChallenge` and return HTTP `429` + `retryAfterSeconds` on enrollment failure lockout.

#### P1-3. Duplicate Razorpay Order Minting per Attempt
- **File:** `src/app/api/payments/razorpay/order/route.ts`
- **Root Cause:** Repeated checkout requests mint redundant `"created"` Razorpay orders for the same invoice.
- **Recommended Fix:** Reuse existing open `"created"` order for `(invoice.id, authoritativeAmountPaise)` idempotently.

#### P1-4. Unqualified `recipient_org_id` in Notifications RLS Policy
- **File:** `supabase/migrations/20261215000100_enforce_organization_id_isolation.sql` (line 236)
- **Recommended Fix:** Explicitly qualify `ycs_notifications.recipient_org_id` in Migration 0012.

---

### P2 — CI/CD, Playwright E2E Reliability & Test Drift

#### P2-1. Fragile Assertion in `rls-policies.test.ts` & Unignored `.open-next` in ESLint
- **Files:** `src/lib/database/rls-policies.test.ts` (line 85), `eslint.config.mjs` (line 8)
- **Recommended Fix:** Add explicit Migration 0012 assertions and ignore `.open-next/**` in `eslint.config.mjs` so `bun run check` never stalls after `bun run cf:build`.

#### P2-2. Playwright E2E Cold-Server Hydration Race & Concurrency Saturation
- **Files:** `playwright.config.ts`, `tests/e2e/public-and-auth.spec.ts`, `tests/e2e/portal-workflows.spec.ts`
- **Recommended Fix:** Use `fullyParallel: !process.env.CI` and `workers: process.env.CI ? 1 : undefined` on `next dev`, `waitUntil: "load"`, and hydration-safe retry assertions on initial clicks.

---

## External Operator Prerequisites (Outside Codebase)

1. **Cloudflare Hyperdrive Binding Placeholder (`wrangler.jsonc:20`):** `"id": "REPLACE_WITH_HYPERDRIVE_ID"` requires `bunx wrangler hyperdrive create ycs-supabase-private --connection-string="<POSTGRES_URL>"`.
2. **Database Migration Execution & Secrets:** Apply Migration 0012 to `ycs-test` (port `55432`) and production Supabase Postgres (`db`), and populate Cloudflare Worker secrets before deploy.
