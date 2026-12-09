-- YCS M3-B4 post-migration verification (read-only).

SELECT
  rolname,
  rolcanlogin,
  rolsuper,
  rolcreaterole,
  rolcreatedb,
  rolbypassrls,
  rolinherit
FROM pg_catalog.pg_roles
WHERE rolname IN (
  'ycs_account_context_owner',
  'ycs_account_context_executor'
)
ORDER BY rolname;

SELECT
  p.oid::regprocedure AS function_name,
  pg_get_userbyid(p.proowner) AS owner,
  p.prosecdef AS security_definer,
  p.provolatile AS volatility,
  p.proconfig AS function_settings
FROM pg_catalog.pg_proc AS p
JOIN pg_catalog.pg_namespace AS n ON n.oid = p.pronamespace
WHERE n.nspname = 'private'
  AND p.proname = 'get_account_context';

SELECT
  CASE WHEN acl.grantee = 0 THEN 'PUBLIC' ELSE r.rolname END AS grantee,
  acl.privilege_type,
  acl.is_grantable
FROM pg_catalog.pg_proc AS p
JOIN pg_catalog.pg_namespace AS n ON n.oid = p.pronamespace
CROSS JOIN LATERAL pg_catalog.aclexplode(
  COALESCE(p.proacl, pg_catalog.acldefault('f', p.proowner))
) AS acl
LEFT JOIN pg_catalog.pg_roles AS r ON r.oid = acl.grantee
WHERE n.nspname = 'private'
  AND p.proname = 'get_account_context'
ORDER BY grantee, acl.privilege_type;

SELECT
  c.relname AS table_name,
  CASE WHEN acl.grantee = 0 THEN 'PUBLIC' ELSE r.rolname END AS grantee,
  acl.privilege_type
FROM pg_catalog.pg_class AS c
JOIN pg_catalog.pg_namespace AS n ON n.oid = c.relnamespace
CROSS JOIN LATERAL pg_catalog.aclexplode(
  COALESCE(c.relacl, pg_catalog.acldefault('r', c.relowner))
) AS acl
LEFT JOIN pg_catalog.pg_roles AS r ON r.oid = acl.grantee
WHERE n.nspname = 'private'
  AND c.relname IN (
    'user_profiles',
    'account_types',
    'user_account_types',
    'user_verification_records'
  )
  AND acl.grantee IN (
    0,
    (SELECT oid FROM pg_catalog.pg_roles WHERE rolname = 'anon'),
    (SELECT oid FROM pg_catalog.pg_roles WHERE rolname = 'authenticated'),
    (SELECT oid FROM pg_catalog.pg_roles WHERE rolname = 'service_role'),
    (SELECT oid FROM pg_catalog.pg_roles WHERE rolname = 'ycs_account_context_executor')
  )
ORDER BY c.relname, grantee, acl.privilege_type;
