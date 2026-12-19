# YCS Platform Verification & Test Report

**Repository:** `Youthasia-gem` (`ycs-platform`)
**Verification Date:** 2026-12-18

---

## 1. Executed & Passed Checks (This Workspace)

| Check Command | Outcome | Coverage & Details |
| :--- | :--- | :--- |
| `bun run lint` (`eslint .`) | **PASS** | 0 errors, 0 warnings across TypeScript/TSX/config files (verified both before and after `.open-next/**` build output exists). |
| `bun run typecheck` (`tsc --noEmit`) | **PASS** | 0 TypeScript errors in strict mode. |
| `bun run test` (`vitest run`) | **PASS** | **21 test files passed, 1 skipped** (`100` tests passed, `1` skipped: `private-function-runner.integration.test.ts` requires live PostgreSQL via `YCS_TEST_DATABASE_URL`). |
| `env -u NODE_ENV bun run build` | **PASS** | Clean Next.js 16.5.1 webpack production build (62/62 static/SSG/dynamic routes generated). |
| `env -u NODE_ENV bun run cf:build` | **PASS** | Clean `@opennextjs/cloudflare` (`1.20.19`) bundle producing `.open-next/worker.js`. |
| `bun audit` | **INFO (exit 1)** | 0 runtime dependency advisories; 2 transitive dev/CLI advisories (`terser@5.46.0` moderate via `vitest`/`@opennextjs/aws`, `ws@8.21.0` high via `wrangler > miniflare`). |
| `bun run cf:check` | **FAIL (expected external prereqs)** | Fails only on operator-owned `wrangler.jsonc` `REPLACE_WITH_HYPERDRIVE_ID` and undeployed runtime secrets (`NEXT_PUBLIC_APP_URL`, Supabase keys, `YCS_SESSION_SECRET`, Turnstile, Razorpay, Resend). |

---

## 2. New & Expanded Security Regression Tests

- **PostgreSQL RLS & Schema (`src/lib/database/rls-policies.test.ts`):**
  - Verifies Migration `20261218000100_fix_rls_ambiguous_org_policies.sql` enforces explicit outer-table qualification (`membership.organization_id = %I.organization_id`, `membership.organization_id = ycs_organizations.id`, `membership.organization_id = ycs_notifications.recipient_org_id`), stage-gates `ycs_applications` (`Shortlisted`, `Interview Scheduled`), restricts `ycs_documents` (`compliance_contract`), adds `token_version`, and creates unique index `ux_ycs_payment_events_paid_invoice`.
- **Payments & Razorpay Webhooks (`src/app/api/payments/payments.test.ts`):**
  - Idempotent order reuse (`200`, `idempotentReuse: true`) on duplicate checkout clicks for the same open invoice.
  - Rejection of forged HMAC (`401`), non-`INR` currency (`422`), omitted/mismatched `amount` (`422`), missing `payment.id` (`422`), unknown order (`404`), failed payment non-settlement (`200`, invoice remains `Issued`), concurrent/already-paid double-settlement (`409`), and database failure retry signal (`503`, `retryable: true`).
- **Private Documents (`src/app/api/documents/documents.test.ts`):**
  - Magic-byte header spoofing rejection (`.pdf` extension with HTML/script content).
  - Path traversal & backslash `objectKey` rejection (`isSafeDocumentObjectKey`).
  - Pre-shortlist candidate CV `404` isolation, non-contract org `statement_archive` `404` isolation, post-shortlist `200` signed download, and `422` rejection when stored blob fails SHA-256 verification.
- **Auth, MFA & Session Revocation (`src/lib/auth/session-auth.test.ts`):**
  - Pre-reset Bearer token immediately rejected (`401`) after password reset bumps `tokenVersion`.
  - MFA `confirm_enroll` brute-force lockout (`429` on 5th failed code).
  - Single-use `mfaChallengeToken` (`jti`) blocks replay even with subsequent TOTP codes (`401`).
  - Single-use recovery codes remain enforced across separate step-1 login challenges.

---

## 3. Checks Not Executed in Sandbox (Run on Termux Host)

Because this container has no local PostgreSQL server daemon, no Chromium browser binary, and no live Cloudflare credentials, the following tests must be executed in `~/ycs-platform` on Termux:

1. **Live PostgreSQL Migration & `private-function-runner.integration.test.ts` + Cross-Tenant RLS Proof (`ycs-test` on port `55432`):**
   ```bash
   psql -h 127.0.0.1 -p 55432 -d ycs-test -v ON_ERROR_STOP=1 -f supabase/migrations/20261218000100_fix_rls_ambiguous_org_policies.sql
   YCS_TEST_DATABASE_URL="postgresql://127.0.0.1:55432/ycs-test" bun run test src/lib/database/private-function-runner.integration.test.ts
   ```
2. **Playwright E2E Suite:**
   ```bash
   bun run test:e2e
   ```
