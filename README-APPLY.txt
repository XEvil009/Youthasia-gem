YCS M3-B5.11 Cloudflare Hyperdrive adapter patch
================================================

This is a source patch only. It does not create Cloudflare resources, connect
to Supabase, execute SQL, deploy, or change Git history.

1. Extract the archive at the repository root:

   cd ~/ycs-platform
   tar -xzf ~/ycs-m3-b5-11-cloudflare-adapter-patch.tar.gz

   (Use the actual location where you saved this patch archive.)

2. Ensure generated OpenNext output is ignored by Git:

   grep -qxF '.open-next' .gitignore || printf '\n.open-next\n' >> .gitignore

3. Refresh dependencies and lockfile:

   pnpm install --no-frozen-lockfile

4. Run checks:

   pnpm lint
   pnpm typecheck
   pnpm test
   pnpm build

5. Run the disposable local PostgreSQL integration test only:

   YCS_RUN_PG_INTEGRATION=1 \
   YCS_TEST_PG_DATABASE=ycs_m3_b4 \
   YCS_TEST_PG_USER=ycs_app_runtime \
   YCS_TEST_PG_HOST="$HOME/ycs-platform/.ycs-test/socket" \
   YCS_TEST_PG_PORT=55432 \
   pnpm test -- src/lib/database/private-function-runner.integration.test.ts

   This test has a hard target guard for ycs_m3_b4 / ycs_app_runtime. Do not
   change that guard to point at Supabase or another non-disposable database.

6. If Wrangler/workerd is supported in the current environment, try:

   pnpm cf:build

   Android Termux may not support workerd's native runtime. A failure caused
   by the Android/Bionic environment is not proof that the adapter code is
   invalid. Do not deploy. `wrangler.jsonc` intentionally contains a
   placeholder Hyperdrive ID.

7. Before any Cloudflare preview, a separately approved Hyperdrive resource
   and binding ID are required. No database URL, password, or token belongs in
   source files or chat.

The package.json change adds @opennextjs/cloudflare 1.20.19 and Wrangler
4.170.0. The pnpm lockfile is intentionally regenerated on your Termux device
with the project's pnpm version.
