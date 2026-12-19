# YCS Platform Deployment Readiness Checklist

**Repository:** `Youthasia-gem` (`ycs-platform`)
**Target Branch:** `fix/ycs-security-and-stability` -> `main`
**Target Runtime:** Cloudflare Workers (`@opennextjs/cloudflare` + Hyperdrive + Supabase PostgreSQL + Supabase Auth + Razorpay + Resend + Cloudflare Turnstile)

---

## 1. Automated Code & Build Readiness (Verified Clean)

- `bun run check` (`eslint .` + `tsc --noEmit` + `vitest run`): **PASS**
- `env -u NODE_ENV bun run build`: **PASS**
- `env -u NODE_ENV bun run cf:build`: **PASS** (`.open-next/worker.js` generated cleanly)

---

## 2. Mandatory Operator Prerequisites Before Production Deploy

`bun run cf:check` intentionally flags the following external items that must be completed by the platform operator outside source control:

1. **Apply Additive Database Migration 0012 to Production (`db`) and Test (`ycs-test`):**
   ```bash
   # Local Termux test database
   psql -h 127.0.0.1 -p 55432 -d ycs-test -v ON_ERROR_STOP=1 -f supabase/migrations/20261218000100_fix_rls_ambiguous_org_policies.sql

   # Production Supabase Postgres (via configured session pooler alias/env)
   psql "$YCS_PROD_DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/migrations/20261218000100_fix_rls_ambiguous_org_policies.sql
   ```
2. **Provision Cloudflare Hyperdrive Binding (`wrangler.jsonc:20`):**
   ```bash
   bunx wrangler hyperdrive create ycs-supabase-private --connection-string="<SUPABASE_SESSION_POOLER_URL>"
   ```
   Replace `"REPLACE_WITH_HYPERDRIVE_ID"` in `wrangler.jsonc` with the returned Hyperdrive ID.
3. **Set Required Production Cloudflare Worker Secrets / Vars:**
   - `NEXT_PUBLIC_APP_URL`
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `YCS_SESSION_SECRET` (minimum 32 random bytes)
   - `NEXT_PUBLIC_TURNSTILE_SITE_KEY` & `TURNSTILE_SECRET_KEY`
   - `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, & `RAZORPAY_WEBHOOK_SECRET`
   - `RESEND_API_KEY` & `YCS_EMAIL_FROM`
   - `YCS_STRICT_PRODUCTION=true`
4. **Verify Preflight & Deploy:**
   ```bash
   bun run cf:check
   bun run cf:build
   bunx wrangler deploy
   ```
5. **Confirm Production Health Check:**
   `GET https://<production-domain>/api/health` must return HTTP `200` with database connectivity, Supabase auth, Turnstile, Razorpay, and Resend checks green.
