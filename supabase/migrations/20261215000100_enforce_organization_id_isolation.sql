-- YCS Migration 0009
-- Canonical organization_id tenant isolation and verified active memberships across
-- authentication accounts and all employer-scoped operational tables.

BEGIN;

CREATE TABLE IF NOT EXISTS private.ycs_organizations (
  id TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  legal_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending_review' CHECK (status IN ('pending_review', 'active', 'suspended')),
  verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('pending', 'verified', 'rejected')),
  created_by_user_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ycs_organizations_status_idx
  ON private.ycs_organizations (status);

CREATE TABLE IF NOT EXISTS private.ycs_organization_memberships (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES private.ycs_organizations (id) ON DELETE RESTRICT,
  user_id TEXT NOT NULL,
  member_role TEXT NOT NULL DEFAULT 'employer_admin' CHECK (member_role IN ('employer_admin', 'employer_member')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'suspended', 'removed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (organization_id, user_id)
);

CREATE INDEX IF NOT EXISTS ycs_org_memberships_user_idx
  ON private.ycs_organization_memberships (user_id, status);

CREATE INDEX IF NOT EXISTS ycs_org_memberships_org_idx
  ON private.ycs_organization_memberships (organization_id, status);

-- Canonical organization_id foreign/tenant columns across operational tables
ALTER TABLE private.ycs_auth_accounts
  ADD COLUMN IF NOT EXISTS organization_id TEXT NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS ycs_auth_accounts_org_idx
  ON private.ycs_auth_accounts (organization_id)
  WHERE organization_id <> '';

ALTER TABLE private.ycs_jobs
  ADD COLUMN IF NOT EXISTS organization_id TEXT;
CREATE INDEX IF NOT EXISTS ycs_jobs_org_id_idx
  ON private.ycs_jobs (organization_id)
  WHERE organization_id IS NOT NULL;

ALTER TABLE private.ycs_applications
  ADD COLUMN IF NOT EXISTS organization_id TEXT;
CREATE INDEX IF NOT EXISTS ycs_applications_org_id_idx
  ON private.ycs_applications (organization_id)
  WHERE organization_id IS NOT NULL;

ALTER TABLE private.ycs_interviews
  ADD COLUMN IF NOT EXISTS organization_id TEXT;
CREATE INDEX IF NOT EXISTS ycs_interviews_org_id_idx
  ON private.ycs_interviews (organization_id)
  WHERE organization_id IS NOT NULL;

ALTER TABLE private.ycs_employer_requirements
  ADD COLUMN IF NOT EXISTS organization_id TEXT;
CREATE INDEX IF NOT EXISTS ycs_employer_requirements_org_id_idx
  ON private.ycs_employer_requirements (organization_id)
  WHERE organization_id IS NOT NULL;

ALTER TABLE private.ycs_staffing_assignments
  ADD COLUMN IF NOT EXISTS organization_id TEXT;
CREATE INDEX IF NOT EXISTS ycs_staffing_assignments_org_id_idx
  ON private.ycs_staffing_assignments (organization_id)
  WHERE organization_id IS NOT NULL;

ALTER TABLE private.ycs_attendance_records
  ADD COLUMN IF NOT EXISTS organization_id TEXT;
CREATE INDEX IF NOT EXISTS ycs_attendance_records_org_id_idx
  ON private.ycs_attendance_records (organization_id)
  WHERE organization_id IS NOT NULL;

ALTER TABLE private.ycs_leave_requests
  ADD COLUMN IF NOT EXISTS organization_id TEXT;
CREATE INDEX IF NOT EXISTS ycs_leave_requests_org_id_idx
  ON private.ycs_leave_requests (organization_id)
  WHERE organization_id IS NOT NULL;

ALTER TABLE private.ycs_payroll_runs
  ADD COLUMN IF NOT EXISTS organization_id TEXT;
CREATE INDEX IF NOT EXISTS ycs_payroll_runs_org_id_idx
  ON private.ycs_payroll_runs (organization_id)
  WHERE organization_id IS NOT NULL;

ALTER TABLE private.ycs_invoices
  ADD COLUMN IF NOT EXISTS organization_id TEXT;
CREATE INDEX IF NOT EXISTS ycs_invoices_org_id_idx
  ON private.ycs_invoices (organization_id)
  WHERE organization_id IS NOT NULL;

ALTER TABLE private.ycs_payment_events
  ADD COLUMN IF NOT EXISTS organization_id TEXT;
CREATE INDEX IF NOT EXISTS ycs_payment_events_org_id_idx
  ON private.ycs_payment_events (organization_id)
  WHERE organization_id IS NOT NULL;

ALTER TABLE private.ycs_documents
  ADD COLUMN IF NOT EXISTS organization_id TEXT;
CREATE INDEX IF NOT EXISTS ycs_documents_org_id_idx
  ON private.ycs_documents (organization_id)
  WHERE organization_id IS NOT NULL;

ALTER TABLE private.ycs_notifications
  ADD COLUMN IF NOT EXISTS recipient_org_id TEXT;
CREATE INDEX IF NOT EXISTS ycs_notifications_org_id_idx
  ON private.ycs_notifications (recipient_org_id)
  WHERE recipient_org_id IS NOT NULL;

-- Strict RLS on new organization & membership tables
DO $org_rls$
DECLARE
  tbl TEXT;
  org_tables TEXT[] := ARRAY['ycs_organizations', 'ycs_organization_memberships'];
BEGIN
  FOREACH tbl IN ARRAY org_tables LOOP
    EXECUTE format('ALTER TABLE private.%I ENABLE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('ALTER TABLE private.%I FORCE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('REVOKE ALL ON private.%I FROM PUBLIC, anon;', tbl);
    EXECUTE format(
      'DROP POLICY IF EXISTS ycs_service_role_full_access ON private.%I; CREATE POLICY ycs_service_role_full_access ON private.%I FOR ALL TO service_role USING (true) WITH CHECK (true);',
      tbl,
      tbl
    );
  END LOOP;
END;
$org_rls$;

DROP POLICY IF EXISTS ycs_org_memberships_self_select ON private.ycs_organization_memberships;
CREATE POLICY ycs_org_memberships_self_select
  ON private.ycs_organization_memberships
  FOR SELECT TO authenticated
  USING (user_id = auth.uid()::text);

DROP POLICY IF EXISTS ycs_organizations_member_select ON private.ycs_organizations;
CREATE POLICY ycs_organizations_member_select
  ON private.ycs_organizations
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM private.ycs_organization_memberships m
      WHERE m.organization_id = id
        AND m.user_id = auth.uid()::text
        AND m.status = 'active'
    )
  );

