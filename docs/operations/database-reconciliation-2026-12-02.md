YCS Database Reconciliation Record

Date: 2 December 2026
Project: Youthasia Consultancy Services (YCS)
Database: Supabase PostgreSQL
Environment: Development
Status: Investigation completed; migration provenance unresolved

---

1. Purpose

This document records the unexpected discovery of Migration 0003 database objects in the YCS Supabase database.

The repository contains the committed migration:

"supabase/migrations/20261201000300_create_user_profiles_and_account_lifecycle.sql"

The project owner confirmed that this migration was copied into the repository and committed but was never manually executed against Supabase.

Nevertheless, its corresponding database objects already exist.

This record documents the observed state without assuming how those objects were created.

2. Git migration history

Relevant commits:

Commit| Description
"95da686"| Add user profiles and account lifecycle migration
"cbde7dd"| Correct Migration 0003 guard syntax

The corrected migration SHA-256:

"f81c1450010a9cde0e17a625772df2a201e1959ef0bb9aaa4df46eba8c3e454a"

The repository was clean after the correction commit.

No Git push or deployment was established by this investigation.

3. Live database findings

3.1 Schema and tables

The "private" schema exists and is owned by "postgres".

Ten application tables were identified:

Migration 0002 — Organization structure

- "organizations"
- "organization_branches"
- "departments"
- "teams"

Migration 0003 — Account lifecycle

- "user_profiles"
- "account_types"
- "user_account_types"
- "user_account_status_history"
- "user_verification_records"
- "user_security_events"

All six expected Migration 0003 table names exist as ordinary PostgreSQL tables.

3.2 Functions

Five expected functions exist:

1. "enforce_enabled_account_type"
2. "guard_account_status_update"
3. "record_initial_account_status"
4. "reject_append_only_mutation"
5. "transition_user_account_status"

All five are owned by "postgres".

The inspected definitions contain the expected security configuration:

- Fixed "search_path" settings.
- "SECURITY DEFINER" on the initial-history and controlled-status-transition functions.
- Row locking during account-status transitions.
- Transactional status-history insertion.
- Append-only mutation protection.

The definitions appear consistent with the committed migration. A complete automated semantic comparison has not been performed.

3.3 Triggers

Seven trigger objects were identified:

- "user_account_types_enabled_type_guard"
- "user_profiles_initial_status_history"
- "user_account_status_history_no_row_mutation"
- "user_account_status_history_no_truncate"
- "user_profiles_account_status_guard"
- "user_security_events_no_row_mutation"
- "user_security_events_no_truncate"

These correspond to the expected Migration 0003 trigger inventory.

3.4 Constraints

The following constraint counts were observed:

Table| Constraints
"user_profiles"| 8
"account_types"| 4
"user_account_types"| 5
"user_account_status_history"| 9
"user_verification_records"| 5
"user_security_events"| 4
Total| 35

Primary keys, expected foreign keys, uniqueness constraints and CHECK constraints were identified.

The inspected "user_profiles" constraints include its foreign key to "auth.users(id)" with "ON DELETE RESTRICT".

The "account_types" table includes its unique "code" constraint.

3.5 Indexes

The live schema dump contains the expected account-lifecycle indexes, including:

- Unique normalized email index.
- Account-status index.
- User/account-type status indexes.
- Account-status history lookup index.
- Verification status and user/type indexes.
- Security-event user/type lookup indexes.

The live schema dump also contains the expected organization indexes.

3.6 Account-type seed records

All eight expected account types exist.

Code| Internal| Enabled
administrator| Yes| Yes
candidate| No| Yes
corporate_client| No| Yes
employer| No| Yes
international_employer| No| No
recruitment_partner| No| Yes
training_institution| No| Yes
ycs_staff| Yes| Yes

The international employer account type is disabled as intended.

4. Security observations

4.1 Private schema exposure

The Supabase Dashboard confirmed that "private" is not included in the exposed Data API schemas.

4.2 Table privileges

The following roles were checked:

- "PUBLIC"
- "anon"
- "authenticated"
- "service_role"

