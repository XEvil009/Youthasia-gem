-- YCS Migration 0004
-- Organization membership, membership lifecycle history, and manager/head integrity.
--
-- Proposed artifact for review only.
-- DO NOT EXECUTE until the complete SQL, deployment preflight, and approval are complete.
--
-- Prerequisites:
--   private.user_profiles
--   private.organizations
--   private.organization_branches
--   private.departments
--   private.teams
--   private.reject_append_only_mutation()
--
-- Design decisions:
--   * One membership row per (organization_id, user_id), including removed memberships.
--   * Rejoining reactivates the existing membership row; history is retained.
--   * Membership history is append-only.
--   * Internal staff authorization remains in centralized RBAC.
--   * Client workforce deployment belongs to the future Staffing module.
--   * Membership, role, permission, and scope remain distinct.
--   * All objects remain in private; no application-role grants are introduced.
--
-- Important:
--   Existing non-null manager/head references are deliberately not auto-migrated.
--   If any exist, this migration stops so that valid organization memberships can
--   be created and reconciled explicitly before adding manager-membership constraints.
--
-- Owner-only transition function:
--   p_changed_by is an attribution value, not proof of authorization.
--   The function remains inaccessible to application roles until a trusted
--   server-side authorization path validates the actor and is separately approved.

BEGIN;

DO $migration_guard$
BEGIN
  IF to_regnamespace('private') IS NULL
     OR to_regclass('private.user_profiles') IS NULL
     OR to_regclass('private.organizations') IS NULL
     OR to_regclass('private.organization_branches') IS NULL
     OR to_regclass('private.departments') IS NULL
     OR to_regclass('private.teams') IS NULL
     OR to_regprocedure('private.reject_append_only_mutation()') IS NULL
  THEN
    RAISE EXCEPTION
      'Migration 0004 prerequisites are missing; verify Phase 1.3-G through 1.3-K objects';
  END IF;

  IF to_regclass('private.organization_members') IS NOT NULL
     OR to_regclass('private.organization_member_status_history') IS NOT NULL
  THEN
    RAISE EXCEPTION
      'Migration 0004 target table already exists; stop and inspect schema before proceeding';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM private.organization_branches
    WHERE manager_user_id IS NOT NULL
  ) OR EXISTS (
    SELECT 1
    FROM private.departments
    WHERE head_user_id IS NOT NULL
  ) OR EXISTS (
    SELECT 1
    FROM private.teams
    WHERE manager_user_id IS NOT NULL
  )
  THEN
    RAISE EXCEPTION
      'Existing manager/head references require explicit membership reconciliation before Migration 0004';
  END IF;
END;
$migration_guard$;

-- ---------------------------------------------------------------------------
-- 1. Organization membership
-- ---------------------------------------------------------------------------

CREATE TABLE private.organization_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  organization_id UUID NOT NULL,
  user_id UUID NOT NULL,

  membership_status TEXT NOT NULL DEFAULT 'active',

  invited_by UUID,
  approved_by UUID,

  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  left_at TIMESTAMPTZ,

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT organization_members_status_check
    CHECK (membership_status IN ('active', 'suspended', 'removed')),

  CONSTRAINT organization_members_org_user_unique
    UNIQUE (organization_id, user_id),

  CONSTRAINT organization_members_org_fk
    FOREIGN KEY (organization_id)
    REFERENCES private.organizations (id)
    ON DELETE RESTRICT,

  CONSTRAINT organization_members_user_fk
    FOREIGN KEY (user_id)
    REFERENCES private.user_profiles (id)
    ON DELETE RESTRICT,

  CONSTRAINT organization_members_invited_by_fk
    FOREIGN KEY (invited_by)
    REFERENCES private.user_profiles (id)
    ON DELETE RESTRICT,

  CONSTRAINT organization_members_approved_by_fk
    FOREIGN KEY (approved_by)
    REFERENCES private.user_profiles (id)
    ON DELETE RESTRICT,

  CONSTRAINT organization_members_left_at_check
    CHECK (
      (membership_status IN ('active', 'suspended') AND left_at IS NULL)
      OR
      (membership_status = 'removed' AND left_at IS NOT NULL)
    ),

  CONSTRAINT organization_members_date_order_check
    CHECK (left_at IS NULL OR left_at >= joined_at)
);

CREATE INDEX organization_members_user_status_idx
  ON private.organization_members (user_id, membership_status);

CREATE INDEX organization_members_org_status_idx
  ON private.organization_members (organization_id, membership_status);

