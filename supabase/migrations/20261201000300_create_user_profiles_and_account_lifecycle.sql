-- YCS Migration 0003
-- User profiles, account-type registry, account lifecycle and security events.
-- Prepared for review. Do not execute until separately authorized.

BEGIN;

DO $migration_guard$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_namespace
    WHERE nspname = 'private'
  ) THEN
    RAISE EXCEPTION 'Required schema private does not exist';
  END IF;
END;
$migration_guard$;

-- ---------------------------------------------------------------------------
-- 1. User profile: one application profile per Supabase Auth identity.
-- Supabase Auth remains authoritative for authentication contact details.
-- ON DELETE RESTRICT intentionally prevents Auth deletion while a profile exists;
-- closure/deletion must follow an approved retention and identity-deletion workflow.
-- ---------------------------------------------------------------------------

CREATE TABLE private.user_profiles (
  id UUID PRIMARY KEY
    REFERENCES auth.users (id) ON DELETE RESTRICT,
  display_name TEXT,
  first_name TEXT,
  last_name TEXT,
  email_normalized TEXT,
  mobile_e164 TEXT,
  preferred_locale TEXT,
  timezone TEXT,
  account_status TEXT NOT NULL DEFAULT 'pending_verification',
  email_verified_at TIMESTAMPTZ,
  mobile_verified_at TIMESTAMPTZ,
  last_seen_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT user_profiles_display_name_nonblank
    CHECK (display_name IS NULL OR length(btrim(display_name)) > 0),
  CONSTRAINT user_profiles_first_name_nonblank
    CHECK (first_name IS NULL OR length(btrim(first_name)) > 0),
  CONSTRAINT user_profiles_last_name_nonblank
    CHECK (last_name IS NULL OR length(btrim(last_name)) > 0),
  CONSTRAINT user_profiles_account_status_check
    CHECK (account_status IN (
      'pending_verification',
      'pending_review',
      'active',
      'restricted',
      'suspended',
      'closed',
      'deleted'
    )),
  CONSTRAINT user_profiles_locale_nonblank
    CHECK (preferred_locale IS NULL OR length(btrim(preferred_locale)) > 0),
  CONSTRAINT user_profiles_timezone_nonblank
    CHECK (timezone IS NULL OR length(btrim(timezone)) > 0)
);

CREATE UNIQUE INDEX user_profiles_email_normalized_uidx
  ON private.user_profiles (email_normalized)
  WHERE email_normalized IS NOT NULL;

CREATE INDEX user_profiles_account_status_idx
  ON private.user_profiles (account_status);

-- ---------------------------------------------------------------------------
-- 2. Controlled account-type registry.
-- Account type is classification only; it does not grant permissions.
-- ---------------------------------------------------------------------------

CREATE TABLE private.account_types (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  is_internal BOOLEAN NOT NULL DEFAULT false,
  is_enabled BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT account_types_code_nonblank
    CHECK (length(btrim(code)) > 0),
  CONSTRAINT account_types_name_nonblank
    CHECK (length(btrim(name)) > 0),
  CONSTRAINT account_types_code_unique UNIQUE (code)
);

INSERT INTO private.account_types (code, name, description, is_internal, is_enabled)
VALUES
  ('candidate', 'Candidate', 'Candidate account classification.', false, true),
  ('employer', 'Employer', 'Employer account classification.', false, true),
  ('corporate_client', 'Corporate Client', 'Corporate client account classification.', false, true),
  ('international_employer', 'International Employer', 'Future-gated international employer classification.', false, false),
  ('recruitment_partner', 'Recruitment Partner', 'Recruitment partner account classification.', false, true),
  ('training_institution', 'Training Institution', 'Training institution account classification.', false, true),
  ('ycs_staff', 'YCS Staff', 'Invite-only internal staff classification.', true, true),
  ('administrator', 'Administrator', 'Invite-only administrator classification.', true, true)
ON CONFLICT (code) DO NOTHING;

