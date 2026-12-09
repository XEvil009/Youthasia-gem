# YCS Database Default Privileges

**Status:** Approved security baseline
**Applies to:** Supabase PostgreSQL
**Migration:** 20261201000100_initialize_ycs_schema_foundation.sql

## 1. Schema boundary

The YCS `private` schema is owned by `postgres`.

Schema access is restricted. The following roles must not receive
USAGE or CREATE privileges on this schema:

- PUBLIC
- anon
- authenticated
- service_role

The private schema is not exposed through the Supabase Data API.

## 2. PostgreSQL default privilege behavior

PostgreSQL stores customized default privileges in `pg_default_acl`.

A zero-row result for a schema does not necessarily indicate a failure.

The initial migration attempts schema-specific REVOKE operations
for tables, sequences and functions.

Table and sequence privileges are not granted to PUBLIC by default.
Consequently, revoking those privileges may create no pg_default_acl
entries.

PostgreSQL schema-specific default privileges are additive to global
defaults. A schema-specific REVOKE cannot remove a privilege granted
by a global default privilege.

In particular, PostgreSQL's standard default EXECUTE privilege for
new functions granted to PUBLIC cannot be reliably removed using
only a schema-specific default-privilege REVOKE.

## 3. Function security requirement

Every function created in the private schema must receive an explicit
security review.

For each function, explicitly revoke execution from untrusted roles
unless access is deliberately required.

Example:

REVOKE ALL ON FUNCTION private.example_function()
FROM PUBLIC, anon, authenticated, service_role;

Function signatures must match the actual function definition.

Security-sensitive functions must also use a fixed, safe search_path
and must not expose privileged operations to untrusted callers.

## 4. Object access requirements

Future migrations must:

- Apply explicit grants rather than relying on inherited defaults.
- Enable and validate RLS on client-accessible application tables.
- Keep private tables inaccessible through the Data API.
- Review function execution privileges individually.
- Avoid unnecessary global privilege changes.
- Preserve Supabase-managed schemas and objects.

## 5. Migration 0001 verification

Verified database state:

- Execution role: postgres
- Private schema exists: true
- Private schema owner: postgres
- Private schema default ACL entries: 0
- Private application tables: 0
- Schema privileges: postgres has CREATE and USAGE
- No schema privileges reported for PUBLIC, anon,
  authenticated or service_role

The zero default ACL count is documented and is not by itself
a migration failure.

## 6. Future migration acceptance criteria

Before a migration is accepted:

1. Review object ownership.
2. Review explicit grants.
3. Review default privileges applicable to the object creator.
4. Review function EXECUTE privileges.
5. Verify RLS policies and grants.
6. Test access using the intended database roles.
7. Confirm that private objects are not exposed through the Data API.
