# YCS M3-B5.12 — Runtime Identity & Hyperdrive Provisioning Plan

**Project:** Youthasia Consultancy Services (YCS)
**Phase:** M3-B5.12-A to E
**Status:** Planning document only — not a deployment authorization
**Prepared:** 2026-12-02
**Related implementation:** M3-B5.11, commit `efd8469`
**Target runtime:** Cloudflare Workers through OpenNext
**Database:** Supabase PostgreSQL
**Private binding:** `HYPERDRIVE_PRIVATE`

---

## 1. Purpose and approval boundary

This document defines the preparation plan for connecting the YCS Cloudflare Workers runtime to approved private PostgreSQL functions through Cloudflare Hyperdrive.

The user has approved **M3-B5.12-A through E for planning and local documentation only**.

### Explicitly permitted

- Architecture and security planning.
- Local documentation drafting and review.
- Drafting proposed SQL and rollback logic for later review.
- Preparing non-secret configuration examples and validation checklists.
- Reviewing the already-known M3-B5.11 source design and project documentation.

### Explicitly not permitted

- No Supabase inspection or connection.
- No Supabase SQL execution or migration deployment.
- No PostgreSQL role creation, alteration, grant, revoke, or password change.
- No production or staging environment changes.
- No Cloudflare account inspection or resource creation.
- No Hyperdrive provisioning or binding-ID substitution.
- No secrets, passwords, tokens, or connection strings requested or shared.
- No Git commit, push, or deployment.

Any action outside the permitted list requires separate explicit approval.

## 2. Source-of-truth and design constraints

This plan follows the YCS master blueprint and the approved database, security, infrastructure, and handover specifications.

Relevant baseline requirements:

- YCS uses a modular monolith and API-first architecture.
- Supabase PostgreSQL is the transactional system of record.
- Supabase Auth is the identity provider; application tables do not store passwords.
- Internal/private database objects must not be directly accessible to browser-facing roles.
- Authorization is enforced server-side and with RLS where applicable; hiding frontend routes is not a security boundary.
- Database changes use versioned migrations; undocumented production schema edits are prohibited.
- Provider capabilities, runtime compatibility, regional availability, quotas, pricing, terms, and Next.js compatibility must be verified before implementation.
- Development, staging, and production require separated credentials and data stores.
- Production changes require review, successful checks, and authorized approval.
- Secrets belong in approved provider secret managers, never in Git, client bundles, documentation, prompts, or logs.
- Backups are not considered reliable until restoration has been tested.

The YCS project-specific authorization design additionally requires:

- `ycs_account_context_owner` to own the approved private function and hold only the required table reads.
- `ycs_account_context_executor` to receive only private-schema USAGE and EXECUTE on explicitly approved functions, with no direct table privileges.
- `ycs_app_runtime` to be a dedicated login identity, not a superuser, migration owner, `service_role`, or `BYPASSRLS` identity.
- Runtime execution to use transaction-local `SET LOCAL ROLE ycs_account_context_executor`.
- The application to verify the Supabase user server-side before supplying the user UUID to the private function. A direct PostgreSQL connection does not automatically establish Supabase `auth.uid()` request context.
- The application runtime to use an explicit private-function allowlist and parameterized arguments.

## 3. Current known state and evidence limits

The following is known from earlier local work and prior inspection records. It is not a statement of current production state.

| Item | Known state | Limitation |
|---|---|---|
| M3-B5.11 source | Committed as `efd8469` on local `main` | Push/deployment not performed |
| Cloudflare adapter | Request-scoped `pg.Client`; binding resolved per invocation | No `workerd`/production execution proof |
| Hyperdrive binding | `HYPERDRIVE_PRIVATE` declared in `wrangler.jsonc` | ID remains a placeholder |
| Private function migration 0005 | Validated on disposable local PostgreSQL | Not deployed to Supabase |
| `ycs_account_context_owner` | Exists in disposable local DB | Production presence is unverified |
| `ycs_account_context_executor` | Exists in disposable local DB | Production presence is unverified |
| `ycs_app_runtime` | Exists in disposable local DB | Production presence is unverified |
| Runtime membership | Local membership tested with `SET TRUE`, `INHERIT FALSE`, `ADMIN FALSE` | Production membership is unverified |
| Supabase PostgreSQL version | Earlier inspection reported PostgreSQL 17.12 | Not rechecked; this phase prohibits live inspection |
| Supabase direct endpoint | Intended Hyperdrive target | Exact hostname, IPv4/IPv6 reachability, and current provider requirements are unverified |
| TLS | M3-B5.11 source validates PostgreSQL URL scheme; local tests are disposable | Production certificate and Hyperdrive TLS behavior remain unverified |

