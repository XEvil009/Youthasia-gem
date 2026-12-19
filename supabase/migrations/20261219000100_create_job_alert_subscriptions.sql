-- Additive migration: Private job alert newsletter subscriptions
-- Supports industry-specific vacancy email alerts with hashed unsubscribe tokens,
-- explicit DPDP consent tracking, and strict RLS (server-only access).

CREATE TABLE IF NOT EXISTS private.ycs_job_alert_subscriptions (
  id text PRIMARY KEY,
  email text NOT NULL,
  industry text NOT NULL,
  preferred_city text NOT NULL DEFAULT '',
  locale text NOT NULL DEFAULT 'en' CHECK (locale IN ('en', 'bn', 'hi')),
  consent_accepted boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'unsubscribed')),
  unsubscribe_token_hash text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (email, industry)
);

CREATE INDEX IF NOT EXISTS idx_ycs_job_alert_subscriptions_industry_status
  ON private.ycs_job_alert_subscriptions (industry, status);

CREATE INDEX IF NOT EXISTS idx_ycs_job_alert_subscriptions_email
  ON private.ycs_job_alert_subscriptions (email);

ALTER TABLE private.ycs_job_alert_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE private.ycs_job_alert_subscriptions FORCE ROW LEVEL SECURITY;

REVOKE ALL ON private.ycs_job_alert_subscriptions FROM PUBLIC, anon, authenticated;
