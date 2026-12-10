-- YCS Migration 0006
-- Production operational tables, payment webhook ledger, private document registry,
-- in-app notifications, transactional outbox, and strict RLS isolation policies.
-- Follows private-schema least-privilege conventions established in 0001-0005.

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
-- 1. Recruitment: Vacancies, Candidate Applications & Interviews
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS private.ycs_jobs (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  employer_display TEXT NOT NULL,
  industry TEXT NOT NULL,
  city TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'West Bengal',
  work_mode TEXT NOT NULL,
  employment_type TEXT NOT NULL,
  experience_level TEXT NOT NULL,
  experience_range TEXT NOT NULL,
  salary_min_inr INTEGER CHECK (salary_min_inr IS NULL OR salary_min_inr >= 0),
  salary_max_inr INTEGER CHECK (salary_max_inr IS NULL OR salary_max_inr >= 0),
  compensation_period TEXT NOT NULL,
  salary_disclosed BOOLEAN NOT NULL DEFAULT false,
  published_at DATE NOT NULL,
  closing_date DATE NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('Published', 'Pending Review', 'Paused', 'Closed')),
  summary TEXT NOT NULL,
  responsibilities JSONB NOT NULL DEFAULT '[]'::jsonb,
  qualifications JSONB NOT NULL DEFAULT '[]'::jsonb,
  required_documents JSONB NOT NULL DEFAULT '[]'::jsonb,
  featured BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS private.ycs_applications (
  id TEXT PRIMARY KEY,
  reference_code TEXT NOT NULL UNIQUE,
  job_id TEXT NOT NULL REFERENCES private.ycs_jobs (id) ON DELETE RESTRICT,
  job_slug TEXT NOT NULL,
  job_title TEXT NOT NULL,
  employer_display TEXT NOT NULL,
  candidate_name TEXT NOT NULL,
  candidate_email TEXT NOT NULL,
  candidate_phone TEXT NOT NULL,
  current_location TEXT NOT NULL,
  experience_years TEXT NOT NULL,
  notice_period TEXT NOT NULL,
  cv_summary TEXT NOT NULL,
  cv_document_id TEXT,
  consent_accepted BOOLEAN NOT NULL DEFAULT true,
  stage TEXT NOT NULL CHECK (stage IN ('Submitted', 'Recruiter Screening', 'Shortlisted', 'Interview Scheduled', 'Withdrawn')),
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ycs_applications_email_idx
  ON private.ycs_applications (lower(candidate_email));
CREATE INDEX IF NOT EXISTS ycs_applications_employer_idx
  ON private.ycs_applications (lower(employer_display));

CREATE TABLE IF NOT EXISTS private.ycs_interviews (
  id TEXT PRIMARY KEY,
  reference_code TEXT NOT NULL UNIQUE,
  application_id TEXT NOT NULL REFERENCES private.ycs_applications (id) ON DELETE RESTRICT,
  candidate_name TEXT NOT NULL,
  job_title TEXT NOT NULL,
  employer_display TEXT NOT NULL,
  scheduled_at TEXT NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN ('Video Call', 'In-Person', 'Phone Screening')),
  location_or_link TEXT NOT NULL,
  interviewer TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('Scheduled', 'Completed', 'Rescheduled', 'Cancelled')),
  outcome_notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 2. Employer Mandates & Public Enquiries
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS private.ycs_employer_requirements (
  id TEXT PRIMARY KEY,
  reference_code TEXT NOT NULL UNIQUE,
  organization_name TEXT NOT NULL,
  contact_name TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  contact_phone TEXT NOT NULL,
  role_title TEXT NOT NULL,
  service_model TEXT NOT NULL,
  work_mode TEXT NOT NULL,
  headcount INTEGER NOT NULL CHECK (headcount >= 1 AND headcount <= 500),
  location_city TEXT NOT NULL,
  budget_summary TEXT NOT NULL,
  notes TEXT NOT NULL,
  consent_accepted BOOLEAN NOT NULL DEFAULT true,
  status TEXT NOT NULL CHECK (status IN ('Pending Review', 'Verified', 'Approved')),
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ycs_requirements_org_idx
  ON private.ycs_employer_requirements (lower(organization_name));

CREATE TABLE IF NOT EXISTS private.ycs_enquiries (
  id TEXT PRIMARY KEY,
  reference_code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  category TEXT NOT NULL,
  message TEXT NOT NULL,
  consent_accepted BOOLEAN NOT NULL DEFAULT true,
  status TEXT NOT NULL CHECK (status IN ('New', 'In Review', 'Responded')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 3. Workforce Assignments, Attendance, Leave & INR Payroll
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS private.ycs_staffing_assignments (
  id TEXT PRIMARY KEY,
  reference_code TEXT NOT NULL UNIQUE,
  worker_name TEXT NOT NULL,
  worker_email TEXT,
  client_organization TEXT NOT NULL,
  role_title TEXT NOT NULL,
  worksite_city TEXT NOT NULL,
  employer_of_record_note TEXT NOT NULL,
  start_date DATE NOT NULL,
  monthly_gross_inr INTEGER NOT NULL CHECK (monthly_gross_inr >= 5000),
  status TEXT NOT NULL CHECK (status IN ('Onboarding', 'Active', 'Completed'))
);

CREATE INDEX IF NOT EXISTS ycs_assignments_worker_idx
  ON private.ycs_staffing_assignments (lower(worker_email))
  WHERE worker_email IS NOT NULL;

CREATE TABLE IF NOT EXISTS private.ycs_attendance_records (
  id TEXT PRIMARY KEY,
  reference_code TEXT NOT NULL UNIQUE,
  assignment_id TEXT NOT NULL REFERENCES private.ycs_staffing_assignments (id) ON DELETE RESTRICT,
  worker_name TEXT NOT NULL,
  worker_email TEXT,
  client_organization TEXT NOT NULL,
  period_label TEXT NOT NULL,
  work_date DATE NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('Present', 'Half Day', 'Absent', 'On Leave', 'Pending Review')),
  source TEXT NOT NULL CHECK (source IN ('Staff Entry', 'Employee Submission', 'Leave Approval')),
  note TEXT NOT NULL,
  reviewed_by TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS private.ycs_leave_requests (
  id TEXT PRIMARY KEY,
  reference_code TEXT NOT NULL UNIQUE,
  assignment_id TEXT NOT NULL REFERENCES private.ycs_staffing_assignments (id) ON DELETE RESTRICT,
  requester_email TEXT NOT NULL,
  worker_name TEXT NOT NULL,
  client_organization TEXT NOT NULL,
  leave_type TEXT NOT NULL CHECK (leave_type IN ('Casual Leave', 'Sick Leave', 'Earned Leave', 'Unpaid Leave')),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  days_requested NUMERIC(4,1) NOT NULL CHECK (days_requested >= 0.5 AND days_requested <= 31),
  reason_summary TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('Submitted', 'Under Review', 'Approved', 'Rejected', 'Cancelled')),
  reviewed_by TEXT NOT NULL DEFAULT '',
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS private.ycs_payroll_runs (
  id TEXT PRIMARY KEY,
  reference_code TEXT NOT NULL UNIQUE,
  assignment_id TEXT NOT NULL REFERENCES private.ycs_staffing_assignments (id) ON DELETE RESTRICT,
  worker_name TEXT NOT NULL,
  client_organization TEXT NOT NULL,
  period_label TEXT NOT NULL,
  payable_days INTEGER NOT NULL CHECK (payable_days >= 1 AND payable_days <= 31),
  present_days NUMERIC(4,1) NOT NULL CHECK (present_days >= 0),
  gross_inr INTEGER NOT NULL CHECK (gross_inr >= 0),
  deductions_inr INTEGER NOT NULL CHECK (deductions_inr >= 0),
  net_payable_inr INTEGER NOT NULL CHECK (net_payable_inr >= 0),
  status TEXT NOT NULL CHECK (status IN ('Draft', 'Verified', 'Approved')),
  attendance_source_note TEXT
);

-- ---------------------------------------------------------------------------
-- 4. Commercial Billing, GST Invoices & Idempotent Razorpay Webhooks
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS private.ycs_invoices (
  id TEXT PRIMARY KEY,
  invoice_number TEXT NOT NULL UNIQUE,
  client_organization TEXT NOT NULL,
  service_description TEXT NOT NULL,
  subtotal_inr INTEGER NOT NULL CHECK (subtotal_inr >= 100),
  gst_inr INTEGER NOT NULL CHECK (gst_inr >= 0),
  total_inr INTEGER NOT NULL CHECK (total_inr >= 100),
  currency TEXT NOT NULL DEFAULT 'INR' CHECK (currency = 'INR'),
  due_date DATE NOT NULL,
  payment_reference TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL CHECK (status IN ('Draft', 'Issued', 'Paid', 'Overdue')),
  issued_at DATE NOT NULL
);

CREATE TABLE IF NOT EXISTS private.ycs_payment_events (
  id TEXT PRIMARY KEY,
  invoice_id TEXT NOT NULL REFERENCES private.ycs_invoices (id) ON DELETE RESTRICT,
  invoice_number TEXT NOT NULL,
  client_organization TEXT NOT NULL,
  razorpay_order_id TEXT NOT NULL UNIQUE,
  razorpay_payment_id TEXT UNIQUE,
  webhook_event_id TEXT UNIQUE,
  amount_paise INTEGER NOT NULL CHECK (amount_paise > 0),
  currency TEXT NOT NULL DEFAULT 'INR' CHECK (currency = 'INR'),
  signature_verified BOOLEAN NOT NULL DEFAULT false,
  status TEXT NOT NULL CHECK (status IN ('created', 'attempted', 'paid', 'failed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  settled_at TIMESTAMPTZ
);

-- ---------------------------------------------------------------------------
-- 5. Support, Training, Partners, Blog CMS & Private Document Metadata
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS private.ycs_support_tickets (
  id TEXT PRIMARY KEY,
  ticket_code TEXT NOT NULL UNIQUE,
  requester_name TEXT NOT NULL,
  requester_email TEXT NOT NULL,
  requester_role TEXT NOT NULL CHECK (requester_role IN ('Candidate', 'Employer', 'Partner', 'Staff')),
  category TEXT NOT NULL,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  staff_reply TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL CHECK (status IN ('Open', 'In Progress', 'Resolved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS private.ycs_training_registrations (
  id TEXT PRIMARY KEY,
  reference_code TEXT NOT NULL UNIQUE,
  programme_id TEXT NOT NULL,
  programme_title TEXT NOT NULL,
  learner_name TEXT NOT NULL,
  learner_email TEXT NOT NULL,
  learner_phone TEXT NOT NULL,
  city TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('Enquiry Logged', 'Seat Confirmed', 'Completed')),
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS private.ycs_partner_referrals (
  id TEXT PRIMARY KEY,
  reference_code TEXT NOT NULL UNIQUE,
  partner_name TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  region TEXT NOT NULL,
  referred_entity TEXT NOT NULL,
  commission_model TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('Pending Review', 'Approved', 'Paused')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS private.ycs_blog_articles (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  summary TEXT NOT NULL,
  author_name TEXT NOT NULL,
  author_role TEXT NOT NULL,
  published_at DATE NOT NULL,
  read_time_label TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('draft', 'in_review', 'published', 'archived')),
  featured BOOLEAN NOT NULL DEFAULT false,
  blocks JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS private.ycs_documents (
  id TEXT PRIMARY KEY,
  reference_code TEXT NOT NULL UNIQUE,
  bucket TEXT NOT NULL CHECK (bucket IN ('ycs-candidate-cvs', 'ycs-compliance-contracts', 'ycs-generated-statements')),
  object_key TEXT NOT NULL UNIQUE,
  file_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL CHECK (size_bytes > 0 AND size_bytes <= 10485760),
  category TEXT NOT NULL CHECK (category IN ('candidate_cv', 'compliance_contract', 'statement_archive')),
  owner_email TEXT NOT NULL,
  organization_name TEXT NOT NULL DEFAULT '',
  related_ref TEXT NOT NULL DEFAULT '',
  sha256_checksum TEXT NOT NULL DEFAULT '',
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ycs_documents_owner_idx
  ON private.ycs_documents (lower(owner_email));

-- ---------------------------------------------------------------------------
-- 6. Notifications, Preferences, Transactional Outbox & Immutable Audit Log
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS private.ycs_notifications (
  id TEXT PRIMARY KEY,
  reference_code TEXT NOT NULL UNIQUE,
  recipient_email TEXT,
  recipient_role TEXT CHECK (recipient_role IS NULL OR recipient_role IN ('candidate', 'employer', 'staff', 'admin')),
  recipient_org TEXT,
  category TEXT NOT NULL,
  priority TEXT NOT NULL CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  target_href TEXT NOT NULL DEFAULT '/portal',
  related_ref TEXT NOT NULL DEFAULT '',
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  read_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS private.ycs_notification_preferences (
  email TEXT PRIMARY KEY,
  security_alerts BOOLEAN NOT NULL DEFAULT true CHECK (security_alerts = true),
  recruitment_updates BOOLEAN NOT NULL DEFAULT true,
  hr_payroll_updates BOOLEAN NOT NULL DEFAULT true,
  billing_notices BOOLEAN NOT NULL DEFAULT true,
  training_notices BOOLEAN NOT NULL DEFAULT true,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS private.ycs_outbox_events (
  id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL,
  category TEXT NOT NULL,
  target_ref TEXT NOT NULL,
  recipient_scope TEXT NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('in_app', 'email_adapter')),
  delivery_status TEXT NOT NULL CHECK (delivery_status IN ('DELIVERED_IN_APP', 'QUEUED_ADAPTER', 'SENT_RESEND', 'QUEUED_FALLBACK', 'FAILED_RETRY')),
  email_delivery_status TEXT,
  provider_message_id TEXT,
  summary TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS private.ycs_audit_logs (
  id TEXT PRIMARY KEY,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT now(),
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  target_ref TEXT NOT NULL,
  summary TEXT NOT NULL
);

-- ---------------------------------------------------------------------------
-- 7. Strict Row-Level Security (RLS) Across All Operational Tables
-- ---------------------------------------------------------------------------

DO $rls_loop$
DECLARE
  tbl TEXT;
  all_tables TEXT[] := ARRAY[
    'ycs_jobs',
    'ycs_applications',
    'ycs_interviews',
    'ycs_employer_requirements',
    'ycs_enquiries',
    'ycs_staffing_assignments',
    'ycs_attendance_records',
    'ycs_leave_requests',
    'ycs_payroll_runs',
    'ycs_invoices',
    'ycs_payment_events',
    'ycs_support_tickets',
    'ycs_training_registrations',
    'ycs_partner_referrals',
    'ycs_blog_articles',
    'ycs_documents',
    'ycs_notifications',
    'ycs_notification_preferences',
    'ycs_outbox_events',
    'ycs_audit_logs'
  ];
BEGIN
  FOREACH tbl IN ARRAY all_tables LOOP
    EXECUTE format('ALTER TABLE private.%I ENABLE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('ALTER TABLE private.%I FORCE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('REVOKE ALL ON private.%I FROM PUBLIC, anon;', tbl);
    EXECUTE format(
      'DROP POLICY IF EXISTS ycs_service_role_full_access ON private.%I; CREATE POLICY ycs_service_role_full_access ON private.%I FOR ALL TO service_role USING (true) WITH CHECK (true);',
      tbl,
      tbl
    );
  END LOOP;
END;
$rls_loop$;

-- Explicit user-scoped RLS policies for authenticated Supabase JWT callers
DROP POLICY IF EXISTS ycs_applications_owner_select ON private.ycs_applications;
CREATE POLICY ycs_applications_owner_select
  ON private.ycs_applications
  FOR SELECT TO authenticated
  USING (lower(candidate_email) = lower(coalesce(auth.jwt() ->> 'email', '')));

DROP POLICY IF EXISTS ycs_documents_owner_select ON private.ycs_documents;
CREATE POLICY ycs_documents_owner_select
  ON private.ycs_documents
  FOR SELECT TO authenticated
  USING (lower(owner_email) = lower(coalesce(auth.jwt() ->> 'email', '')));

DROP POLICY IF EXISTS ycs_notifications_owner_select ON private.ycs_notifications;
CREATE POLICY ycs_notifications_owner_select
  ON private.ycs_notifications
  FOR SELECT TO authenticated
  USING (lower(coalesce(recipient_email, '')) = lower(coalesce(auth.jwt() ->> 'email', '')));

DROP POLICY IF EXISTS ycs_notification_prefs_owner_rw ON private.ycs_notification_preferences;
CREATE POLICY ycs_notification_prefs_owner_rw
  ON private.ycs_notification_preferences
  FOR ALL TO authenticated
  USING (lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')))
  WITH CHECK (
    lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    AND security_alerts = true
  );

COMMIT;