-- ---------------------------------------------------------------------------
-- 3. User/account-type relationship.
-- One row per user and account type; reactivation updates the existing row.
-- ---------------------------------------------------------------------------

CREATE TABLE private.user_account_types (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL
    REFERENCES private.user_profiles (id) ON DELETE RESTRICT,
  account_type_id UUID NOT NULL
    REFERENCES private.account_types (id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT user_account_types_status_check
    CHECK (status IN ('pending', 'active', 'suspended', 'closed')),
  CONSTRAINT user_account_types_user_type_unique
    UNIQUE (user_id, account_type_id)
);

CREATE INDEX user_account_types_user_status_idx
  ON private.user_account_types (user_id, status);

CREATE INDEX user_account_types_type_status_idx
  ON private.user_account_types (account_type_id, status);

-- Reject assignment of a disabled account type. This is a database integrity
-- guard; invitation-only and registration policy checks remain server-side.
CREATE FUNCTION private.enforce_enabled_account_type()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog
AS $function$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM private.account_types AS account_type
    WHERE account_type.id = NEW.account_type_id
      AND account_type.is_enabled = true
  ) THEN
    RAISE EXCEPTION 'Account type is missing or disabled'
      USING ERRCODE = '23514';
  END IF;

  RETURN NEW;
END;
$function$;

CREATE TRIGGER user_account_types_enabled_type_guard
BEFORE INSERT OR UPDATE OF account_type_id
ON private.user_account_types
FOR EACH ROW
EXECUTE FUNCTION private.enforce_enabled_account_type();

-- ---------------------------------------------------------------------------
-- 4. Account status history. Mutations and truncation are blocked by trigger.
-- Current status remains in user_profiles; this table records transitions.
-- ---------------------------------------------------------------------------

CREATE TABLE private.user_account_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL
    REFERENCES private.user_profiles (id) ON DELETE RESTRICT,
  previous_status TEXT,
  new_status TEXT NOT NULL,
  reason_code TEXT NOT NULL,
  reason_summary TEXT,
  changed_by UUID
    REFERENCES private.user_profiles (id) ON DELETE RESTRICT,
  changed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  request_id TEXT,
  CONSTRAINT user_account_status_history_previous_check
    CHECK (
      previous_status IS NULL OR previous_status IN (
        'pending_verification', 'pending_review', 'active', 'restricted',
        'suspended', 'closed', 'deleted'
      )
    ),
  CONSTRAINT user_account_status_history_new_check
    CHECK (new_status IN (
      'pending_verification', 'pending_review', 'active', 'restricted',
      'suspended', 'closed', 'deleted'
    )),
  CONSTRAINT user_account_status_history_reason_nonblank
    CHECK (length(btrim(reason_code)) > 0),
  CONSTRAINT user_account_status_history_summary_nonblank
    CHECK (reason_summary IS NULL OR length(btrim(reason_summary)) > 0),
  CONSTRAINT user_account_status_history_request_nonblank
    CHECK (request_id IS NULL OR length(btrim(request_id)) > 0)
);

CREATE INDEX user_account_status_history_user_changed_idx
  ON private.user_account_status_history (user_id, changed_at DESC);

-- Record the initial account state when a profile is created. This function
-- is SECURITY DEFINER so the profile-creation workflow does not need direct
-- INSERT privileges on the append-only history table.
CREATE FUNCTION private.record_initial_account_status()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, private
AS $function$
BEGIN
  INSERT INTO private.user_account_status_history (
    user_id,
    previous_status,
    new_status,
    reason_code,
    changed_by
  )
  VALUES (
    NEW.id,
    NULL,
    NEW.account_status,
    'account_created',
    NULL
  );

  RETURN NEW;
END;
$function$;

CREATE TRIGGER user_profiles_initial_status_history
AFTER INSERT
ON private.user_profiles
FOR EACH ROW
EXECUTE FUNCTION private.record_initial_account_status();

