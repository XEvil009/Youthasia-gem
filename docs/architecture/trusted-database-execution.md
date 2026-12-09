# YCS trusted database execution boundary

**Status:** Approved architecture; application adapter foundation only
**Scope:** M3-B1 through M3-B3
**Production database changes:** None

## Access paths

1. Ordinary authenticated application data continues to use the session-bound Supabase SSR client. Client-accessible tables must have explicit grants and tested RLS policies.
2. Internal authorization and privileged operations use a separate Node.js server-side PostgreSQL connection configured by `YCS_DATABASE_URL`.
3. The PostgreSQL adapter exposes only parameterized calls to functions in the `private` schema. It does not export a pool, raw client, or arbitrary SQL executor.
4. The database login used by the application must be a dedicated least-privilege executor. It must not be `postgres`, a migration owner, or a role with `BYPASSRLS`/`SUPERUSER`.
5. The executor must have no direct table privileges on private RBAC tables and only explicitly granted `EXECUTE` privileges on reviewed functions. Function ownership and grants are established by reviewed migrations, not application startup.
6. Migration credentials remain separate from runtime credentials and are never loaded by request handlers.

## Runtime and connection requirements

- The adapter uses `pg` and requires the Next.js Node.js runtime. Edge runtime is unsupported for this adapter.
- Use a Supabase-supported PostgreSQL pooler connection URL with TLS enabled (`sslmode=require`, `verify-ca`, or `verify-full`).
- The in-process pool is deliberately small (`max: 2`) with bounded connection, statement, and query timeouts. Revisit pool sizing against the actual deployment concurrency and pooler limits.
- Do not print, commit, or return `YCS_DATABASE_URL`. It belongs only in server-side environment configuration.
- Deployments must confirm that their platform supports the selected Node.js runtime and PostgreSQL connectivity before enabling the adapter.

## Trust model

Supabase Auth is the identity provider. `getCurrentUser()` performs a server-side `auth.getUser()` verification. `getSession()` is used only to detect the absence of a session; its user object is not trusted as proof of identity.

A direct PostgreSQL connection does not automatically carry Supabase's request-scoped `auth.uid()` context. Any future function that receives an actor UUID therefore relies on the trusted Next.js server boundary. The actor UUID must come only from `getCurrentUser()` and must never be accepted from browser input. Functions must not be exposed through the Supabase Data API or executable by `anon`/`authenticated` roles.

This is an application-to-database trust boundary, not independent cryptographic proof to PostgreSQL that the actor UUID belongs to the current HTTP request. If stronger database-verifiable request identity is required, it needs a separately reviewed mechanism.

## Account-context contract

`src/lib/auth/account-context.ts` defines the application-facing contract only. Its repository implementation is intentionally deferred until live user-profile, account-type, membership, and RBAC schema reconciliation is complete and a matching private database function is reviewed.

## Current non-goals

- No service-role Supabase client.
- No production SQL, role creation, grants, or RLS changes.
- No automatic database function creation.
- No account-context query implementation yet.
- No migration execution or deployment.