-- ---------------------------------------------------------------------------
-- 2. Append-only organization membership status history
-- ---------------------------------------------------------------------------

CREATE TABLE private.organization_member_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  membership_id UUID NOT NULL,

  previous_status TEXT,
  new_status TEXT NOT NULL,

  reason_code TEXT NOT NULL,
  reason_summary TEXT,

  changed_by UUID,
  changed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  request_id UUID,

  CONSTRAINT organization_member_status_history_membership_fk
    FOREIGN KEY (membership_id)
    REFERENCES private.organization_members (id)
    ON DELETE RESTRICT,

  CONSTRAINT organization_member_status_history_previous_status_check
    CHECK (
      previous_status IS NULL
      OR previous_status IN ('active', 'suspended', 'removed')
    ),

  CONSTRAINT organization_member_status_history_new_status_check
    CHECK (new_status IN ('active', 'suspended', 'removed')),

  CONSTRAINT organization_member_status_history_reason_code_check
    CHECK (length(btrim(reason_code)) > 0),

  CONSTRAINT organization_member_status_history_changed_by_fk
    FOREIGN KEY (changed_by)
    REFERENCES private.user_profiles (id)
    ON DELETE RESTRICT
);

CREATE INDEX organization_member_status_history_membership_changed_idx
  ON private.organization_member_status_history (membership_id, changed_at DESC);

-- ---------------------------------------------------------------------------
-- 3. Manager/head profile and active-membership integrity
-- ---------------------------------------------------------------------------

ALTER TABLE private.organization_branches
  ADD CONSTRAINT organization_branches_manager_user_fk
  FOREIGN KEY (manager_user_id)
  REFERENCES private.user_profiles (id)
  ON DELETE RESTRICT;

ALTER TABLE private.organization_branches
  ADD CONSTRAINT organization_branches_manager_membership_fk
  FOREIGN KEY (organization_id, manager_user_id)
  REFERENCES private.organization_members (organization_id, user_id)
  ON DELETE RESTRICT;

ALTER TABLE private.departments
  ADD CONSTRAINT departments_head_user_fk
  FOREIGN KEY (head_user_id)
  REFERENCES private.user_profiles (id)
  ON DELETE RESTRICT;

ALTER TABLE private.departments
  ADD CONSTRAINT departments_head_membership_fk
  FOREIGN KEY (organization_id, head_user_id)
  REFERENCES private.organization_members (organization_id, user_id)
  ON DELETE RESTRICT;

ALTER TABLE private.teams
  ADD CONSTRAINT teams_manager_user_fk
  FOREIGN KEY (manager_user_id)
  REFERENCES private.user_profiles (id)
  ON DELETE RESTRICT;

ALTER TABLE private.teams
  ADD CONSTRAINT teams_manager_membership_fk
  FOREIGN KEY (organization_id, manager_user_id)
  REFERENCES private.organization_members (organization_id, user_id)
  ON DELETE RESTRICT;

CREATE FUNCTION private.enforce_active_organization_manager_membership()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog, private
AS $function$
DECLARE
  v_user_id UUID;
  v_membership_status TEXT;
BEGIN
  IF TG_TABLE_NAME = 'departments' THEN
    v_user_id := NEW.head_user_id;
  ELSE
    v_user_id := NEW.manager_user_id;
  END IF;

  IF v_user_id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT om.membership_status
    INTO v_membership_status
  FROM private.organization_members AS om
  WHERE om.organization_id = NEW.organization_id
    AND om.user_id = v_user_id
  FOR SHARE;

  IF NOT FOUND OR v_membership_status <> 'active' THEN
    RAISE EXCEPTION
      'Manager/head must have an active membership in the same organization'
      USING ERRCODE = '23514';
  END IF;

  RETURN NEW;
END;
$function$;

CREATE TRIGGER organization_branches_manager_membership_guard
  BEFORE INSERT OR UPDATE ON private.organization_branches
  FOR EACH ROW
  EXECUTE FUNCTION private.enforce_active_organization_manager_membership();

CREATE TRIGGER departments_head_membership_guard
  BEFORE INSERT OR UPDATE ON private.departments
  FOR EACH ROW
  EXECUTE FUNCTION private.enforce_active_organization_manager_membership();

CREATE TRIGGER teams_manager_membership_guard
  BEFORE INSERT OR UPDATE ON private.teams
  FOR EACH ROW
  EXECUTE FUNCTION private.enforce_active_organization_manager_membership();

-- ---------------------------------------------------------------------------
-- 4. Initial membership history and controlled status transitions
-- ---------------------------------------------------------------------------