No production assumptions may be promoted to verified facts without a separately approved inspection.

## 4. M3-B5.12-A — Runtime identity design

### 4.1 Intended role model

The intended privilege chain is:

```text
Cloudflare Worker
    |
    | Hyperdrive connection configuration
    v
ycs_app_runtime (LOGIN, NOINHERIT)
    |
    | SET ROLE permitted; privileges are not inherited automatically
    v
ycs_account_context_executor (NOLOGIN, NOINHERIT)
    |
    | EXECUTE only approved private functions
    v
private.get_account_context(...)
    |
    | SECURITY DEFINER, fixed and reviewed search_path
    v
ycs_account_context_owner
    |
    | SELECT only approved account-context source tables
    v
private user/account/verification tables
```

The diagram describes the intended authorization path. It does not prove that the production database currently has these roles or grants.

### 4.2 Runtime login attributes

The proposed runtime login is:

- `LOGIN`
- `NOINHERIT`
- `NOSUPERUSER`
- `NOCREATEDB`
- `NOCREATEROLE`
- `NOREPLICATION`
- `NOBYPASSRLS`

The runtime login must not own application tables, private functions, schemas, or migrations.

The login must also have no unintended database-level `CREATE` privilege, schema-level `CREATE` privilege, or direct object privileges. These are separate ACL checks; `NOCREATEDB` alone does not establish that the role cannot create schemas or objects inside an existing database.

### 4.3 Membership semantics

The intended membership is equivalent to:

```sql
GRANT ycs_account_context_executor TO ycs_app_runtime
  WITH ADMIN FALSE, INHERIT FALSE, SET TRUE;
```

Expected behavior:

- The login does not inherit executor privileges automatically.
- It may explicitly switch to the executor role inside a transaction.
- `SET LOCAL ROLE` is used after `BEGIN`.
- `COMMIT` or `ROLLBACK` restores the login identity.
- The login cannot switch to the owner role.
- The runtime login cannot grant or administer the executor role.

The exact syntax and provider compatibility must be confirmed against the actual target PostgreSQL version before a migration is approved.

### 4.4 Runtime execution sequence

The approved application sequence is:

1. Verify the Supabase session server-side using the established Auth verification path.
2. Resolve the trusted user ID from the verified identity, never from an arbitrary browser-supplied actor ID.
3. Obtain a request-scoped PostgreSQL client from `HYPERDRIVE_PRIVATE`.
4. Connect.
5. Begin a transaction.
6. Execute `SET LOCAL ROLE ycs_account_context_executor`.
7. Call only a reviewed allowlisted private function using parameterized arguments.
8. Commit on success.
9. Roll back on failure.
10. Close the request-scoped client.
11. Return only the data permitted by the TypeScript account-context contract.

The current allowlist contains `private.get_account_context`. Adding another function requires separate design review and tests.

### 4.5 Credential handling

- The runtime password must be generated and stored through an approved secure process.
- It must not be entered into chat, committed, printed, or stored in a source file.
- Cloudflare Hyperdrive must hold the origin connection configuration through its supported secure configuration mechanism.
- The credential inventory may record the secret name, owner, purpose, environment, creation date, rotation date, and rotation procedure—but never the secret value.
- Password rotation must be planned to avoid an uncontrolled production outage.
- Do not assume PostgreSQL supports two simultaneous passwords for one role. If zero-downtime rotation requires overlapping credentials, evaluate a separately approved blue/green runtime-login approach (for example, a second temporary login role and a controlled Hyperdrive binding cutover). Do not implement that approach without a separate design and approval.
- If exposure is suspected, restrict access and rotate the affected credential under an incident procedure.

