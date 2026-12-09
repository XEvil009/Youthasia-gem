-- YCS M3-B4 rollback.
-- Run only after confirming no runtime login role depends on these roles.
-- No CASCADE is used. External dependencies cause rollback to fail safely.

BEGIN;

DO $preflight$
DECLARE
  function_owner text;
BEGIN
  IF pg_catalog.to_regprocedure(
    'private.get_account_context(uuid)'
  ) IS NOT NULL THEN
    SELECT pg_catalog.pg_get_userbyid(p.proowner)
      INTO function_owner
    FROM pg_catalog.pg_proc AS p
    WHERE p.oid = pg_catalog.to_regprocedure(
      'private.get_account_context(uuid)'
    );

    IF function_owner IS DISTINCT FROM 'ycs_account_context_owner' THEN
      RAISE EXCEPTION
        'Unexpected account-context function owner: %',
        function_owner;
    END IF;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_catalog.pg_roles
    WHERE rolname = 'ycs_account_context_owner'
  ) OR NOT EXISTS (
    SELECT 1 FROM pg_catalog.pg_roles
    WHERE rolname = 'ycs_account_context_executor'
  ) THEN
    RAISE EXCEPTION
      'Expected YCS account-context roles are missing; inspect manually';
  END IF;
END;
$preflight$;

DROP FUNCTION IF EXISTS private.get_account_context(uuid);

REVOKE SELECT ON TABLE
  private.user_profiles,
  private.account_types,
  private.user_account_types,
  private.user_verification_records
FROM ycs_account_context_owner;

REVOKE USAGE ON SCHEMA private
  FROM ycs_account_context_owner, ycs_account_context_executor;

DROP ROLE ycs_account_context_executor;
DROP ROLE ycs_account_context_owner;

COMMIT;