CREATE FUNCTION private.reject_append_only_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog
AS $function$
BEGIN
  RAISE EXCEPTION 'This table is append-only; UPDATE, DELETE and TRUNCATE are prohibited'
    USING ERRCODE = '55000';
END;
$function$;

CREATE TRIGGER user_account_status_history_no_row_mutation
BEFORE UPDATE OR DELETE
ON private.user_account_status_history
FOR EACH ROW
EXECUTE FUNCTION private.reject_append_only_mutation();

CREATE TRIGGER user_account_status_history_no_truncate
BEFORE TRUNCATE
ON private.user_account_status_history
FOR EACH STATEMENT
EXECUTE FUNCTION private.reject_append_only_mutation();

-- Direct account_status changes are rejected unless the update runs under
-- the user_profiles table-owner context. The SECURITY DEFINER transition
-- function below runs under that owner context. API roles receive no direct
-- table privileges, and the transition function is not granted to API roles
-- in this migration; a later reviewed migration may grant it narrowly.
CREATE FUNCTION private.guard_account_status_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog
AS $function$
DECLARE
  v_table_owner NAME;
BEGIN
  IF NEW.account_status IS DISTINCT FROM OLD.account_status THEN
    SELECT role_entry.rolname
    INTO v_table_owner
    FROM pg_class AS table_entry
    JOIN pg_roles AS role_entry
      ON role_entry.oid = table_entry.relowner
    WHERE table_entry.oid = TG_RELID;

    IF v_table_owner IS NULL OR current_user <> v_table_owner THEN
      RAISE EXCEPTION 'Account status must be changed through the controlled transition function'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  RETURN NEW;
END;
$function$;

CREATE TRIGGER user_profiles_account_status_guard
BEFORE UPDATE OF account_status
ON private.user_profiles
FOR EACH ROW
EXECUTE FUNCTION private.guard_account_status_update();

-- Atomic lifecycle transition: lock the profile, update current status and
-- append the matching history row in the same transaction. The function is
-- SECURITY DEFINER and owned by the migration/table owner. Execution remains
-- restricted to that owner until a later migration grants a trusted caller.
CREATE FUNCTION private.transition_user_account_status(
  p_user_id UUID,
  p_new_status TEXT,
  p_reason_code TEXT,
  p_reason_summary TEXT DEFAULT NULL,
  p_changed_by UUID DEFAULT NULL,
  p_request_id TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, private
AS $function$
DECLARE
  v_previous_status TEXT;
  v_history_id UUID;
BEGIN
  IF p_new_status IS NULL OR p_new_status NOT IN (
    'pending_verification', 'pending_review', 'active', 'restricted',
    'suspended', 'closed', 'deleted'
  ) THEN
    RAISE EXCEPTION 'Invalid account status'
      USING ERRCODE = '23514';
  END IF;

  IF p_reason_code IS NULL OR length(btrim(p_reason_code)) = 0 THEN
    RAISE EXCEPTION 'A nonblank reason code is required'
      USING ERRCODE = '23514';
  END IF;

  IF p_reason_summary IS NOT NULL AND length(btrim(p_reason_summary)) = 0 THEN
    RAISE EXCEPTION 'Reason summary must be NULL or nonblank'
      USING ERRCODE = '23514';
  END IF;

  IF p_request_id IS NOT NULL AND length(btrim(p_request_id)) = 0 THEN
    RAISE EXCEPTION 'Request ID must be NULL or nonblank'
      USING ERRCODE = '23514';
  END IF;

  SELECT profile.account_status
  INTO v_previous_status
  FROM private.user_profiles AS profile
  WHERE profile.id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'User profile does not exist'
      USING ERRCODE = 'P0002';
  END IF;

  IF v_previous_status = p_new_status THEN
    RAISE EXCEPTION 'Requested account status is already current'
      USING ERRCODE = '23514';
  END IF;

  UPDATE private.user_profiles
  SET account_status = p_new_status,
      updated_at = clock_timestamp()
  WHERE id = p_user_id;

  INSERT INTO private.user_account_status_history (
    user_id,
    previous_status,
    new_status,
    reason_code,
    reason_summary,
    changed_by,
    request_id
  )
  VALUES (
    p_user_id,
    v_previous_status,
    p_new_status,
    p_reason_code,
    p_reason_summary,
    p_changed_by,
    p_request_id
  )
  RETURNING id INTO v_history_id;

  RETURN v_history_id;
END;
$function$;

-- ---------------------------------------------------------------------------
-- 5. User-level verification cases. Each re-verification is a new record.
-- Organization verification remains a separate organization-level workflow.
-- ---------------------------------------------------------------------------

CREATE TABLE private.user_verification_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL
    REFERENCES private.user_profiles (id) ON DELETE RESTRICT,
  verification_type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'not_started',
  submitted_at TIMESTAMPTZ,
  reviewed_by UUID
    REFERENCES private.user_profiles (id) ON DELETE RESTRICT,
  reviewed_at TIMESTAMPTZ,
  decision_reason_code TEXT,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT user_verification_records_type_check
    CHECK (verification_type IN (
      'email', 'mobile', 'identity', 'documents', 'account_approval'
    )),
  CONSTRAINT user_verification_records_status_check
    CHECK (status IN (
      'not_started', 'pending', 'verified', 'rejected', 'expired', 'requires_update'
    )),
  CONSTRAINT user_verification_records_reason_nonblank
    CHECK (
      decision_reason_code IS NULL OR length(btrim(decision_reason_code)) > 0
    )
);

