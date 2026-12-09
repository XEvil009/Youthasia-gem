-- YCS Migration 0002: Organization structure
-- Phase 1.3-I approved specification
--
-- Prerequisite:
--   Migration 20261201000100_initialize_ycs_schema_foundation.sql
--   must already be applied.
--
-- Scope:
--   - organizations
--   - organization_branches
--   - departments
--   - teams
--
-- Deliberately deferred:
--   - organization memberships and role assignments
--   - user_profiles foreign keys for manager/head columns
--   - multi-level department cycle-prevention trigger
--   - organization lifecycle value constraints pending lifecycle reconciliation
--
-- This migration is intended to be reviewed before execution.

BEGIN;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_namespace
    WHERE nspname = 'private'
  ) THEN
    RAISE EXCEPTION 'Required schema private does not exist. Apply migration 0001 first.';
  END IF;
END
$$;

-- ---------------------------------------------------------------------------
-- Organizations
-- ---------------------------------------------------------------------------

CREATE TABLE private.organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

  organization_type text NOT NULL,
  legal_name text NOT NULL,
  display_name text,
  registration_number text,
  tax_identifier text,
  website_url text,

  -- Kept as separate dimensions. Allowed values are intentionally not
  -- constrained until organization lifecycle values are reconciled.
  status text NOT NULL,
  verification_status text NOT NULL,

  country_code text NOT NULL,
  default_currency text NOT NULL,

  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT organizations_type_check
    CHECK (
      organization_type IN (
        'ycs',
        'employer',
        'corporate_client',
        'partner',
        'training_institution',
        'vendor'
      )
    ),

  CONSTRAINT organizations_legal_name_nonblank_check
    CHECK (length(btrim(legal_name)) > 0),

  CONSTRAINT organizations_status_nonblank_check
    CHECK (length(btrim(status)) > 0),

  CONSTRAINT organizations_verification_status_nonblank_check
    CHECK (length(btrim(verification_status)) > 0),

  CONSTRAINT organizations_country_code_format_check
    CHECK (country_code ~ '^[A-Z]{2}$'),

  CONSTRAINT organizations_default_currency_format_check
    CHECK (default_currency ~ '^[A-Z]{3}$')
);

COMMENT ON TABLE private.organizations IS
  'Canonical YCS organization records. Internal, server-managed data.';
COMMENT ON COLUMN private.organizations.tax_identifier IS
  'Restricted tax identifier. Access must be limited by server-side authorization.';
COMMENT ON COLUMN private.organizations.status IS
  'Organization lifecycle state; allowed values remain unconstrained pending lifecycle reconciliation.';
COMMENT ON COLUMN private.organizations.verification_status IS
  'Organization verification state; kept separate from organization status.';

-- ---------------------------------------------------------------------------
-- Organization branches
-- ---------------------------------------------------------------------------

CREATE TABLE private.organization_branches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL,

  branch_name text NOT NULL,
  branch_code text,

  address text,
  city text,
  state text,
  country_code text,
  timezone text,

  -- Profile foreign key is deferred until private.user_profiles exists.
  manager_user_id uuid,

  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT organization_branches_name_nonblank_check
    CHECK (length(btrim(branch_name)) > 0),

  CONSTRAINT organization_branches_code_nonblank_check
    CHECK (branch_code IS NULL OR length(btrim(branch_code)) > 0),

  CONSTRAINT organization_branches_country_code_format_check
    CHECK (country_code IS NULL OR country_code ~ '^[A-Z]{2}$'),

  CONSTRAINT organization_branches_org_id_id_key
    UNIQUE (organization_id, id),

  CONSTRAINT organization_branches_organization_fk
    FOREIGN KEY (organization_id)
    REFERENCES private.organizations (id)
    ON DELETE RESTRICT
);

COMMENT ON TABLE private.organization_branches IS
  'Branches and locations belonging to an organization.';
COMMENT ON COLUMN private.organization_branches.manager_user_id IS
  'References a user profile logically; add the foreign key after private.user_profiles is created and membership validation is available.';

-- ---------------------------------------------------------------------------
-- Departments
-- ---------------------------------------------------------------------------

CREATE TABLE private.departments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL,

  name text NOT NULL,
  code text,

  parent_department_id uuid,
  branch_id uuid,

  -- Profile foreign key is deferred until private.user_profiles exists.
  head_user_id uuid,

  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT departments_name_nonblank_check
    CHECK (length(btrim(name)) > 0),

  CONSTRAINT departments_code_nonblank_check
    CHECK (code IS NULL OR length(btrim(code)) > 0),

  CONSTRAINT departments_not_own_parent_check
    CHECK (parent_department_id IS NULL OR parent_department_id <> id),

  CONSTRAINT departments_org_id_id_key
    UNIQUE (organization_id, id),

  CONSTRAINT departments_organization_fk
    FOREIGN KEY (organization_id)
    REFERENCES private.organizations (id)
    ON DELETE RESTRICT,

  -- The composite keys prevent cross-organization parent/branch references.
  CONSTRAINT departments_branch_same_organization_fk
    FOREIGN KEY (organization_id, branch_id)
    REFERENCES private.organization_branches (organization_id, id)
    ON DELETE RESTRICT,

  CONSTRAINT departments_parent_same_organization_fk
    FOREIGN KEY (organization_id, parent_department_id)
    REFERENCES private.departments (organization_id, id)
    ON DELETE RESTRICT
);