CREATE FUNCTION private.record_initial_organization_membership_status()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, private
AS $function$
BEGIN
  INSERT INTO private.organization_member_status_history (
    membership_id,
    previous_status,
    new_status,
    reason_code,
    reason_summary,
    changed_by,
    changed_at
  )
  VALUES (
    NEW.id,
    NULL,
    NEW.membership_status,
    'membership_created',
    'Initial membership status',
    COALESCE(NEW.approved_by, NEW.invited_by),
    clock_timestamp()
  );

  RETURN NEW;
END;
$function$;

CREATE TRIGGER organization_members_initial_status_history
  AFTER INSERT ON private.organization_members
  FOR EACH ROW
  EXECUTE FUNCTION private.record_initial_organization_membership_status();

CREATE FUNCTION private.guard_organization_membership_status_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog, private
AS $function$
DECLARE
  v_table_owner TEXT;
BEGIN
  IF NEW.membership_status IS DISTINCT FROM OLD.membership_status THEN
    SELECT pg_get_userbyid(c.relowner)
      INTO v_table_owner
    FROM pg_class AS c
    JOIN pg_namespace AS n ON n.oid = c.relnamespace
    WHERE n.nspname = 'private'
      AND c.relname = 'organization_members'
      AND c.relkind = 'r';

    IF v_table_owner IS NULL OR current_user <> v_table_owner THEN
      RAISE EXCEPTION
        'Organization membership status can only change through the controlled transition function'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  RETURN NEW;
END;
$function$;

CREATE TRIGGER organization_members_status_update_guard
  BEFORE UPDATE OF membership_status ON private.organization_members
  FOR EACH ROW
  EXECUTE FUNCTION private.guard_organization_membership_status_update();