CREATE INDEX user_verification_records_user_type_created_idx
  ON private.user_verification_records (user_id, verification_type, created_at DESC);

CREATE INDEX user_verification_records_status_idx
  ON private.user_verification_records (status, created_at DESC);

-- ---------------------------------------------------------------------------
-- 6. Security event metadata. Do not store credentials or sensitive bodies.
-- ---------------------------------------------------------------------------

CREATE TABLE private.user_security_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID
    REFERENCES private.user_profiles (id) ON DELETE RESTRICT,
  event_type TEXT NOT NULL,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ip_hash_or_redacted TEXT,
  user_agent_summary TEXT,
  result TEXT,
  risk_level TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  CONSTRAINT user_security_events_event_type_nonblank
    CHECK (length(btrim(event_type)) > 0),
  CONSTRAINT user_security_events_metadata_object
    CHECK (jsonb_typeof(metadata) = 'object')
);

CREATE INDEX user_security_events_user_occurred_idx
  ON private.user_security_events (user_id, occurred_at DESC);

CREATE INDEX user_security_events_type_occurred_idx
  ON private.user_security_events (event_type, occurred_at DESC);

CREATE TRIGGER user_security_events_no_row_mutation
BEFORE UPDATE OR DELETE
ON private.user_security_events
FOR EACH ROW
EXECUTE FUNCTION private.reject_append_only_mutation();

CREATE TRIGGER user_security_events_no_truncate
BEFORE TRUNCATE
ON private.user_security_events
FOR EACH STATEMENT
EXECUTE FUNCTION private.reject_append_only_mutation();

-- ---------------------------------------------------------------------------
-- 7. Explicit privilege boundary.
-- No direct table or sequence access for API roles at this stage.
-- Future trusted server operations must receive narrowly scoped privileges
-- or use reviewed database functions in a later migration.
-- ---------------------------------------------------------------------------

REVOKE ALL PRIVILEGES ON TABLE
  private.user_profiles,
  private.account_types,
  private.user_account_types,
  private.user_account_status_history,
  private.user_verification_records,
  private.user_security_events
FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA private
FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION private.enforce_enabled_account_type()
FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION private.reject_append_only_mutation()
FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION private.record_initial_account_status()
FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION private.guard_account_status_update()
FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL PRIVILEGES ON FUNCTION private.transition_user_account_status(
  UUID, TEXT, TEXT, TEXT, UUID, TEXT
)
FROM PUBLIC, anon, authenticated, service_role;