## 5. M3-B5.12-B — Supabase compatibility inspection plan

This section is a checklist for a future separately approved read-only inspection. **No inspection is authorized or performed in this phase.**

### 5.1 PostgreSQL and role capability checks

When separately authorized, inspect:

- Exact PostgreSQL server version.
- Whether the target project supports creating a dedicated login role.
- Whether the executing administrator has the required role-management authority.
- Whether `INHERIT`, `SET`, and `ADMIN` membership options are supported.
- Whether role membership options behave as expected for the selected connection path.
- Existing roles with the proposed YCS names.
- Existing role memberships and grants.
- Whether role names, schema names, or function signatures collide with existing objects.
- Whether the target function and its dedicated owner/executor roles already exist.
- Database-level `CONNECT`, `CREATE`, and `TEMPORARY` privileges for the runtime role and its effective role memberships.
- Schema-level `USAGE` and `CREATE` privileges, especially on `private` and any schema reachable through the runtime search path.

Do not assume the production database matches the disposable local database.

### 5.2 Function and migration state

Before any future deployment, inspect and reconcile:

- Whether migration 0005 has already been applied.
- Whether `private.get_account_context(uuid)` exists and has the reviewed definition.
- Whether `ycs_account_context_owner` and `ycs_account_context_executor` exist.
- Function owner, `SECURITY DEFINER` status, volatility, and fixed `search_path`.
- Owner table privileges.
- Executor schema and function privileges.
- PUBLIC, `anon`, `authenticated`, and `service_role` privileges.
- Unexpected role memberships or grants.
- Whether the migration history accurately records application of the migration.

A structurally matching function is not proof that the migration was applied. Provenance must be established from authoritative migration records or an explicitly documented reconciliation.

### 5.3 Endpoint and network compatibility

For a future approved inspection, establish:

- The exact Supabase direct database hostname and port from the project dashboard.
- Whether the endpoint is reachable from Cloudflare Hyperdrive.
- Whether the database project/network configuration permits the connection.
- Whether IPv4/IPv6 requirements affect the selected Hyperdrive deployment.
- Whether the selected region and provider path meet latency and data-residency requirements.
- Whether the provider imposes connection, timeout, or quota limits relevant to the Worker workload.

Never derive or guess a project-specific hostname.

### 5.4 TLS compatibility

Before production use, confirm:

- The exact TLS behavior supported by Hyperdrive for the chosen origin.
- Certificate-chain validation behavior.
- Whether a provider CA certificate or explicit trust configuration is required.
- Whether certificate hostname validation is performed.
- Whether TLS settings are controlled by Hyperdrive or the application driver.
- That production certificate validation is never disabled.

`sslmode=require` encrypts a PostgreSQL connection but does not, by itself, provide the same hostname and CA verification guarantees as `verify-full`. The final choice must follow the provider's current Hyperdrive and Supabase requirements.

## 6. M3-B5.12-C — Runtime role provisioning proposal

### 6.1 Preconditions

A future role-provisioning migration must not be authored as a production-ready executable migration until the following are verified:

- The target PostgreSQL version and role-option syntax.
- Whether Migration 0005 is deployed and reconciled.
- Whether both prerequisite NOLOGIN roles exist.
- Whether the runtime login name is unused or an existing role has been explicitly reconciled.
- The correct privilege-administration identity.
- The exact intended runtime connection route.
- The credential-generation and storage process.
- The rollback and recovery approach.
- Database-level and schema-level privilege baselines.
- The migration's deployment-record and provenance strategy.

### 6.2 Proposed logical operations

Subject to preflight and approval, the migration would:

1. Abort if the expected prerequisite roles are absent or do not match the reviewed attributes.
2. Abort if the runtime role name exists unexpectedly. An existing role must be explicitly inspected and reconciled; it must not be silently altered or adopted.
3. Create `ycs_app_runtime` with the restricted attributes in section 4.2 and without embedding a password in migration source.
4. Grant membership in `ycs_account_context_executor` with `ADMIN FALSE`, `INHERIT FALSE`, and `SET TRUE`.
5. Verify that the runtime login has no direct private-table privileges.
6. Verify that the runtime login cannot execute unapproved private functions.
7. Verify that it cannot assume the owner role.
8. Verify that it has no unintended database-level `CREATE` or schema-level `CREATE` privileges.
9. Verify that it cannot create roles or databases, and cannot administer other roles.
10. Record a non-secret deployment/reconciliation result.

