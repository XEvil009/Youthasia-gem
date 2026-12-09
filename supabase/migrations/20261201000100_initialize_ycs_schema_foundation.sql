-- YCS Migration 0001
-- Initialize private schema and restrictive default privileges.
-- Execution role: postgres
-- No application tables or RLS policies are created.

BEGIN;

-- 1. Create the internal schema.
CREATE SCHEMA IF NOT EXISTS private
  AUTHORIZATION postgres;

-- 2. Restrict schema access.
REVOKE ALL ON SCHEMA private FROM PUBLIC;
REVOKE ALL ON SCHEMA private
  FROM anon, authenticated, service_role;

-- 3. Restrict default table privileges for objects
--    subsequently created by postgres in private.
ALTER DEFAULT PRIVILEGES
  FOR ROLE postgres
  IN SCHEMA private
  REVOKE ALL ON TABLES FROM PUBLIC;

ALTER DEFAULT PRIVILEGES
  FOR ROLE postgres
  IN SCHEMA private
  REVOKE ALL ON TABLES
  FROM anon, authenticated, service_role;

-- 4. Restrict default sequence privileges.
ALTER DEFAULT PRIVILEGES
  FOR ROLE postgres
  IN SCHEMA private
  REVOKE ALL ON SEQUENCES FROM PUBLIC;

ALTER DEFAULT PRIVILEGES
  FOR ROLE postgres
  IN SCHEMA private
  REVOKE ALL ON SEQUENCES
  FROM anon, authenticated, service_role;

-- 5. Restrict default function execution privileges.
ALTER DEFAULT PRIVILEGES
  FOR ROLE postgres
  IN SCHEMA private
  REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;

ALTER DEFAULT PRIVILEGES
  FOR ROLE postgres
  IN SCHEMA private
  REVOKE EXECUTE ON FUNCTIONS
  FROM anon, authenticated, service_role;

COMMIT;