No direct table-level grants were returned for these roles on the private application tables.

4.3 Function execution privileges

All five inspected functions are owned by "postgres".

The following execution checks returned false for every function:

- "anon"
- "authenticated"
- "service_role"

The two SECURITY DEFINER functions therefore remain unavailable to those application roles through direct function execution.

4.4 Row-Level Security

Observed RLS state:

Tables| RLS enabled| Policies
organizations| Yes| 0
organization_branches| Yes| 0
departments| Yes| 0
teams| Yes| 0
Six account-lifecycle tables| No| 0

"FORCE ROW LEVEL SECURITY" is disabled on all ten tables.

The four organization tables have RLS enabled without policies. Ordinary roles subject to RLS cannot access rows through those policies.

The six account-lifecycle tables rely on the private schema boundary and database privileges rather than RLS.

This is an observed state, not final authorization acceptance.

4.5 Outstanding security considerations

- Verify schema-level privileges and inherited role memberships.
- Review the complete SECURITY DEFINER function bodies and execution context.
- Validate the trusted source of "changed_by" before granting the transition function to any application role.
- Confirm that future backend access follows explicit authorization rules.
- Design and test RLS policies before any private application table is exposed.
- Review whether RLS on the four organization tables was intentionally enabled.

5. Migration tracking

No YCS migration-history table was found during the investigation.

The following migration-related tables were identified:

- "auth.schema_migrations"
- "realtime.schema_migrations"
- "storage.migrations"

These belong to Supabase-managed components and are not evidence that YCS Migration 0003 was applied.

No migration-history entry should be fabricated.

6. Provenance investigation

The project owner confirmed:

- Migration 0003 was prepared in the local repository.
- The migration was committed to Git.
- The owner did not manually execute it in Supabase.
- The database hostname was checked and matched the intended project.

Despite this, the database already contains the expected Migration 0003 objects.

The origin remains unknown.

PostgreSQL does not normally retain a complete historical record of DDL execution or the identity of the original person or process responsible for creating an object.

Potential explanations remain unverified. No explanation should be recorded as fact without additional evidence.

7. Backup and evidence files

A database backup was created using "pg_dump":

"$HOME/ycs-platform-backup.dump"

Observed size: approximately 429 KB.

"pg_restore --list" successfully read the archive.

A schema-only private-schema dump was also created:

"$HOME/ycs-private-live-schema.sql"

Observed size: approximately 33 KB.

A separate pre-data schema dump was created:

"$HOME/ycs-private-functions.sql"

These files remain local to the Termux environment.

The full database backup may contain sensitive data. It must not be committed to Git or shared publicly.

8. Final assessment

The live Supabase database contains the expected structural objects associated with Migration 0003.

The observed table inventory, function inventory, trigger inventory, constraints, indexes and seed records are consistent with the committed migration.

However, structural consistency does not establish migration provenance.

Migration 0003 must not be represented as having been executed through the approved migration process.

Its database objects must not be recreated by blindly executing the migration again.

9. Required follow-up actions

Priority| Action| Status
Critical| Preserve current database backup| Completed
Critical| Keep Migration 0003 execution on hold| Active
High| Investigate origin of existing objects| Unresolved
High| Review unexpected organization-table RLS state| Pending
High| Complete function security review| Pending
Medium| Complete semantic schema comparison| Pending
Medium| Establish reliable YCS migration tracking| Pending
Medium| Document an approved reconciliation procedure| Pending

10. Change-control restrictions

Until the provenance investigation is resolved:

1. Do not execute Migration 0003.
2. Do not drop or recreate existing tables.
3. Do not disable or enable RLS.
4. Do not add broad grants or policies.
5. Do not modify existing functions or triggers.
6. Do not fabricate migration-history records.
7. Preserve the current backup and repository migration files.

Any corrective database operation requires a separate review and explicit authorization.

---

Record prepared: 2 December 2026
Project: Youthasia Consultancy Services
Disposition: Database state documented; provenance unresolved; no corrective database changes authorized.