The migration must not:

- Grant `service_role` or `postgres` to the runtime login.
- Grant `BYPASSRLS`, superuser, role-creation, database-creation, replication, or schema-creation privileges.
- Grant direct `SELECT`, `INSERT`, `UPDATE`, or `DELETE` on private account tables.
- Grant unrestricted EXECUTE on all functions in the private schema.
- Modify existing unrelated roles or grants.
- Set a plaintext password in migration source, repository files, or logs.
- Use `CASCADE` as a shortcut for rollback.

### 6.3 Provisioning provenance

The provisioning process must distinguish objects and grants created by this specific migration from objects that existed beforehand.

The non-secret deployment/reconciliation record should capture:

- A stable migration identifier and migration checksum/version.
- Environment/database identity (non-secret identifier only).
- Execution timestamp and approved operator/change reference.
- Whether the runtime role was created by this migration.
- Whether the executor membership was newly granted by this migration.
- The exact role attributes and membership options verified after execution.
- The result of the post-provisioning privilege audit.
- Any rollback execution and its result.

If the role or membership already exists unexpectedly, preflight must stop for explicit reconciliation. Do not record a pre-existing object as migration-created. Store this record in the approved migration/deployment record system; do not create an extra production table solely for this plan unless separately designed and approved.

### 6.4 Rollback proposal

A future rollback should:

1. Stop or disable the Worker runtime path using the credential.
2. Confirm that no active deployment depends on the role.
3. Confirm the provisioning record proves which role and membership were created by the matching migration.
4. Revoke only the membership newly granted by that migration.
5. Revoke only explicitly granted runtime privileges introduced by that migration.
6. Drop the runtime login only if it was created by that migration and no dependencies remain.
7. Preserve the owner/executor roles and private function unless a separate approved rollback requires their removal.
8. Verify the final state and record the result.

Do not drop a role or revoke a grant based solely on its name. Confirm provenance and dependencies first. Do not revoke a pre-existing membership or privilege that the migration did not create.

### 6.5 Required negative and positive tests

Before approving the migration, test that the runtime login:

- Cannot directly `SELECT` from private account tables.
- Cannot `INSERT`, `UPDATE`, or `DELETE` those tables.
- Cannot execute the private function before switching to the executor role.
- Can execute only the approved function after `SET LOCAL ROLE`.
- Cannot `SET ROLE ycs_account_context_owner`.
- Cannot create tables or schemas in the target database or protected schemas.
- Cannot create databases or create/administer other roles.
- Cannot access unrelated private functions.
- Has no unintended database-level `CREATE` or schema-level `CREATE` privileges.
- Returns to `ycs_app_runtime` after `COMMIT` and `ROLLBACK`.
- Recovers correctly after a function error and rollback.

The role-security test must distinguish self-service credential management from privilege escalation. PostgreSQL may permit a role to change its own password under applicable authentication and role settings; that is not equivalent to permission to create, alter, or administer other roles. Test that the runtime login cannot administer other roles. Do not treat the ability to rotate its own credential as a failure unless the approved credential policy explicitly prohibits it.

These tests must run first on a disposable database, then be independently reviewed before any production change.

### 6.6 SECURITY DEFINER function audit

Before exposing the function to the runtime executor, independently review:

- The function owner has only the required table privileges and cannot be used as a general application login.
- The executor has no direct table privileges and no schema `CREATE` privilege.
- The function is `SECURITY DEFINER` only where required and has a fixed, reviewed `search_path`.
- Objects referenced by the function are schema-qualified where appropriate.
- Temporary-schema object shadowing is prevented. In particular, review PostgreSQL's implicit `pg_temp` lookup behavior for relations and types; either explicitly place `pg_temp` last in the function's trusted search path where appropriate, or fully qualify object references and test the behavior.
- The function does not execute untrusted dynamic SQL or resolve attacker-controlled object names.
- PUBLIC and browser-facing roles do not have unintended function EXECUTE privileges.

