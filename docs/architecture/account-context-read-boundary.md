# YCS M3-B4 — Account Context Read Boundary

**Status:** Prepared for local review and disposable-database validation
**Production status:** Not deployed; no Supabase SQL has been executed.

## Purpose

Provide a narrowly scoped server-side read function for the authenticated user's account context. This is context data, not an authorization grant. Permission and resource-scope decisions remain in the trusted server authorization layer.

## Database contract

`private.get_account_context(p_user_id uuid)` returns exactly one row for a non-null UUID:

- `user_id uuid`
- `profile jsonb | null`: `{ "id": "<uuid>", "account_status": "<status>" }`
- `account_types jsonb`: array of `{ "code": "<account_type_code>" }`
- `memberships jsonb`: currently `[]`; organization membership is not yet deployed/reconciled
- `verification jsonb`: array of `{ "type": "<verification_type>", "status": "<verification_status>" }`

A missing profile returns `profile = null` and empty arrays. A null user ID raises SQLSTATE `22023`.

Only active user-account-type assignments joined to enabled account-type catalog entries are returned. No permission is inferred from account type. Verification evidence, document contents, reviewer notes, and decision reasons are not returned.

## Roles

- `ycs_account_context_owner`: `NOLOGIN`, `NOINHERIT`, no superuser/CREATEROLE/CREATEDB/BYPASSRLS. Owns the SECURITY DEFINER function and receives SELECT on only four required tables.
- `ycs_account_context_executor`: `NOLOGIN`, `NOINHERIT`, no elevated attributes. Receives schema USAGE and EXECUTE on the one function; no direct table privileges.

The migration intentionally does not grant executor membership to `postgres`, `authenticator`, `service_role`, or any other existing role. The actual runtime login role and pooler behavior must be separately designed and approved. Until then, the function is not callable by the application runtime.

## Function security

- `SECURITY DEFINER`
- Fixed `search_path = pg_catalog, private`
- No dynamic SQL
- No writes
- Function owner has only SELECT on the required tables
- `PUBLIC`, `anon`, `authenticated`, and `service_role` are explicitly denied EXECUTE
- Executor is granted EXECUTE only
- Temporary schema CREATE for ownership transfer is revoked before commit

The function's UUID parameter must be supplied by trusted server code after Supabase Auth identity verification. The database function does not independently prove that the caller owns the supplied UUID. Never expose it as a client-callable RPC or accept arbitrary user IDs from browser input.

## Files

- Migration: `supabase/migrations/20261202000100_create_account_context_function.sql`
- Verification: `supabase/operations/verify-account-context-function.sql`
- Rollback: `supabase/operations/rollback-account-context-function.sql`

## Validation gates

1. Apply migrations 0001–0003 to a disposable local database with the required `auth.users` stand-in.
2. Apply this migration locally as the database owner.
3. Verify role attributes, function owner, SECURITY DEFINER, fixed search path, function ACL and absence of executor table grants.
4. Test a missing profile, a profile with no account types, active and inactive account-type assignments, disabled catalog entry, and multiple verification records.
5. Confirm account type data is classification only and no permissions are returned.
6. Confirm NULL UUID rejection.
7. Test rollback only in a disposable database.
8. Run application lint, typecheck and tests after repository integration.

Do not execute this migration against Supabase until the local validation, runtime login-role design, Supabase role-creation compatibility, and explicit production SQL approval are complete.

## Known platform caveat

Supabase managed PostgreSQL roles and pooler authentication are provider-controlled. The dedicated executor role is NOLOGIN by design. A separate runtime login role or provider-supported role-assumption strategy is required before app connectivity can use this function. Do not grant executor membership to a broad Supabase role as a shortcut.