COMMENT ON TABLE private.user_profiles IS
  'One application profile per Supabase Auth user. Auth remains authoritative for login identity and verification. Auth-user deletion is restricted while this profile exists; closure/deletion follows an approved retention workflow.';
COMMENT ON COLUMN private.user_profiles.id IS
  'Same identity as auth.users.id. ON DELETE RESTRICT prevents automatic Auth-user deletion while application records remain.';
COMMENT ON FUNCTION private.transition_user_account_status(
  UUID, TEXT, TEXT, TEXT, UUID, TEXT
) IS
  'Atomically changes account_status and appends account-status history. Execution is owner-only until a later reviewed grant. changed_by must be supplied only by a trusted server workflow.';
COMMENT ON FUNCTION private.record_initial_account_status() IS
  'Creates the initial append-only account-status history row when a profile is inserted.';
COMMENT ON TABLE private.account_types IS
  'Controlled account classifications. Account type does not grant authorization.';
COMMENT ON TABLE private.user_account_types IS
  'User-to-account-type relationship; one row per user and account type.';
COMMENT ON TABLE private.user_account_status_history IS
  'Append-only record of account lifecycle transitions.';
COMMENT ON TABLE private.user_verification_records IS
  'User-level verification cases; re-verification creates a new record.';
COMMENT ON TABLE private.user_security_events IS
  'Security event metadata only; never store credentials, raw tokens or sensitive request bodies.';

COMMIT;

-- ---------------------------------------------------------------------------
-- Post-application verification queries (run separately after execution).
-- ---------------------------------------------------------------------------
-- SELECT table_name
-- FROM information_schema.tables
-- WHERE table_schema = 'private'
--   AND table_name IN (
--     'user_profiles', 'account_types', 'user_account_types',
--     'user_account_status_history', 'user_verification_records',
--     'user_security_events'
--   )
-- ORDER BY table_name;
--
-- SELECT code, is_internal, is_enabled
-- FROM private.account_types
-- ORDER BY code;
--
-- SELECT c.relname AS table_name, count(*) AS constraint_count
-- FROM pg_constraint AS con
-- JOIN pg_class AS c ON c.oid = con.conrelid
-- JOIN pg_namespace AS n ON n.oid = c.relnamespace
-- WHERE n.nspname = 'private'
--   AND c.relname IN (
--     'user_profiles', 'account_types', 'user_account_types',
--     'user_account_status_history', 'user_verification_records',
--     'user_security_events'
--   )
-- GROUP BY c.relname
-- ORDER BY c.relname;
--
-- SELECT table_name, grantee, privilege_type
-- FROM information_schema.role_table_grants
-- WHERE table_schema = 'private'
--   AND table_name IN (
--     'user_profiles', 'account_types', 'user_account_types',
--     'user_account_status_history', 'user_verification_records',
--     'user_security_events'
--   )
--   AND grantee IN ('PUBLIC', 'anon', 'authenticated', 'service_role')
-- ORDER BY table_name, grantee, privilege_type;
--
-- SELECT trigger_name, event_manipulation, event_object_table
-- FROM information_schema.triggers
-- WHERE trigger_schema = 'private'
--   AND event_object_table IN (
--     'user_profiles', 'user_account_status_history', 'user_security_events'
--   )
-- ORDER BY event_object_table, trigger_name;
--
-- SELECT p.proname, p.prosecdef AS security_definer,
--        pg_get_userbyid(p.proowner) AS function_owner
-- FROM pg_proc AS p
-- JOIN pg_namespace AS n ON n.oid = p.pronamespace
-- WHERE n.nspname = 'private'
--   AND p.proname IN (
--     'record_initial_account_status', 'guard_account_status_update',
--     'transition_user_account_status'
--   )
-- ORDER BY p.proname;
