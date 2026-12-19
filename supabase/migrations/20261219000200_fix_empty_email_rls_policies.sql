-- YCS Migration 0014
-- P0 Security Remediation (caught by live PostgreSQL 16 cross-tenant RLS test):
-- Fixes empty/null JWT email tautology in ycs_notifications_owner_select where
--   lower(coalesce(recipient_email, '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
-- evaluated to '' = '' (TRUE) whenever both values were NULL or empty, exposing
-- org-scoped notifications across tenants to any authenticated caller without an email claim.
-- Also guards the three sibling email-ownership policies against empty/null JWT email claims
-- and adds explicit outer table qualification.

BEGIN;

DROP POLICY IF EXISTS ycs_notifications_owner_select ON private.ycs_notifications;
CREATE POLICY ycs_notifications_owner_select
  ON private.ycs_notifications
  FOR SELECT TO authenticated
  USING (
    NULLIF(trim(coalesce(auth.jwt() ->> 'email', '')), '') IS NOT NULL
    AND NULLIF(trim(coalesce(ycs_notifications.recipient_email, '')), '') IS NOT NULL
    AND lower(ycs_notifications.recipient_email) = lower(trim(auth.jwt() ->> 'email'))
  );

DROP POLICY IF EXISTS ycs_applications_owner_select ON private.ycs_applications;
CREATE POLICY ycs_applications_owner_select
  ON private.ycs_applications
  FOR SELECT TO authenticated
  USING (
    NULLIF(trim(coalesce(auth.jwt() ->> 'email', '')), '') IS NOT NULL
    AND NULLIF(trim(coalesce(ycs_applications.candidate_email, '')), '') IS NOT NULL
    AND lower(ycs_applications.candidate_email) = lower(trim(auth.jwt() ->> 'email'))
  );

DROP POLICY IF EXISTS ycs_documents_owner_select ON private.ycs_documents;
CREATE POLICY ycs_documents_owner_select
  ON private.ycs_documents
  FOR SELECT TO authenticated
  USING (
    NULLIF(trim(coalesce(auth.jwt() ->> 'email', '')), '') IS NOT NULL
    AND NULLIF(trim(coalesce(ycs_documents.owner_email, '')), '') IS NOT NULL
    AND lower(ycs_documents.owner_email) = lower(trim(auth.jwt() ->> 'email'))
  );

DROP POLICY IF EXISTS ycs_notification_prefs_owner_rw ON private.ycs_notification_preferences;
CREATE POLICY ycs_notification_prefs_owner_rw
  ON private.ycs_notification_preferences
  FOR ALL TO authenticated
  USING (
    NULLIF(trim(coalesce(auth.jwt() ->> 'email', '')), '') IS NOT NULL
    AND lower(ycs_notification_preferences.email) = lower(trim(auth.jwt() ->> 'email'))
  )
  WITH CHECK (
    NULLIF(trim(coalesce(auth.jwt() ->> 'email', '')), '') IS NOT NULL
    AND lower(ycs_notification_preferences.email) = lower(trim(auth.jwt() ->> 'email'))
    AND ycs_notification_preferences.security_alerts = true
  );

COMMIT;
