-- YCS Migration 0012
-- P0 Security & Integrity Remediation:
-- 1. Fix unqualified correlated subquery column references in RLS policies from 20261215000100
--    (unqualified right-hand side caused PostgreSQL self-tautologies and ID mismatches).
-- 2. Restrict employer RLS on ycs_applications to Shortlisted / Interview Scheduled stages.
-- 3. Restrict employer RLS on ycs_documents to compliance_contract (plus shortlisted candidate CVs).
-- 4. Add token_version column on private.ycs_auth_accounts for immediate session revocation.
-- 5. Enforce single paid settlement per invoice at the PostgreSQL constraint level.

BEGIN;

-- ---------------------------------------------------------------------------
-- 1. Fix ycs_organizations self-read RLS policy (ycs_organizations.id)
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS ycs_organizations_member_select ON private.ycs_organizations;
CREATE POLICY ycs_organizations_member_select
  ON private.ycs_organizations
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM private.ycs_organization_memberships AS membership
      WHERE membership.organization_id = ycs_organizations.id
        AND membership.user_id = auth.uid()::text
        AND membership.status = 'active'
    )
  );

-- ---------------------------------------------------------------------------
-- 2. Fix employer tenant isolation RLS across 8 org-scoped tables (explicit table qualification)
-- ---------------------------------------------------------------------------
DO $fix_tenant_rls$
DECLARE
  tbl TEXT;
  scoped_tables TEXT[] := ARRAY[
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
          %I.organization_id IS NOT NULL
          AND (auth.jwt() -> 'app_metadata' ->> 'ycs_role') = 'employer'
          AND (auth.jwt() -> 'app_metadata' ->> 'account_status') = 'active'
          AND EXISTS (
            SELECT 1
            FROM private.ycs_organization_memberships AS membership
            JOIN private.ycs_organizations AS org
              ON org.id = membership.organization_id
            WHERE membership.organization_id = %I.organization_id
              AND membership.user_id = auth.uid()::text
              AND membership.status = 'active'
              AND org.status = 'active'
          )
        );
      $policy$,
      tbl,
      tbl,
      tbl
    );
  END LOOP;
END;
$fix_tenant_rls$;

-- ---------------------------------------------------------------------------
-- 3. Fix ycs_applications employer RLS (explicit qualification + shortlisted stage gate)
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS ycs_employer_org_member_select ON private.ycs_applications;
CREATE POLICY ycs_employer_org_member_select
  ON private.ycs_applications
  FOR SELECT TO authenticated
  USING (
    ycs_applications.organization_id IS NOT NULL
    AND ycs_applications.stage IN ('Shortlisted', 'Interview Scheduled')
    AND (auth.jwt() -> 'app_metadata' ->> 'ycs_role') = 'employer'
    AND (auth.jwt() -> 'app_metadata' ->> 'account_status') = 'active'
    AND EXISTS (
      SELECT 1
      FROM private.ycs_organization_memberships AS membership
      JOIN private.ycs_organizations AS org
        ON org.id = membership.organization_id
      WHERE membership.organization_id = ycs_applications.organization_id
        AND membership.user_id = auth.uid()::text
        AND membership.status = 'active'
        AND org.status = 'active'
    )
  );

-- ---------------------------------------------------------------------------
-- 4. Fix ycs_documents employer RLS (category = compliance_contract OR shortlisted candidate_cv)
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS ycs_documents_employer_org_select ON private.ycs_documents;
CREATE POLICY ycs_documents_employer_org_select
  ON private.ycs_documents
  FOR SELECT TO authenticated
  USING (
    (auth.jwt() -> 'app_metadata' ->> 'ycs_role') = 'employer'
    AND (auth.jwt() -> 'app_metadata' ->> 'account_status') = 'active'
    AND (
      (
        ycs_documents.category = 'compliance_contract'
        AND ycs_documents.organization_id IS NOT NULL
        AND EXISTS (
          SELECT 1
          FROM private.ycs_organization_memberships AS membership
          JOIN private.ycs_organizations AS org
            ON org.id = membership.organization_id
          WHERE membership.organization_id = ycs_documents.organization_id
            AND membership.user_id = auth.uid()::text
            AND membership.status = 'active'
            AND org.status = 'active'
        )
      )
      OR (
        ycs_documents.category = 'candidate_cv'
        AND EXISTS (
          SELECT 1
          FROM private.ycs_applications AS app
          JOIN private.ycs_organization_memberships AS membership
            ON membership.organization_id = app.organization_id
          JOIN private.ycs_organizations AS org
            ON org.id = membership.organization_id
          WHERE lower(app.candidate_email) = lower(ycs_documents.owner_email)
            AND app.organization_id IS NOT NULL
            AND app.stage IN ('Shortlisted', 'Interview Scheduled')
            AND membership.user_id = auth.uid()::text
            AND membership.status = 'active'
            AND org.status = 'active'
        )
      )
    )
  );

-- ---------------------------------------------------------------------------
-- 5. Fix ycs_notifications employer RLS (explicit outer table qualification)
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS ycs_notifications_employer_org_select ON private.ycs_notifications;
CREATE POLICY ycs_notifications_employer_org_select
  ON private.ycs_notifications
  FOR SELECT TO authenticated
  USING (
    ycs_notifications.recipient_role = 'employer'
    AND ycs_notifications.recipient_org_id IS NOT NULL
    AND (auth.jwt() -> 'app_metadata' ->> 'ycs_role') = 'employer'
    AND (auth.jwt() -> 'app_metadata' ->> 'account_status') = 'active'
    AND EXISTS (
      SELECT 1
      FROM private.ycs_organization_memberships AS membership
      JOIN private.ycs_organizations AS org
        ON org.id = membership.organization_id
      WHERE membership.organization_id = ycs_notifications.recipient_org_id
        AND membership.user_id = auth.uid()::text
        AND membership.status = 'active'
        AND org.status = 'active'
    )
  );

-- ---------------------------------------------------------------------------
-- 6. Session revocation token_version + payment single-settlement partial unique index
-- ---------------------------------------------------------------------------
ALTER TABLE private.ycs_auth_accounts
  ADD COLUMN IF NOT EXISTS token_version INTEGER NOT NULL DEFAULT 1;

CREATE UNIQUE INDEX IF NOT EXISTS ux_ycs_payment_events_paid_invoice
  ON private.ycs_payment_events (invoice_id)
  WHERE status = 'paid';

COMMIT;