-- Membership-based tenant isolation policies (strictly organization_id, never display name strings)
DO $tenant_rls_loop$
DECLARE
  tbl TEXT;
  scoped_tables TEXT[] := ARRAY[
    'ycs_applications',
    'ycs_interviews',
    'ycs_employer_requirements',
    'ycs_staffing_assignments',
    'ycs_attendance_records',
    'ycs_leave_requests',
    'ycs_payroll_runs',
    'ycs_invoices',
    'ycs_payment_events'
  ];
BEGIN
  FOREACH tbl IN ARRAY scoped_tables LOOP
    EXECUTE format(
      'DROP POLICY IF EXISTS ycs_employer_org_member_select ON private.%I;',
      tbl
    );
    EXECUTE format(
      $policy$
      CREATE POLICY ycs_employer_org_member_select
        ON private.%I
        FOR SELECT TO authenticated
        USING (
          organization_id IS NOT NULL
          AND (auth.jwt() -> 'app_metadata' ->> 'ycs_role') = 'employer'
          AND (auth.jwt() -> 'app_metadata' ->> 'account_status') = 'active'
          AND EXISTS (
            SELECT 1
            FROM private.ycs_organization_memberships m
            JOIN private.ycs_organizations o ON o.id = m.organization_id
            WHERE m.organization_id = organization_id
              AND m.user_id = auth.uid()::text
              AND m.status = 'active'
              AND o.status = 'active'
          )
        );
      $policy$,
      tbl
    );
  END LOOP;
END;
$tenant_rls_loop$;

DROP POLICY IF EXISTS ycs_documents_employer_org_select ON private.ycs_documents;
CREATE POLICY ycs_documents_employer_org_select
  ON private.ycs_documents
  FOR SELECT TO authenticated
  USING (
    organization_id IS NOT NULL
    AND (auth.jwt() -> 'app_metadata' ->> 'ycs_role') = 'employer'
    AND (auth.jwt() -> 'app_metadata' ->> 'account_status') = 'active'
    AND EXISTS (
      SELECT 1
      FROM private.ycs_organization_memberships m
      JOIN private.ycs_organizations o ON o.id = m.organization_id
      WHERE m.organization_id = organization_id
        AND m.user_id = auth.uid()::text
        AND m.status = 'active'
        AND o.status = 'active'
    )
  );

DROP POLICY IF EXISTS ycs_notifications_employer_org_select ON private.ycs_notifications;
CREATE POLICY ycs_notifications_employer_org_select
  ON private.ycs_notifications
  FOR SELECT TO authenticated
  USING (
    recipient_role = 'employer'
    AND recipient_org_id IS NOT NULL
    AND (auth.jwt() -> 'app_metadata' ->> 'ycs_role') = 'employer'
    AND (auth.jwt() -> 'app_metadata' ->> 'account_status') = 'active'
    AND EXISTS (
      SELECT 1
      FROM private.ycs_organization_memberships m
      JOIN private.ycs_organizations o ON o.id = m.organization_id
      WHERE m.organization_id = recipient_org_id
        AND m.user_id = auth.uid()::text
        AND m.status = 'active'
        AND o.status = 'active'
    )
  );

COMMIT;