The exact safe `search_path` and qualification strategy must be validated against the actual function body and target PostgreSQL version. Do not change the existing function definition as part of this planning document.

## 7. M3-B5.12-D — Cloudflare Hyperdrive configuration plan

### 7.1 Intended topology

```text
Browser
  |
  v
Cloudflare Worker (OpenNext)
  |
  | Supabase Auth verification through approved server-side flow
  |
  | HYPERDRIVE_PRIVATE binding
  v
Cloudflare Hyperdrive
  |
  | Managed upstream connection pooling
  v
Supabase PostgreSQL direct endpoint
  |
  v
ycs_app_runtime
  |
  | transaction-local SET LOCAL ROLE
  v
ycs_account_context_executor
  |
  v
approved private function
```

### 7.2 Binding contract

The application binding name is:

```text
HYPERDRIVE_PRIVATE
```

The binding must be configured in the Cloudflare Worker environment and represented in Wrangler configuration. The current repository's placeholder Hyperdrive ID must remain a placeholder until a resource is separately approved and created.

### 7.3 Origin configuration

The intended origin is the Supabase **direct database endpoint**, not the Supabase shared pooler URL, because the selected Cloudflare architecture uses Hyperdrive as the upstream pooling layer.

Before creation, verify:

- Exact origin host and port from the Supabase dashboard.
- Direct endpoint network reachability from Hyperdrive.
- TLS requirements and certificate verification.
- Runtime username format and authentication support.
- Region, latency, and applicable provider limits.
- Whether the Supabase project plan and network settings support the intended connection path.

Do not place the password or full connection URL in `wrangler.jsonc`, Git, `.dev.vars`, client-side environment variables, screenshots, or chat. Use only the provider-supported secure configuration mechanism confirmed at implementation time.

### 7.4 Worker runtime constraints

- Use the OpenNext Cloudflare adapter.
- Enable the required Node.js compatibility support for the selected `pg` version.
- Resolve the Hyperdrive binding at invocation time.
- Create a request-scoped `pg.Client`.
- Do not retain a module-global client or socket.
- Do not introduce a module-global `pg.Pool` in the Worker.
- Do not cache account-context, permission, membership, or authorization-sensitive reads.
- Keep database operations within bounded timeouts and explicit transactions.
- Verify behavior in a supported Cloudflare development/preview environment; a successful Android Termux Next.js build does not prove `workerd` compatibility.

### 7.5 Non-secret configuration inventory

The deployment inventory may include:

| Name | Purpose | Classification |
|---|---|---|
| `HYPERDRIVE_PRIVATE` | Hyperdrive binding | Binding reference; origin connection details are provider-managed |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL | Public, but environment-specific |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase browser client key | Public key; still environment-specific |
| Supabase server-side Auth configuration | Server-side identity verification | Classification depends on configured values; never assume all values are public |
| Hyperdrive origin credential | PostgreSQL runtime login | Secret; never document the value |
| `YCS_DATABASE_URL` | Existing Node/local adapter setting | Sensitive; do not use as a Worker-side static secret when Hyperdrive is the approved path |

The exact Cloudflare secret/binding mechanism must follow the provider's current documented interface at implementation time.

Supabase Auth verification must use the approved server-side session-verification flow. Do not assume that a `service_role` key is required for ordinary user-session verification, and do not grant `service_role` to the PostgreSQL runtime login.

## 8. M3-B5.12-E — Deployment readiness and rollback plan

### 8.1 Pre-deployment gates

No deployment should occur until all of these are satisfied:

- [ ] Architecture and role model reviewed.
- [ ] Live Supabase inspection separately authorized and completed.
- [ ] Migration 0005 status and provenance reconciled.
- [ ] Runtime role provisioning SQL reviewed and locally tested.
- [ ] Runtime login privileges independently audited.
- [ ] Hyperdrive origin and binding configuration reviewed.
- [ ] TLS verification behavior confirmed.
- [ ] Cloudflare Worker/OpenNext compatibility tested in a supported environment.
- [ ] Production and staging secrets are separate.
- [ ] No secrets or personal data appear in Git or logs.
- [ ] Lint, typecheck, unit, integration, and production build checks pass.
- [ ] Database backup/restore coverage and recovery plan reviewed.
- [ ] Monitoring and incident escalation are defined.
- [ ] A rollback target and operator are identified.
- [ ] Explicit production deployment approval is recorded.

