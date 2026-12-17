-- =============================================================================
-- Migration: Password Reset, Admin/Staff TOTP MFA, and India DPDP Support
-- Adds recovery token fields and encrypted TOTP MFA columns to private.ycs_auth_accounts.
-- =============================================================================

alter table private.ycs_auth_accounts
  add column if not exists reset_token_hash text,
  add column if not exists reset_expires_at timestamptz,
  add column if not exists reset_attempts integer not null default 0,
  add column if not exists mfa_enabled boolean not null default false,
  add column if not exists mfa_secret_encrypted text,
  add column if not exists mfa_recovery_hashes jsonb not null default '[]'::jsonb,
  add column if not exists mfa_last_step bigint;

create index if not exists idx_ycs_auth_accounts_mfa
  on private.ycs_auth_accounts (role, mfa_enabled);
