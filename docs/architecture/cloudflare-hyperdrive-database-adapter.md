# Cloudflare Hyperdrive Database Adapter

## Status

Local source implementation only. No Cloudflare account resource, Hyperdrive
configuration, Supabase role, database migration, secret, or deployment has
been created or changed.

## Runtime design

- Cloudflare target: Workers running the Next.js application through
  `@opennextjs/cloudflare` (OpenNext).
- Private database binding: `HYPERDRIVE_PRIVATE`.
- Hyperdrive owns upstream database connection pooling.
- The application creates one `pg.Client` per private-function invocation and
  closes it after the transaction. No module-global `pg.Pool` or client socket
  is retained in the Worker isolate.
- The caller resolves `getCloudflareContext().env.HYPERDRIVE_PRIVATE` at call
  time. It does not capture a binding or connection string in module scope.
- The shared transaction runner retains the approved function allowlist,
  parameterized arguments, `BEGIN`, transaction-local
  `SET LOCAL ROLE ycs_account_context_executor`, function execution, and
  `COMMIT`/`ROLLBACK` handling.
- Runtime login identity remains `ycs_app_runtime`; the database membership
  and function grants are unchanged by this source patch.
- The Node.js adapter in `private-functions.ts` remains for non-Cloudflare
  Node deployments and local server-side use. Cloudflare Worker code must
  import `hyperdrive-private-functions.ts`.

## Configuration

`wrangler.jsonc` declares the `HYPERDRIVE_PRIVATE` binding with a deliberate
placeholder ID. Replace it only after an authorized Cloudflare Hyperdrive
resource has been created and its ID confirmed. The connection string itself
is supplied by the binding; do not put database credentials in this file,
`.dev.vars`, source control, or client-side environment variables.

The OpenNext adapter requires the Node.js compatibility runtime for `pg`.
`open-next.config.ts` selects the Cloudflare adapter. `next.config.ts` calls
`initOpenNextCloudflareForDev()` so local Next.js development can resolve
Cloudflare bindings.

## Local validation boundary

The unit tests exercise the injected client and binding providers without
Cloudflare credentials. The opt-in PostgreSQL integration test targets only
the disposable local `ycs_m3_b4` database and `ycs_app_runtime` login.

A successful Node.js test run does not prove execution inside `workerd`.
Cloudflare preview still requires a real Hyperdrive binding. Android Termux
may not support Wrangler/workerd's native runtime; if preview cannot run there,
use a supported Cloudflare development environment. Do not substitute a live
Supabase connection for the disposable local integration test.

## Operational constraints

- Do not use Supabase shared pooler URLs as the Hyperdrive target.
- Configure Hyperdrive against the Supabase direct database endpoint, using
  the dedicated runtime login after that role has been separately approved and
  provisioned.
- Do not use the `postgres`, `service_role`, migration owner, or a
  `BYPASSRLS` role as the application runtime identity.
- Do not add caching around account-context, permission, membership, or other
  authorization-sensitive reads.
- No deploy command is included in this patch.