COMMENT ON TABLE private.departments IS
  'Organization departments with optional branch association and parent department.';
COMMENT ON COLUMN private.departments.parent_department_id IS
  'Supports a simple parent-child hierarchy. This migration prevents direct self-parenting; multi-level cycle prevention is deferred until hierarchy workflows are enabled.';
COMMENT ON COLUMN private.departments.head_user_id IS
  'References a user profile logically; add the foreign key after private.user_profiles is created and membership validation is available.';

-- ---------------------------------------------------------------------------
-- Teams
-- ---------------------------------------------------------------------------

CREATE TABLE private.teams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL,

  department_id uuid,

  name text NOT NULL,
  code text,

  -- Profile foreign key is deferred until private.user_profiles exists.
  manager_user_id uuid,

  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT teams_name_nonblank_check
    CHECK (length(btrim(name)) > 0),

  CONSTRAINT teams_code_nonblank_check
    CHECK (code IS NULL OR length(btrim(code)) > 0),

  CONSTRAINT teams_org_id_id_key
    UNIQUE (organization_id, id),

  CONSTRAINT teams_organization_fk
    FOREIGN KEY (organization_id)
    REFERENCES private.organizations (id)
    ON DELETE RESTRICT,

  CONSTRAINT teams_department_same_organization_fk
    FOREIGN KEY (organization_id, department_id)
    REFERENCES private.departments (organization_id, id)
    ON DELETE RESTRICT
);

COMMENT ON TABLE private.teams IS
  'Minimal organization team structure. Team membership and assignments are deferred.';
COMMENT ON COLUMN private.teams.manager_user_id IS
  'References a user profile logically; add the foreign key after private.user_profiles is created and membership validation is available.';

-- ---------------------------------------------------------------------------
-- Organization-scoped unique codes
-- Codes are optional. When present, uniqueness is case-insensitive and
-- whitespace-normalized within the owning organization.
-- ---------------------------------------------------------------------------

CREATE UNIQUE INDEX organization_branches_org_branch_code_uidx
  ON private.organization_branches (
    organization_id,
    lower(btrim(branch_code))
  )
  WHERE branch_code IS NOT NULL;

CREATE UNIQUE INDEX departments_org_code_uidx
  ON private.departments (
    organization_id,
    lower(btrim(code))
  )
  WHERE code IS NOT NULL;

CREATE UNIQUE INDEX teams_org_code_uidx
  ON private.teams (
    organization_id,
    lower(btrim(code))
  )
  WHERE code IS NOT NULL;

-- ---------------------------------------------------------------------------
-- Supporting indexes for foreign-key and organization-scoped lookups
-- ---------------------------------------------------------------------------



CREATE INDEX departments_organization_branch_idx
  ON private.departments (organization_id, branch_id);

CREATE INDEX departments_organization_parent_idx
  ON private.departments (organization_id, parent_department_id);


CREATE INDEX teams_organization_department_idx
  ON private.teams (organization_id, department_id);

-- Manager/head indexes are intentionally deferred until access patterns are
-- established and private.user_profiles exists.

-- ---------------------------------------------------------------------------
-- Explicit table privilege boundary
-- Keep these tables inaccessible to client-facing and service API roles.
-- The owning migration/database role retains ownership privileges.
-- ---------------------------------------------------------------------------

REVOKE ALL PRIVILEGES ON TABLE
  private.organizations,
  private.organization_branches,
  private.departments,
  private.teams
FROM PUBLIC, anon, authenticated, service_role;

COMMIT;

-- ---------------------------------------------------------------------------
-- Post-application verification (run separately after successful migration)
-- ---------------------------------------------------------------------------
--
-- 1. Confirm the four tables exist:
-- SELECT schemaname, tablename
-- FROM pg_tables
-- WHERE schemaname = 'private'
--   AND tablename IN (
--     'organizations',
--     'organization_branches',
--     'departments',
--     'teams'
--   )
-- ORDER BY tablename;
--
-- 2. Inspect constraints:
-- SELECT
--   conrelid::regclass AS table_name,
--   conname,
--   contype
-- FROM pg_constraint
-- WHERE connamespace = 'private'::regnamespace
-- ORDER BY conrelid::regclass::text, conname;
--
-- 3. Confirm no client-facing grants:
-- SELECT
--   table_name,
--   grantee,
--   privilege_type
-- FROM information_schema.role_table_grants
-- WHERE table_schema = 'private'
--   AND table_name IN (
--     'organizations',
--     'organization_branches',
--     'departments',
--     'teams'
--   )
--   AND grantee IN ('PUBLIC', 'anon', 'authenticated', 'service_role')
-- ORDER BY table_name, grantee, privilege_type;
-- Expected: zero rows.