### 8.2 Smoke tests

After a future separately approved deployment, smoke tests should verify:

1. Worker starts and serves the expected application routes.
2. Supabase Auth session verification succeeds for a valid test identity.
3. An unauthenticated request cannot access protected account context.
4. The Worker resolves `HYPERDRIVE_PRIVATE`.
5. The database reports `session_user = ycs_app_runtime` before role switching.
6. Inside the transaction, `current_user = ycs_account_context_executor`.
7. Only the approved private function executes.
8. Function output matches the account-context TypeScript contract.
9. `COMMIT` and `ROLLBACK` restore the login role.
10. Function errors do not leave a contaminated connection/session.
11. No private records, tokens, passwords, or connection strings appear in logs or responses.
12. Authorization-sensitive reads are not served from a cache.

Use synthetic test identities and records. Do not expose production candidate, employee, employer, financial, or legal data during smoke testing.

### 8.3 Rollback triggers

Initiate rollback or disable the affected runtime path if any of these occur:

- Unexpected database role or privilege state.
- Runtime login can access private tables directly.
- Function allowlist can be bypassed.
- Role state persists beyond a transaction.
- TLS validation fails or is disabled unexpectedly.
- Connection exhaustion or repeated connection failures.
- Sensitive data or credentials appear in logs.
- Authorization-sensitive data is cached or returned to the wrong user.
- Worker deployment causes material application failure.

Rollback must not silently reverse unrelated database changes.

### 8.4 Backup and recovery

Before any future production migration:

- Verify current provider backup coverage and retention.
- Confirm what the backup includes and excludes.
- Ensure a separate recovery path exists for required object storage and configuration.
- Record the backup timestamp and restore point.
- Confirm restore instructions and access ownership.
- Do not describe a backup as tested until a restore has actually succeeded in an isolated environment.

YCS documentation requires restore testing; a successful `pg_dump` alone is not proof of recoverability.

## 9. Phase sequence and approval gates

| Work item | Scope | Required approval |
|---|---|---|
| B5.12-A identity design | Planning/documentation | Already approved |
| B5.12-B compatibility checklist | Planning only in this phase | Live inspection requires separate approval |
| B5.12-C SQL and rollback draft | Draft only, not execution | Migration execution requires separate approval |
| B5.12-D Hyperdrive configuration plan | Non-secret configuration planning | Cloudflare resource creation requires separate approval |
| B5.12-E deployment readiness | Checklist and test design | Deployment requires separate approval |

### Current phase disposition

**Planning authorization:** Approved.
**Local documentation:** Approved.
**Supabase inspection:** Not authorized.
**Supabase SQL execution:** Not authorized.
**Runtime role provisioning:** Not authorized.
**Cloudflare inspection/resource creation:** Not authorized.
**Hyperdrive provisioning:** Not authorized.
**Production deployment:** Not authorized.
**Git commit/push:** Not authorized by this phase.

---

## 10. Decision record

| Decision | Current status |
|---|---|
| Cloudflare Workers through OpenNext | Selected |
| Hyperdrive binding name | `HYPERDRIVE_PRIVATE` |
| Hyperdrive upstream target | Supabase direct PostgreSQL endpoint, subject to compatibility verification |
| Runtime login | `ycs_app_runtime`, proposed |
| Executor role | `ycs_account_context_executor`, existing in local disposable DB only |
| Function owner | `ycs_account_context_owner`, existing in local disposable DB only |
| Runtime membership | `INHERIT FALSE`, `SET TRUE`, `ADMIN FALSE`, proposed |
| Role switch | Transaction-local `SET LOCAL ROLE` |
| Worker DB client | Request-scoped `pg.Client` |
| Worker connection pooling | Managed by Hyperdrive |
| Authorization context | Supabase session verified server-side; trusted user ID supplied to private function |
| Production changes | Prohibited without separate approval |

**End of planning document.**
