-- YCS Migration 0008
-- Persistent authentication accounts, single-use staff invitations, sliding-window rate limits,
-- and identity-bound application ownership across multi-instance Worker isolates.

BEGIN;

CREATE TABLE IF NOT EXISTS private.ycs_auth_accounts (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  organization_name TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL CHECK (role IN ('candidate', 'employer', 'staff', 'admin')),
  account_status TEXT NOT NULL CHECK (
    account_status IN ('active', 'pending_verification', 'pending_review', 'suspended')
  ),
  email_verified BOOLEAN NOT NULL DEFAULT false,
  password_hash TEXT NOT NULL,
  verification_code_hash TEXT,
  verification_expires_at TIMESTAMPTZ,
  verification_attempts INTEGER NOT NULL DEFAULT 0 CHECK (verification_attempts >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ycs_auth_accounts_email_idx
  ON private.ycs_auth_accounts (lower(email));

CREATE INDEX IF NOT EXISTS ycs_auth_accounts_role_idx
  ON private.ycs_auth_accounts (role);

CREATE TABLE IF NOT EXISTS private.ycs_staff_invitations (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'staff' CHECK (role = 'staff'),
  organization_name TEXT NOT NULL DEFAULT 'Youthasia Consultancy Services',
  token_hash TEXT NOT NULL UNIQUE,
  created_by_email TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  consumed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS private.ycs_auth_rate_limits (
  scope_key TEXT PRIMARY KEY,
  attempt_count INTEGER NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
  window_started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  locked_until TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE private.ycs_applications
  ADD COLUMN IF NOT EXISTS candidate_user_id TEXT;

CREATE INDEX IF NOT EXISTS ycs_applications_candidate_user_idx
  ON private.ycs_applications (candidate_user_id)
  WHERE candidate_user_id IS NOT NULL;

DO $auth_rls_loop$
DECLARE
  tbl TEXT;
  auth_tables TEXT[] := ARRAY[
    'ycs_auth_accounts',
    'ycs_staff_invitations',
    'ycs_auth_rate_limits'
  ];
BEGIN
  FOREACH tbl IN ARRAY auth_tables LOOP
    EXECUTE format('ALTER TABLE private.%I ENABLE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('ALTER TABLE private.%I FORCE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('REVOKE ALL ON private.%I FROM PUBLIC, anon, authenticated;', tbl);
    EXECUTE format(
      'DROP POLICY IF EXISTS ycs_service_role_full_access ON private.%I; CREATE POLICY ycs_service_role_full_access ON private.%I FOR ALL TO service_role USING (true) WITH CHECK (true);',
      tbl,
      tbl
    );
  END LOOP;
END;
$auth_rls_loop$;

COMMIT;