CREATE FUNCTION private.transition_organization_membership(
  p_membership_id UUID,
  p_new_status TEXT,
  p_reason_code TEXT,
  p_reason_summary TEXT,
  p_changed_by UUID,
  p_request_id UUID DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, private
AS $function$
DECLARE
  v_membership private.organization_members%ROWTYPE;
  v_history_id UUID;
  v_now TIMESTAMPTZ := clock_timestamp();
BEGIN
  IF p_new_status IS NULL OR p_new_status NOT IN ('active', 'suspended', 'removed') THEN
    RAISE EXCEPTION 'Unsupported membership status: %', p_new_status
      USING ERRCODE = '22023';
  END IF;

  IF p_reason_code IS NULL OR length(btrim(p_reason_code)) = 0 THEN
    RAISE EXCEPTION 'A non-empty reason code is required'
      USING ERRCODE = '22023';
  END IF;

  SELECT *
    INTO v_membership
  FROM private.organization_members
  WHERE id = p_membership_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Organization membership not found'
      USING ERRCODE = 'P0002';
  END IF;

  IF v_membership.membership_status = p_new_status THEN
    RAISE EXCEPTION 'Membership already has status %', p_new_status
      USING ERRCODE = '22023';
  END IF;

  IF NOT (
    (v_membership.membership_status = 'active'
      AND p_new_status IN ('suspended', 'removed'))
    OR
    (v_membership.membership_status = 'suspended'
      AND p_new_status IN ('active', 'removed'))
    OR
    (v_membership.membership_status = 'removed'
      AND p_new_status = 'active')
  ) THEN
    RAISE EXCEPTION
      'Invalid membership transition: % -> %',
      v_membership.membership_status,
      p_new_status
      USING ERRCODE = '23514';
  END IF;

  IF p_new_status <> 'active' THEN
    IF EXISTS (
      SELECT 1
      FROM private.organization_branches
      WHERE organization_id = v_membership.organization_id
        AND manager_user_id = v_membership.user_id
    ) OR EXISTS (
      SELECT 1
      FROM private.departments
      WHERE organization_id = v_membership.organization_id
        AND head_user_id = v_membership.user_id
    ) OR EXISTS (
      SELECT 1
      FROM private.teams
      WHERE organization_id = v_membership.organization_id
        AND manager_user_id = v_membership.user_id
    ) THEN
      RAISE EXCEPTION
        'Reassign manager/head responsibilities before suspending or removing this membership'
        USING ERRCODE = '23514';
    END IF;
  END IF;

  UPDATE private.organization_members
  SET
    membership_status = p_new_status,
    joined_at = CASE
      WHEN p_new_status = 'active'
        AND v_membership.membership_status = 'removed'
      THEN v_now
      ELSE joined_at
    END,
    left_at = CASE
      WHEN p_new_status = 'removed' THEN v_now
      ELSE NULL
    END,
    updated_at = v_now
  WHERE id = p_membership_id;

  INSERT INTO private.organization_member_status_history (
    membership_id,
    previous_status,
    new_status,
    reason_code,
    reason_summary,
    changed_by,
    changed_at,
    request_id
  )
  VALUES (
    p_membership_id,
    v_membership.membership_status,
    p_new_status,
    btrim(p_reason_code),
    NULLIF(btrim(p_reason_summary), ''),
    p_changed_by,
    v_now,
    p_request_id
  )
  RETURNING id INTO v_history_id;

  RETURN v_history_id;
END;
$function$;

-- Append-only membership history. Reuses the previously reviewed guard function.
CREATE TRIGGER organization_member_status_history_no_row_mutation
  BEFORE UPDATE OR DELETE ON private.organization_member_status_history
  FOR EACH ROW
  EXECUTE FUNCTION private.reject_append_only_mutation();

CREATE TRIGGER organization_member_status_history_no_truncate
  BEFORE TRUNCATE ON private.organization_member_status_history
  FOR EACH STATEMENT
  EXECUTE FUNCTION private.reject_append_only_mutation();

-- ---------------------------------------------------------------------------
-- 5. Explicit privilege boundary
-- ---------------------------------------------------------------------------

REVOKE ALL ON TABLE
  private.organization_members,
  private.organization_member_status_history
FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL ON FUNCTION
  private.enforce_active_organization_manager_membership(),
  private.record_initial_organization_membership_status(),
  private.guard_organization_membership_status_update(),
  private.transition_organization_membership(UUID, TEXT, TEXT, TEXT, UUID, UUID)
FROM PUBLIC, anon, authenticated, service_role;

COMMENT ON TABLE private.organization_members IS
  'Canonical user-to-organization membership. One row per organization/user; rejoining reactivates the same row. Membership does not itself grant permissions.';

COMMENT ON TABLE private.organization_member_status_history IS
  'Append-only history of organization membership status transitions.';


COMMENT ON FUNCTION private.transition_organization_membership(UUID, TEXT, TEXT, TEXT, UUID, UUID) IS
  'Owner-only membership transition function. Caller-supplied changed_by is attribution only and must not be treated as authorization. Do not grant to application roles until trusted actor validation is implemented and separately approved.';

COMMENT ON FUNCTION private.enforce_active_organization_manager_membership() IS
  'Ensures branch managers, department heads, and team managers have active membership in the same organization.';

-- ---------------------------------------------------------------------------
-- 6. Post-application verification queries (run separately after approval)
-- ---------------------------------------------------------------------------
--
-- SELECT tablename, tableowner
-- FROM pg_tables
-- WHERE schemaname = 'private'
--   AND tablename IN (
--     'organization_members',
--     'organization_member_status_history'
--   )
-- ORDER BY tablename;
--
-- SELECT conrelid::regclass AS table_name, conname, contype
-- FROM pg_constraint
-- WHERE connamespace = 'private'::regnamespace
--   AND conrelid::regclass::text IN (
--     'private.organization_members',
--     'private.organization_member_status_history',
--     'private.organization_branches',
--     'private.departments',
--     'private.teams'
--   )
-- ORDER BY 1, 2;
--
-- SELECT event_object_table, trigger_name, action_timing, event_manipulation
-- FROM information_schema.triggers
-- WHERE trigger_schema = 'private'
--   AND event_object_table IN (
--     'organization_members',
--     'organization_member_status_history',
--     'organization_branches',
--     'departments',
--     'teams'
--   )
-- ORDER BY event_object_table, trigger_name;
--
-- SELECT
--   p.proname,
--   pg_get_userbyid(p.proowner) AS owner,
--   p.prosecdef,
--   p.proconfig
-- FROM pg_proc AS p
-- JOIN pg_namespace AS n ON n.oid = p.pronamespace
-- WHERE n.nspname = 'private'
--   AND p.proname IN (
--     'enforce_active_organization_manager_membership',
--     'record_initial_organization_membership_status',
--     'guard_organization_membership_status_update',
--     'transition_organization_membership'
--   )
-- ORDER BY p.proname;
--
-- SELECT table_name, grantee, privilege_type
-- FROM information_schema.role_table_grants
-- WHERE table_schema = 'private'
--   AND table_name IN (
--     'organization_members',
--     'organization_member_status_history'
--   )
--   AND grantee IN ('PUBLIC', 'anon', 'authenticated', 'service_role');
--
-- Expected final privilege query result: zero rows.

COMMIT;
