-- YCS M3-B4: restricted account-context read function.
-- Creates dedicated NOLOGIN owner and executor roles.
-- Does not configure or grant access to any runtime login role.

BEGIN;

-- Never overwrite an existing function or modify pre-existing roles.
DO $preflight$
BEGIN
  IF pg_catalog.to_regprocedure(
    'private.get_account_context(uuid)'
  ) IS NOT NULL THEN
    RAISE EXCEPTION
      'private.get_account_context(uuid) already exists; refusing replacement';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM pg_catalog.pg_roles
    WHERE rolname IN (
      'ycs_account_context_owner',
      'ycs_account_context_executor'
    )
  ) THEN
    RAISE EXCEPTION
      'A YCS account-context role already exists; refusing to modify it';
  END IF;
END;
$preflight$;

CREATE ROLE ycs_account_context_owner
  NOLOGIN NOINHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE
  NOREPLICATION NOBYPASSRLS;

CREATE ROLE ycs_account_context_executor
  NOLOGIN NOINHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE
  NOREPLICATION NOBYPASSRLS;

GRANT USAGE ON SCHEMA private
  TO ycs_account_context_owner, ycs_account_context_executor;

GRANT SELECT ON TABLE
  private.user_profiles,
  private.account_types,
  private.user_account_types,
  private.user_verification_records
TO ycs_account_context_owner;

-- Temporary privilege required for function ownership transfer.
GRANT CREATE ON SCHEMA private TO ycs_account_context_owner;

CREATE FUNCTION private.get_account_context(p_user_id uuid)
RETURNS TABLE (
  user_id uuid,
  profile jsonb,
  account_types jsonb,
  memberships jsonb,
  verification jsonb
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO pg_catalog, private
AS $function$
BEGIN
  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'User ID is required'
      USING ERRCODE = '22023';
  END IF;

  RETURN QUERY
  SELECT
    p_user_id,

    CASE
      WHEN profile_row.id IS NULL THEN NULL::jsonb
      ELSE pg_catalog.jsonb_build_object(
        'id', profile_row.id,
        'account_status', profile_row.account_status
      )
    END,

    CASE
      WHEN profile_row.id IS NULL THEN '[]'::jsonb
      ELSE COALESCE(
        (
          SELECT pg_catalog.jsonb_agg(
            pg_catalog.jsonb_build_object(
              'code', account_type.code
            )
            ORDER BY account_type.code
          )
          FROM private.user_account_types AS assignment
          JOIN private.account_types AS account_type
            ON account_type.id = assignment.account_type_id
          WHERE assignment.user_id = p_user_id
            AND assignment.status = 'active'
            AND account_type.is_enabled = true
        ),
        '[]'::jsonb
      )
    END,

    -- Memberships remain empty until the membership read contract
    -- is implemented and Migration 0004 is reconciled/deployed.
    '[]'::jsonb,

    CASE
      WHEN profile_row.id IS NULL THEN '[]'::jsonb
      ELSE COALESCE(
        (
          SELECT pg_catalog.jsonb_agg(
            pg_catalog.jsonb_build_object(
              'type', verification_record.verification_type,
              'status', verification_record.status
            )
            ORDER BY
              verification_record.verification_type,
              verification_record.status
          )
          FROM private.user_verification_records AS verification_record
          WHERE verification_record.user_id = p_user_id
        ),
        '[]'::jsonb
      )
    END

  FROM (SELECT p_user_id AS requested_user_id) AS requested
  LEFT JOIN private.user_profiles AS profile_row
    ON profile_row.id = requested.requested_user_id;
END;
$function$;

ALTER FUNCTION private.get_account_context(uuid)
  OWNER TO ycs_account_context_owner;

REVOKE CREATE ON SCHEMA private
  FROM ycs_account_context_owner;

-- Remove PostgreSQL's default PUBLIC function execution privilege.
REVOKE ALL PRIVILEGES
  ON FUNCTION private.get_account_context(uuid)
  FROM PUBLIC;

-- Supabase roles are not necessarily present in a local PostgreSQL cluster.
DO $revokes$
DECLARE
  role_name text;
BEGIN
  FOREACH role_name IN ARRAY ARRAY[
    'anon',
    'authenticated',
    'service_role'
  ]
  LOOP
    IF EXISTS (
      SELECT 1
      FROM pg_catalog.pg_roles
      WHERE rolname = role_name
    ) THEN
      EXECUTE pg_catalog.format(
        'REVOKE ALL PRIVILEGES ON FUNCTION private.get_account_context(uuid) FROM %I',
        role_name
      );
    END IF;
  END LOOP;
END;
$revokes$;

GRANT EXECUTE
  ON FUNCTION private.get_account_context(uuid)
  TO ycs_account_context_executor;

COMMENT ON FUNCTION private.get_account_context(uuid) IS
  'Returns minimal account context for a user ID verified by the trusted server layer. Does not grant permissions or expose verification evidence.';

COMMIT;
