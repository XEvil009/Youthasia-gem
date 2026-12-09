# 20 — Database Schema & ER Diagram
## Youthasia Consultancy Services (YCS)

**Document type:** Technical database blueprint  
**Target:** Claude Code implementation  
**Primary database:** Supabase PostgreSQL  
**Architecture:** Modular monolith, API-first, multi-tenant-ready  
**Initial operating model:** Internal YCS business platform, India-first, INR-first

---

## 1. Purpose and implementation rules

This document defines the logical data model for the YCS platform. It covers the principal entities, relationships, integrity rules, security boundaries, migration strategy, and a phased implementation plan.

This is a **logical blueprint**, not an instruction to create every table immediately. Claude Code must inspect the existing repository, migrations, Supabase project configuration, and current code before proposing schema changes. Reuse and extend existing canonical tables. Do not create duplicate user, organization, candidate, job, application, invoice, or audit tables simply because a module document names them differently.

### Non-negotiable rules

1. PostgreSQL is the system of record for transactional business data.
2. Supabase Auth is the authentication identity provider. Do not duplicate passwords or authentication secrets in application tables.
3. Every business record must have an explicit owner/scope: YCS internal, organization, candidate, employer, or another defined domain.
4. Enforce authorization on the server and with PostgreSQL Row Level Security (RLS) where applicable. Frontend route hiding is not security.
5. Use foreign keys, unique constraints, check constraints, and transactions to protect integrity.
6. Store files in private object storage; store only metadata and object keys in PostgreSQL.
7. Keep an auditable history for important approvals, financial events, status transitions, and privileged actions.
8. Use versioned SQL migrations. Never make undocumented production schema edits.
9. Do not store OTPs, passwords, access tokens, payment-card data, or other secrets in ordinary application tables or logs.
10. Build only the MVP tables and columns needed for approved workflows. Add future capabilities through controlled migrations.

---

## 2. Database architecture

### 2.1 Logical architecture

- **Supabase PostgreSQL:** primary relational database.
- **Supabase Auth:** identity and authentication.
- **Supabase Storage and/or Cloudflare R2:** object storage for CVs, identity/business documents, contracts, invoices, training material, and media.
- **Application services:** domain-oriented server-side modules in the Next.js application or approved backend runtime.
- **RLS:** database-level row access boundaries for client-accessible queries.
- **Audit and outbox:** reliable traceability and event delivery.

Start with one PostgreSQL database and a modular schema. Do not split into microservices or separate databases at launch without measured technical need.

### 2.2 Schema organization

Use PostgreSQL schemas only when they materially improve ownership, access control, or operational clarity. A practical initial choice is:

- `public`: application tables exposed through the Supabase API only when explicitly intended.
- `private`: internal tables, helper functions, audit data, and sensitive operational records; deny direct client access.
- `extensions`: managed extensions, if required and supported.

Alternatively, use `public` with consistent table prefixes and strict grants if that better matches the existing Supabase project. Claude Code must inspect the current setup before deciding. Never assume that a schema name alone provides security.

### 2.3 Tenant readiness

YCS is initially an internal business platform, not a self-serve multi-tenant SaaS product. Nevertheless, records that belong to an employer, corporate client, training institution, partner, or branch should carry a clear organization relationship where appropriate.

Use `organization_id` only where the record genuinely belongs to an organization. Do not add it indiscriminately to global reference tables or individual candidate-owned records. Define an explicit YCS internal organization/tenant record if it simplifies consistent ownership.

Tenant isolation must be tested. A future SaaS conversion will require a deliberate tenancy and authorization review; a nullable `organization_id` alone does not make a system multi-tenant safe.

---

## 3. Naming, identifiers, and common columns

### 3.1 Naming conventions

- Tables and columns: `snake_case`, plural table names.
- Primary key: `id`.
- Foreign key: `<referenced_entity>_id`, e.g. `candidate_id`.
- Boolean: `is_...`, `has_...`, or a clear predicate.
- Timestamps: `created_at`, `updated_at`; use `deleted_at` only for approved soft-delete cases.
- Status columns: `status`, backed by a PostgreSQL enum or lookup table according to lifecycle needs.
- Amounts: integer minor units or `numeric(18,2)` with an explicit currency code. For INR accounting, use exact decimal/integer arithmetic; never floating-point types.
- Currency: ISO 4217 code, initially `INR`.
- Time zone: store event instants as `timestamptz`; store the relevant IANA time-zone identifier separately when local scheduling context matters.

### 3.2 Primary keys

Use UUID primary keys (`gen_random_uuid()` or the project-approved UUID generation approach) for business entities. Never expose sequential database IDs as public identifiers. Use a separate human-readable reference number for jobs, applications, invoices, tickets, and contracts.

### 3.3 Standard columns

Most mutable business tables should include:

```sql
id uuid primary key default gen_random_uuid(),
created_at timestamptz not null default now(),
updated_at timestamptz not null default now(),
created_by uuid null,
updated_by uuid null
```

Add these only where appropriate:

- `organization_id uuid` — organization ownership/scope.
- `status` — controlled lifecycle.
- `deleted_at timestamptz` — only when recoverability and retention policy justify soft deletion.
- `metadata jsonb` — small, non-critical extensibility data; never use it to hide core relational fields.

Create a shared `set_updated_at()` trigger only if the existing project does not already have a consistent implementation. `created_by` and `updated_by` must reference the application's user profile where feasible and must not be trusted directly from an unverified client payload.

### 3.4 Soft deletion

Do not soft-delete every table by default. Use:
- Soft deletion for recoverable user-generated content where business rules permit.
- Explicit archival/status transitions for jobs, applications, organizations, and contracts.
- Immutable or append-only treatment for financial journal records, audit events, and approval history.
- A documented retention and deletion workflow for personal data, subject to applicable law and qualified review.

A deleted parent must not silently erase financial, legal, or audit history. Use restrictive foreign keys or controlled archival workflows.

### 3.5 Enums versus lookup tables

Use PostgreSQL enums for small, stable technical states. Use lookup tables for values that Admin may manage, localize, extend, or deactivate (industry, skill taxonomy, job category, department, designation, document type). Avoid using a PostgreSQL enum for a business list expected to change frequently.

---

## 4. Canonical source-of-truth map

| Data domain | Canonical source | Notes |
|---|---|---|
| Login identity | Supabase `auth.users` | Never copy password credentials |
| Application user profile | `user_profiles` | One profile per Auth user |
| Roles and permissions | `roles`, `permissions`, assignment tables | Server-side and RLS enforcement |
| Organization/company | `organizations` | Organization type distinguishes employer, client, partner, institution, YCS |
| Candidate | `candidate_profiles` | Linked to a user when candidate has a login |
| Employer contact | `organization_members` and contact records | Avoid duplicate contact masters |
| Job | `jobs` | Approved job record is the canonical vacancy posting |
| Application | `job_applications` | One candidate-to-job application per defined uniqueness rule |
| Employee | `employees` | HR record; not synonymous with a candidate account |
| Attendance | `attendance_records` | Approved attendance source for payroll inputs |
| Payroll | `payroll_runs` and `payroll_items` | Approved payroll calculation snapshot |
| Invoice | `invoices` and `invoice_items` | Issued invoice is immutable except controlled credit/refund workflow |
| Payment | `payments` | Provider event and internal payment state reconciled |
| Ledger | `journal_entries` and `journal_lines` | Financial reporting source of truth |
| File | Storage object + `documents` metadata | Database stores object key, not file bytes |
| Consent | `consent_records` | Capture purpose, notice version, actor, timestamp |
| Audit | `audit_logs` | Append-only privileged/business event trail |

---

## 5. Core identity, access, and organization model

### 5.1 Identity and user profile

**`user_profiles`**
- `id uuid primary key` — preferably equal to `auth.users.id`.
- `display_name`, `first_name`, `last_name`.
- `email_normalized`, `mobile_e164` (only if needed and verified).
- `preferred_locale`, `timezone`.
- `account_status` — pending, active, suspended, closed.
- `email_verified_at`, `mobile_verified_at`.
- `last_seen_at` (optional; avoid excessive tracking).
- `created_at`, `updated_at`.

Email and mobile may also be held by Supabase Auth. Decide the canonical display/contact copy and synchronization strategy; do not create conflicting sources of truth. Do not store OTP values.

**`roles`**
- `id`, `code` unique, `name`, `description`, `is_system_role`, `is_active`.

**`permissions`**
- `id`, `code` unique, `module`, `action`, `description`.

**`role_permissions`**
- `role_id`, `permission_id`; unique pair.

**`user_role_assignments`**
- `id`, `user_id`, `role_id`, optional `organization_id`, `scope_type`, `assigned_by`, `valid_from`, `valid_until`, `revoked_at`.
- Unique/overlap rules must prevent accidental duplicate active assignments.

**`user_security_events`**
- `id`, `user_id`, `event_type`, `occurred_at`, `ip_hash_or_redacted`, `user_agent_summary`, `result`, `risk_level`, `metadata`.
- Do not store credentials, raw tokens, or full sensitive request bodies.

**`admin_invitations`**
- `id`, `email_normalized`, `role_id`, `organization_id`, `invited_by`, `token_hash`, `expires_at`, `accepted_at`, `revoked_at`.
- Store only a secure token hash if invitation tokens are persisted; never store a reusable raw token.

**`user_sessions`** is optional. Prefer Supabase Auth session controls. If an application session inventory is required, store only safe session identifiers/hashes and metadata, never bearer tokens or refresh tokens.

### 5.2 Organization model

**`organizations`**
- `id`, `organization_type` (YCS, employer, corporate_client, partner, training_institution, vendor).
- `legal_name`, `display_name`, `registration_number` (where applicable), `tax_identifier` (restricted access), `website_url`.
- `status`, `verification_status`, `country_code`, `default_currency`.
- `created_at`, `updated_at`.

**`organization_branches`**
- `id`, `organization_id`, `branch_name`, `branch_code`, address fields, `timezone`, `is_active`.

**`departments`**
- `id`, `organization_id`, `name`, `code`, `parent_department_id`, `is_active`.

**`organization_members`**
- `id`, `organization_id`, `user_id`, `membership_status`, `joined_at`, `left_at`.
- Unique active membership rule for organization/user.

**`organization_contacts`**
- `id`, `organization_id`, `name`, `email`, `phone`, `designation`, `contact_type`, `is_primary`.
- Use restricted access for personal contact information.

### 5.3 Employer verification

**`organization_verifications`**
- `id`, `organization_id`, `verification_type`, `status`, `submitted_by`, `reviewed_by`, `reviewed_at`, `decision_reason_code`, `expires_at`.
- Supporting files link through `documents`.
- Keep reviewer notes access-restricted. Record every decision in approval history.

---

## 6. Candidate and recruitment domain

### 6.1 Candidate profile

**`candidate_profiles`**
- `id`, `user_id` unique nullable (allow recruiter-created records before candidate activation), `candidate_reference` unique.
- `first_name`, `last_name`, `date_of_birth` only if genuinely required and lawfully collected.
- `email`, `phone`, `city`, `state_code`, `country_code`.
- `headline`, `professional_summary`, `total_experience_months`.
- `profile_visibility`, `profile_status`, `completion_percent`.
- `created_by`, `updated_by`, timestamps.

Minimize sensitive personal fields. Avoid collecting demographic or identity data unless there is a clear lawful purpose and access policy.

**Candidate detail tables**
- `candidate_educations`: candidate, institution, qualification, field, start/end dates, result (optional).
- `candidate_experiences`: candidate, employer name, title, employment type, start/end dates, description.
- `candidate_skills`: candidate, skill, proficiency (optional), years (optional); unique candidate/skill.
- `candidate_languages`: candidate, language, proficiency.
- `candidate_preferences`: candidate, preferred job types, work modes, locations, salary expectations, notice period, availability.
- `candidate_portfolio_items`: candidate, title, URL, description.
- `candidate_documents`: link to `documents`, document purpose, verification status.
- `candidate_consents`: link to canonical `consent_records` or a domain-specific join table if necessary.

Use reference tables `skills`, `languages`, `qualifications`, and `locations` when controlled taxonomy is needed. Preserve candidate-entered text only where free-form input is intentionally supported.

### 6.2 Industries and job taxonomy

- `industries`: parent-child hierarchy, code, name, active flag.
- `job_categories`: configurable categories.
- `job_types`: configurable employment types.
- `work_modes`: on-site, remote, hybrid, field.
- `experience_levels`: configurable experience bands.
- `skills`: normalized skill taxonomy.
- `job_skills`: many-to-many relation between jobs and skills.

### 6.3 Jobs and approvals

**`jobs`**
- `id`, `job_reference` unique, `organization_id`, `created_by`.
- `title`, `description`, `responsibilities`, `qualification_text`.
- `industry_id`, `job_category_id`, `employment_type_id`, `work_mode_id`, `experience_level_id`.
- `location` fields, `vacancies_count`, `salary_min`, `salary_max`, `salary_currency`, `salary_period`.
- `application_deadline`, `published_at`, `expires_at`, `status`.
- `visibility`, `is_featured`, `source_type`, `authorized_by_employer_at`.
- Do not publish a job until the required authorization and Admin approval are complete.

**`job_approval_requests`**
- `id`, `job_id`, `submitted_by`, `assigned_reviewer`, `status`, `submitted_at`, `decided_at`, `decision_note`.

**`job_approval_history`**
- append-only decision events: `job_id`, `approval_request_id`, `actor_id`, `action`, `reason_code`, `note`, `occurred_at`.

**`job_vacancy_changes`** (optional if vacancy count changes need a history)
- `job_id`, old/new count, actor, reason, timestamp.

### 6.4 Applications and hiring pipeline

**`job_applications`**
- `id`, `application_reference` unique, `job_id`, `candidate_id`, `applied_by`, `source`, `status`, `applied_at`, `withdrawn_at`, `current_stage_at`.
- Define whether one candidate can reapply to the same job after withdrawal/closure. Enforce the chosen rule with a unique or partial unique index.

**`application_status_history`**
- `application_id`, `from_status`, `to_status`, `changed_by`, `reason_code`, `note`, `changed_at`.

**`application_shortlists`**
- `application_id`, `list_id` or `shortlist_group_id`, `added_by`, `added_at`, `notes`.

**`offers`**
- `id`, `application_id`, `offer_reference`, `status`, `issued_at`, `expires_at`, `accepted_at`, `declined_at`, restricted compensation/offer details.

**`placements`**
- `id`, `application_id`, `organization_id`, `placement_type`, `start_date`, `end_date`, `status`, `fee_terms_reference`, `confirmed_by`.
- A placement is a business outcome, not merely an application status.

---

## 7. Interviews and candidate assessment

- `interviews`: application, organizer, interview type, timezone, start/end timestamps, meeting provider/reference, status.
- `interview_rounds`: interview, round number, title, instructions, status.
- `interview_participants`: round, user/contact, participant role, attendance state.
- `interview_scorecards`: round, evaluator, rubric version, overall result, submitted timestamp.
- `interview_scorecard_items`: scorecard, criterion, score, evidence/note.
- `interview_feedback`: round, author, feedback type, restricted comments.
- `interview_reschedule_history`: interview, old/new time, actor, reason, timestamp.

Do not expose one evaluator's confidential feedback to candidates or unrelated employer users. Use explicit permission checks.

---

## 8. Staffing and workforce domain

### 8.1 Staffing requests and work sites

- `staffing_requests`: client organization, request reference, job/role details, headcount, site, shift needs, target dates, status, assigned YCS owner.
- `client_sites`: organization, site name, address, timezone, contact, status.
- `staffing_request_positions`: request, role/title, required headcount, skill requirements.

### 8.2 Employees and deployments

**`employees`**
- `id`, `employee_reference` unique, optional `user_id`, `organization_id` (employer of record / employing organization where contractually applicable), `branch_id`, `department_id`.
- `candidate_id` nullable, `employment_status`, `employment_type`, `join_date`, `exit_date`.
- Keep the employing entity explicit. Never assume every deployed worker is legally employed by YCS.

**`employee_assignments`**
- `id`, `employee_id`, `client_organization_id`, `client_site_id`, `staffing_request_id`, `role_title`, `start_date`, `end_date`, `assignment_status`, `supervisor_contact`.
- Record the responsible employer and contractual arrangement in related contract/service records.

### 8.3 Shifts, attendance, timesheets

- `shift_templates`: organization/site, name, start/end local time, timezone, break rules.
- `employee_rosters`: employee, shift template, work date, assignment.
- `attendance_records`: employee, work date, check-in/out, source, status, approval state, approver.
- `timesheets`: employee, assignment, period start/end, submitted/approved state, total hours.
- `timesheet_entries`: timesheet, work date, regular/overtime hours, notes.
- `attendance_adjustments`: attendance record, old/new values, reason, requested_by, approved_by.

Use unique constraints to prevent duplicate attendance rows for the same employee/work date unless split shifts are explicitly supported. Store instants as `timestamptz` and preserve site timezone for local work-date interpretation.

---

## 9. HR and payroll domain

### 9.1 HR records

- `employee_emergency_contacts` (restricted).
- `employee_documents` (metadata links to `documents`).
- `employee_leave_balances`: employee, leave type, period, opening, accrued, used, closing.
- `leave_requests`: employee, leave type, date range, reason category, status, approver.
- `hr_tasks`: assignee, creator, department, due date, status, priority.
- `announcements`: author, audience scope, publish window, status.
- `employee_performance_reviews`: employee, reviewer, review period, status, restricted results.
- `employee_exit_records`: employee, last working day, clearance state, exit reason category.

### 9.2 Payroll

- `payroll_periods`: organization, period start/end, pay date, status.
- `salary_structures`: employee, effective dates, currency, approval state.
- `salary_components`: component code, type (earning/deduction/employer contribution), calculation basis, taxable flag (subject to configuration and professional review).
- `employee_salary_components`: salary structure, component, amount/rate, effective dates.
- `payroll_runs`: organization, period, run number, status, prepared_by, approved_by, locked_at.
- `payroll_items`: payroll run, employee, gross, deductions, net, currency, calculation snapshot.
- `payroll_item_components`: payroll item, component, amount, source reference.
- `payslips`: payroll item, document reference, issued_at.
- `payroll_payments`: payroll item, payment reference, status, paid_at.

Payroll calculations must use approved attendance/timesheet inputs and versioned rules. Preserve the calculation snapshot used for each approved run. Never overwrite a locked payroll run; corrections should use a controlled adjustment/reversal process. Applicable wage, overtime, statutory contribution, tax, and deduction rules require qualified India-specific professional review.

---

## 10. Training management

- `training_programs`: name, description, delivery mode, duration, fee, currency, status.
- `training_cohorts`: program, cohort code, start/end dates, capacity, status.
- `training_sessions`: cohort, trainer, start/end, timezone, venue/meeting reference.
- `trainers`: linked user or external trainer profile.
- `training_enrollments`: cohort, learner/candidate/user, enrollment reference, status, fee state.
- `training_attendance`: session, enrollment, attendance status.
- `training_assessments`: cohort/session, assessment type, max score, pass criteria.
- `training_results`: assessment, enrollment, score, result, assessed_by.
- `training_certificates`: enrollment, certificate reference, issue date, verification code.
- Payments should link to the common `payments` and `invoices` model, not a separate duplicate payment ledger.

---

## 11. Partner and referral management

- `partners`: organization/user profile link, partner type, verification state, status.
- `partner_referrals`: partner, referral reference, referred lead/candidate/employer, source, status, converted entity reference.
- `commission_plans`: plan code, calculation method, effective dates, approval state.
- `partner_commissions`: partner, referral, basis amount, rate, calculated amount, currency, status, approved_by.
- `partner_settlements`: partner, period, amount, currency, status, payment reference.

Commission calculation must be deterministic, versioned, approved, and auditable. Multi-level commission networks and automated settlement remain future features unless separately approved.

---

## 12. CRM, contacts, and support

### 12.1 CRM

- `leads`: lead reference, lead type, source, owner, status, priority, organization link, candidate link, contact fields, consent reference.
- `lead_activities`: lead, actor, activity type, summary, occurred_at, next_follow_up_at.
- `crm_contacts`: use only if the organization contact model cannot adequately represent non-organization prospects. Avoid duplicate contact masters.
- `client_interactions`: organization, contact, channel, summary, actor, occurred_at.
- `lead_conversions`: lead, converted entity type/id, converted_at, converted_by.

### 12.2 Support

- `support_tickets`: ticket reference, requester, organization, category, priority, status, assigned_to, subject.
- `support_messages`: ticket, sender, message body, visibility, sent_at.
- `support_attachments`: message/document relation.
- `support_status_history`: ticket, old/new status, actor, timestamp.
- `support_satisfaction`: ticket, rating, feedback, submitted_at.

Separate internal notes from requester-visible messages with an explicit visibility field and server-side authorization.

---

## 13. CMS, blog, and media

- `cms_pages`: slug unique, title, locale, status, SEO fields, published_at.
- `cms_page_versions`: page, version number, content JSON, editor, change note, created_at.
- `cms_sections`: page/version, section key, order, content JSON.
- `blog_posts`: slug, title, excerpt, body, author, locale, status, published_at, SEO fields.
- `blog_categories`: name, slug, parent.
- `blog_post_categories`: post/category unique pair.
- `media_assets`: storage bucket, object key, original filename, MIME type, size, dimensions, checksum, alt text, visibility, uploaded_by.
- `content_review_events`: content entity, actor, action, comment, timestamp.

CMS JSON is appropriate for flexible page composition, but important searchable and relational fields must remain typed columns. Never render unsanitized HTML from an untrusted author.

---

## 14. Finance, billing, and accounting

### 14.1 Commercial records

- `finance_customers`: organization or candidate/person link, billing name, billing address, tax profile reference, currency.
- `service_catalog`: service code, name, description, default tax configuration reference, active state.
- `quotes`: quote reference, customer, status, currency, subtotal, tax, total, expiry, approved_by.
- `quote_items`: quote, service, description, quantity, unit price, tax reference, line total.
- `contracts`: contract reference, parties, contract type, effective dates, status, signed document reference. Store legal terms and responsibilities in controlled contract documents; do not assume YCS is employer of record.
- `invoices`: invoice reference unique, customer, quote/contract reference, issue/due dates, currency, subtotal, tax, total, balance, status.
- `invoice_items`: invoice, service, description, quantity, unit price, tax amount, line total.
- `payments`: payment reference, invoice, provider, provider order/payment IDs, amount, currency, status, verified_at, paid_at, idempotency key.
- `refunds`: payment, amount, reason code, provider refund ID, status, approved_by.
- `expenses`: expense reference, category, vendor, amount, currency, date, status, receipt document.
- `payment_reconciliations`: provider/bank reference, statement date, amount, matched payment, status, reviewed_by.

Use Razorpay or another approved provider through server-side order creation and signature/webhook verification. Never store card numbers, CVV, or payment credentials.

### 14.2 Ledger model

- `ledger_accounts`: account code unique, name, account type, parent account, active state.
- `journal_entries`: entry reference, accounting date, source type/id, description, currency, status, posted_at, created_by.
- `journal_lines`: journal entry, ledger account, debit, credit, currency, organization, optional customer/vendor.
- `accounting_periods`: start/end dates, status, locked_at.
- `journal_reversals`: original entry, reversal entry, reason, actor.

Enforce balanced journal entries at posting time: total debits must equal total credits per currency and applicable accounting scope. Use a transaction or deferred constraint trigger where suitable. Posted entries should be immutable; correct them with reversals and replacement entries. Use `numeric`, never `real`/`double precision`, for money.

Tax treatment, GST/TDS, invoice numbering, accounting policies, and statutory reports require review by a qualified Indian Chartered Accountant or other appropriate professional.

---

## 15. Legal documents, consent, and compliance

- `document_types`: code, name, sensitivity level, retention category.
- `documents`: owner type/id or explicit foreign keys where feasible, storage bucket/key, original filename, MIME type, size, checksum, uploaded_by, visibility, scan_status, status.
- `document_access_events`: document, actor, action, timestamp, reason.
- `document_templates`: template code, title, document type, status.
- `document_template_versions`: template, version, content/storage reference, effective dates, reviewer.
- `document_signatures`: document, signer, signature provider/reference, status, signed_at, verification metadata. Do not claim legal validity without appropriate review.
- `consent_notices`: purpose, notice version, locale, content reference, effective dates.
- `consent_records`: subject user/candidate, purpose, notice version, status (granted/withdrawn), captured_at, withdrawn_at, capture source, evidence metadata.
- `compliance_obligations`: jurisdiction, topic, owner role, frequency, effective dates, reviewer.
- `compliance_tasks`: obligation, due date, assignee, status, completion evidence.
- `compliance_evidence`: task, document, note, submitted_by.
- `data_subject_requests`: requester, request type, received_at, identity-check status, due date, status, resolution note.
- `retention_policies`: data category, retention period, trigger, action, legal-hold behavior.
- `legal_holds`: entity reference, reason, start/end, authorized_by.

Data-subject request and retention workflows must be adapted to applicable Indian law and any other relevant jurisdiction. This blueprint does not determine legal obligations or replace legal advice.

---

## 16. Notifications, integrations, and event delivery

- `notification_templates`: code, channel, locale, subject/body template, version, active state.
- `notification_preferences`: user, channel, category, enabled; mandatory security notices override optional preferences where appropriate.
- `notifications`: recipient, category, title, body/reference, read_at, created_at.
- `notification_deliveries`: notification, channel, provider, provider reference, status, attempts, last_error_code, sent_at.
- `outbox_events`: event type, aggregate type/id, payload, created_at, processed_at, attempts, status.
- `webhook_events`: provider, provider event ID unique, received_at, signature_valid, processing_status, processed_at, safe payload reference.
- `integration_connections`: provider, organization, connection status, encrypted secret reference, scopes, connected_by.
- `api_clients`: client name, owner, key hash, scopes, rate limit profile, expiry, revoked_at. Store only hashed API secrets.
- `api_request_logs`: client, route template, status, duration, request ID, timestamp; redact personal and secret data.

Use an outbox pattern: write the business change and its outbox event in the same database transaction. A worker delivers email/WhatsApp/webhooks and records attempts. Consumers must be idempotent. Verify webhook signatures and deduplicate provider event IDs.

---

## 17. Admin governance, audit, and operational controls

- `approval_requests`: entity type/id, approval type, requester, assigned reviewer, status, submitted_at, decided_at.
- `approval_decisions`: request, reviewer, decision, reason code, note, timestamp.
- `feature_flags`: key unique, description, enabled state, rollout configuration, updated_by.
- `configuration_versions`: config key, version, value JSON, changed_by, change note, created_at.
- `audit_logs`: actor, action, entity type/id, organization scope, occurred_at, request ID, safe before/after diff, source.
- `security_incidents`: incident reference, severity, status, detected_at, owner, summary, resolution.
- `break_glass_sessions`: actor, justification, approved_by, start/end, scope, review status. Use only for tightly controlled emergency access.
- `data_exports`: requester, export type, scope, status, storage reference, expires_at, downloaded_at.
- `admin_action_requests`: high-risk action, requester, approver, execution status, evidence.

Audit events should be append-only to ordinary application roles. Restrict access to audit details and redact secrets/PII. High-risk actions (role escalation, bulk export, financial posting, document access override, production configuration change) require explicit authorization and, where configured, a second approver.

---

## 18. Analytics, feedback, and reporting

- `analytics_events`: event name, actor/user reference where justified, anonymous session ID, event timestamp, safe properties JSON, consent state.
- `daily_metric_snapshots`: date, metric code, dimensions, numeric value, generated_at.
- `report_definitions`: report code, owner, permitted roles, query/version reference.
- `report_runs`: report, requester, parameters, status, output reference, expiry.
- `feedback_submissions`: author, target type/id, rating, message, verification state, moderation state.
- `feedback_moderation_events`: feedback, moderator, action, reason, timestamp.
- `testimonials`: approved feedback reference, publication permission, display text, locale, status.

Do not fabricate metrics, reviews, or testimonials. Analytics collection must respect consent and data-minimization rules. Do not use analytics data as an unreviewed hiring decision mechanism.

---

## 19. Relationship map

Key cardinalities:

- One Auth user has one `user_profiles` row.
- A user can hold multiple roles and belong to multiple organizations.
- One organization has many branches, departments, members, contacts, jobs, staffing requests, and invoices.
- One candidate profile may link to one user; one candidate has many education, experience, skills, documents, preferences, and applications.
- One job belongs to an organization and has many skills, approval events, and applications.
- One application links one candidate to one job and can have many status events, interviews, offers, and at most the business-defined placement outcome.
- One employee can have many assignments, rosters, attendance records, timesheets, leave requests, and payroll items.
- One payroll run contains many payroll items; one payroll item has component breakdowns and a payslip.
- One invoice contains many invoice items and can have multiple payment attempts/transactions.
- One payment can have zero or more refunds; journal entries record financial effects.
- One document may be linked to multiple domain records only through explicit relation tables and access rules; do not make every file globally readable.
- One notification can have multiple delivery attempts across channels.
- One outbox event can have multiple processing attempts, but the business event itself is written once.

---

## 20. Mermaid ER diagram

This is a simplified core-domain ERD. It is not an exhaustive rendering of every table above. Extend it as each module is implemented.

```mermaid
erDiagram
    AUTH_USERS ||--|| USER_PROFILES : has
    USER_PROFILES ||--o{ USER_ROLE_ASSIGNMENTS : receives
    ROLES ||--o{ USER_ROLE_ASSIGNMENTS : assigned
    ROLES ||--o{ ROLE_PERMISSIONS : grants
    PERMISSIONS ||--o{ ROLE_PERMISSIONS : included

    ORGANIZATIONS ||--o{ ORGANIZATION_BRANCHES : has
    ORGANIZATIONS ||--o{ ORGANIZATION_MEMBERS : includes
    USER_PROFILES ||--o{ ORGANIZATION_MEMBERS : joins
    ORGANIZATIONS ||--o{ JOBS : posts
    ORGANIZATIONS ||--o{ STAFFING_REQUESTS : requests

    USER_PROFILES ||--o| CANDIDATE_PROFILES : owns
    CANDIDATE_PROFILES ||--o{ CANDIDATE_EDUCATIONS : records
    CANDIDATE_PROFILES ||--o{ CANDIDATE_EXPERIENCES : records
    CANDIDATE_PROFILES ||--o{ CANDIDATE_SKILLS : has
    CANDIDATE_PROFILES ||--o{ JOB_APPLICATIONS : submits

    JOBS ||--o{ JOB_APPROVAL_REQUESTS : requires
    JOBS ||--o{ JOB_APPLICATIONS : receives
    JOBS ||--o{ JOB_SKILLS : requires
    JOB_APPLICATIONS ||--o{ APPLICATION_STATUS_HISTORY : tracks
    JOB_APPLICATIONS ||--o{ INTERVIEWS : schedules
    JOB_APPLICATIONS ||--o{ OFFERS : may_receive
    JOB_APPLICATIONS ||--o| PLACEMENTS : may_result_in

    INTERVIEWS ||--o{ INTERVIEW_ROUNDS : contains
    INTERVIEW_ROUNDS ||--o{ INTERVIEW_PARTICIPANTS : includes
    INTERVIEW_ROUNDS ||--o{ INTERVIEW_SCORECARDS : evaluates

    ORGANIZATIONS ||--o{ EMPLOYEES : employs_or_records
    EMPLOYEES ||--o{ EMPLOYEE_ASSIGNMENTS : assigned
    EMPLOYEES ||--o{ ATTENDANCE_RECORDS : attends
    EMPLOYEES ||--o{ TIMESHEETS : submits
    EMPLOYEES ||--o{ LEAVE_REQUESTS : requests
    PAYROLL_RUNS ||--o{ PAYROLL_ITEMS : contains
    EMPLOYEES ||--o{ PAYROLL_ITEMS : paid_through

    TRAINING_PROGRAMS ||--o{ TRAINING_COHORTS : schedules
    TRAINING_COHORTS ||--o{ TRAINING_ENROLLMENTS : enrolls
    TRAINING_COHORTS ||--o{ TRAINING_SESSIONS : contains

    ORGANIZATIONS ||--o{ INVOICES : billed
    INVOICES ||--o{ INVOICE_ITEMS : contains
    INVOICES ||--o{ PAYMENTS : receives
    PAYMENTS ||--o{ REFUNDS : may_have

    JOURNAL_ENTRIES ||--o{ JOURNAL_LINES : contains
    LEDGER_ACCOUNTS ||--o{ JOURNAL_LINES : classifies

    USER_PROFILES ||--o{ NOTIFICATIONS : receives
    NOTIFICATIONS ||--o{ NOTIFICATION_DELIVERIES : delivered_by
    OUTBOX_EVENTS ||--o{ WEBHOOK_EVENTS : may_trigger

    USER_PROFILES ||--o{ CONSENT_RECORDS : gives
    USER_PROFILES ||--o{ AUDIT_LOGS : acts_in
    DOCUMENTS ||--o{ DOCUMENT_ACCESS_EVENTS : access_tracked
```

---

## 21. Constraints and indexes

### 21.1 Common constraints

- `NOT NULL` for required business fields.
- Foreign keys with deliberate `ON DELETE` behavior. Prefer `RESTRICT` for financial/legal history.
- Unique constraints for stable references and natural keys.
- Check constraints for valid ranges and mutually consistent fields.
- Use application validation for user-friendly errors, but database constraints remain authoritative.

Examples:

```sql
alter table jobs
  add constraint jobs_vacancies_positive
  check (vacancies_count > 0);

alter table jobs
  add constraint jobs_salary_range_valid
  check (salary_min is null or salary_max is null or salary_min <= salary_max);

alter table interviews
  add constraint interviews_time_range_valid
  check (ends_at > starts_at);

alter table invoice_items
  add constraint invoice_items_quantity_positive
  check (quantity > 0);
```

### 21.2 Recommended indexes

Create indexes based on real query patterns and `EXPLAIN (ANALYZE, BUFFERS)` evidence. Initial likely indexes:

- `user_role_assignments(user_id, organization_id)` and active assignment partial index.
- `organization_members(organization_id, user_id)`.
- `candidate_profiles(user_id)` unique where not null.
- `jobs(status, published_at desc)`, `jobs(organization_id, status)`, `jobs(application_deadline)`.
- `job_applications(job_id, status, applied_at desc)`.
- `job_applications(candidate_id, applied_at desc)`.
- `application_status_history(application_id, changed_at desc)`.
- `interviews(starts_at, status)`.
- `employees(organization_id, employment_status)`.
- `attendance_records(employee_id, work_date)` unique if one row/day is the approved rule.
- `payroll_items(payroll_run_id, employee_id)` unique.
- `invoices(customer_id, issue_date desc)` and `invoices(status, due_date)`.
- `payments(provider, provider_payment_id)` unique where provider ID exists.
- `webhook_events(provider, provider_event_id)` unique.
- `notifications(recipient_user_id, created_at desc)` and unread partial index.
- `audit_logs(entity_type, entity_id, occurred_at desc)` and `(actor_user_id, occurred_at desc)`.
- `documents(owner_type, owner_id, created_at desc)` only if polymorphic ownership is used and access is enforced carefully.

For case-insensitive unique emails, normalize consistently and use a unique index on the normalized column. For text search, begin with PostgreSQL full-text search or trigram indexes only when needed. Avoid indexing every column.

### 21.3 Partial indexes

Use partial indexes for active/published/unread records when queries consistently filter those states. Example:

```sql
create index jobs_published_recent_idx
on jobs (published_at desc)
where status = 'published';
```

Do not copy example index names or predicates blindly; align them with actual enum/text types and query plans.

---

## 22. Row Level Security and authorization

### 22.1 Principles

1. Enable RLS on every table reachable through Supabase's client-facing API.
2. Revoke broad grants and expose only the minimum required operations.
3. Use server-side authorization for privileged workflows.
4. Never trust a user-supplied `user_id`, `organization_id`, role, approval state, price, or payment status.
5. Use a trusted server context or carefully designed database functions for privileged mutations.
6. Avoid policies that recursively query tables in a way that causes RLS recursion.
7. Keep private schemas and service-role credentials server-only.
8. Test policies as candidate, employer member, partner, staff, Admin, and unauthenticated user.

### 22.2 Illustrative RLS policy

The following is a pattern only. Confirm function names, table names, and Supabase role behavior against the actual project.

```sql
alter table candidate_profiles enable row level security;

create policy "candidate_can_read_own_profile"
on candidate_profiles
for select
to authenticated
using (user_id = (select auth.uid()));

create policy "candidate_can_update_own_profile"
on candidate_profiles
for update
to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));
```

For organization-owned rows, use a trusted membership/permission function such as `private.user_can_access_organization(organization_id, 'jobs.read')`. The function must be security-reviewed, have a fixed safe `search_path`, avoid privilege escalation, and not accept arbitrary client-asserted roles.

### 22.3 Admin access

- Admin status must come from server-controlled role assignment, never a user-editable profile field.
- Super Admin operations must be logged.
- Sensitive exports and emergency access require explicit scope and audit.
- Service-role keys must never be sent to the browser.
- Do not rely on a client-side `is_admin` boolean.

---

## 23. Documents and storage metadata

Use a private bucket by default. Suggested buckets:
- `candidate-private`
- `employer-private`
- `employee-private`
- `contracts-private`
- `finance-private`
- `training-private`
- `public-media` (only approved public assets)

The `documents` table should store:
- UUID, bucket, object key, original filename, MIME type, byte size, checksum.
- Owner/domain relationship, document type, sensitivity, scan status.
- Uploading user, timestamps, lifecycle status.
- Optional expiry date and verification state.

Never store file bytes in PostgreSQL. Do not expose private bucket URLs as permanent public links. Generate short-lived signed URLs after authorization. Validate extension, MIME type, size, and file signature where feasible; use malware scanning for uploaded files where supported. Avoid trusting the original filename as a storage key.

---

## 24. Transactions, concurrency, and idempotency

Use database transactions for multi-row business operations, including:
- Application submission and initial status history.
- Job approval and publication.
- Payroll run creation, approval, and locking.
- Invoice issuance and ledger posting.
- Payment webhook processing and payment-state update.
- Commission calculation and approval.
- User/organization membership changes with role assignment.

For concurrent operations:
- Use unique constraints as the final duplicate-prevention mechanism.
- Use row locks or optimistic version columns for contested state transitions.
- Use idempotency keys for payment creation, webhook processing, invoice issue, and other retryable operations.
- Use a transactionally written outbox for external notifications.
- Never hold a database transaction open while waiting for a slow external API.

---

## 25. Migration, seed, and schema governance

### 25.1 Migration workflow

1. Inspect current schema and migration history.
2. Produce a schema inventory and identify existing canonical tables.
3. Propose a migration plan with dependencies and risk.
4. Write one focused, versioned migration per logical change.
5. Test migrations against a disposable development database.
6. Test upgrade from the current baseline, not only a clean database.
7. Review RLS, grants, indexes, constraints, and rollback/forward-fix strategy.
8. Apply to staging and run regression tests.
9. Obtain explicit production approval before production migration.
10. Record migration version and deployment outcome.

Never edit an already-applied production migration in place. Add a new migration to correct it. Prefer reversible changes where practical; destructive changes require a staged expand/migrate/contract plan and verified backup.

### 25.2 Seed data

Seed only non-sensitive reference data:
- Roles and permissions.
- Job types, work modes, experience levels.
- Initial industry and skill taxonomy.
- Supported locales and currencies.
- Default notification categories and templates.
- Ledger account chart template only after accounting review.

Do not seed fake candidates, employers, testimonials, job openings, payments, or performance statistics into production. Use clearly synthetic fixtures in test environments.

### 25.3 Type generation

Generate TypeScript database types from the actual Supabase schema after migrations. Keep generated files reproducible and do not manually edit generated output. Validate server/client query types during CI.

---

## 26. Performance and operational design

- Paginate all potentially large lists. Prefer cursor/keyset pagination for large or frequently changing datasets.
- Select only required columns; avoid unrestricted `select('*')` in sensitive or high-volume paths.
- Avoid N+1 queries; use explicit joins or batched reads.
- Use connection pooling appropriate to the deployment runtime and Supabase plan.
- Add indexes from measured query plans, not speculation alone.
- Consider partitioning only after table size and query/write patterns justify it (for example, high-volume audit or event tables).
- Use materialized views or daily snapshots for expensive reporting only when freshness requirements are defined.
- Keep search indexing and analytics workloads from degrading transactional workflows.
- Set statement timeouts and sensible API pagination limits.
- Load-test high-risk paths: job search, candidate search, application submission, attendance entry, payroll preview, invoice/payment callbacks.

---

## 27. Privacy, retention, and data lifecycle

Create a data inventory that classifies each table/column by:
- Personal data category and sensitivity.
- Business purpose and lawful basis/consent dependency as reviewed by qualified counsel.
- User roles that may read/write it.
- Retention trigger and period.
- Export/deletion/rectification process.
- Legal-hold exception.

Implement:
- Purpose-specific consent with notice version and timestamp.
- Restricted access to identity, payroll, health-related, financial, and employment documents.
- Retention schedules and periodic cleanup jobs.
- Data export and correction workflows with identity checks.
- Deletion/anonymization where legally and operationally permitted.
- Legal holds and preservation of required accounting/audit evidence.
- Access logs for sensitive document reads and exports.

Do not promise immediate deletion where records must be retained for a legitimate legal or accounting requirement. Determine applicable Indian privacy and sector-specific obligations with qualified legal review before production.

---

## 28. Backup, restore, and environment separation

- Separate development, staging, and production Supabase projects or equivalent isolated environments.
- Never use production personal data in development unless an approved, minimized, protected process permits it.
- Enable provider-supported automated backups and point-in-time recovery where available and appropriate.
- Define RPO/RTO with the business owner.
- Encrypt backups and restrict backup access.
- Test restore to an isolated environment on a schedule.
- Verify schema, storage objects, payment references, and application functionality after restore.
- Keep migration history and operational runbooks with the repository.
- A weekly/manual backup alone may be inadequate for production financial and recruitment data.

---

## 29. Phased schema implementation

### Phase 0 — Repository and schema audit
- Inspect codebase, Supabase project, current migrations, generated types, RLS, storage buckets.
- Produce a table inventory and duplicate/canonical entity report.
- Confirm naming, schema, and ID conventions.

### Phase 1 — Platform foundation
- `user_profiles`, roles, permissions, role assignments.
- Organizations, branches, departments, memberships.
- Audit foundation, invitations, consent foundation.
- RLS helper functions and test harness.

### Phase 2 — Recruitment MVP
- Candidate profiles and detail tables.
- Industries, skills, job taxonomy.
- Jobs, approvals, applications, status history.
- Interviews and basic offers/placements.
- Documents metadata and private storage policies.

### Phase 3 — Employer, CRM, and support
- Employer verification, organization contacts.
- Staffing requests, leads, activities.
- Support tickets and messages.

### Phase 4 — Workforce, HR, and payroll
- Employees, assignments, sites, shifts, attendance, timesheets.
- HR records, leave, tasks, announcements.
- Payroll periods, runs, items, payslips, approvals.

### Phase 5 — Training and partner
- Programs, cohorts, sessions, enrollments, assessments.
- Partners, referrals, commission plans and records.

### Phase 6 — Finance and compliance
- Customers, service catalog, quotes, contracts references.
- Invoices, payments, refunds, expenses.
- Ledger accounts, journal entries/lines, reconciliation.
- Legal documents, compliance tasks, data-subject requests.

### Phase 7 — Operations and growth
- Notifications, outbox, integrations, webhooks, API clients.
- CMS/blog/media, analytics, feedback.
- Feature flags, exports, incidents, advanced governance.

Do not block the recruitment MVP by building every future finance, analytics, or partner capability first. Implement dependencies in the order needed by approved workflows.

---

## 30. Database acceptance criteria

A schema phase is accepted only when:

- Migrations apply cleanly to an empty development database and upgrade from the current baseline.
- All foreign keys and required constraints are present.
- RLS is enabled and tested on client-exposed tables.
- Unauthorized cross-candidate and cross-organization access tests fail as expected.
- Admin and privileged actions create audit events.
- Sensitive documents are private and signed URL access is authorization-gated.
- Payment and webhook processing is idempotent.
- Financial records cannot be silently edited after posting.
- Payroll snapshots are reproducible and locked after approval.
- Query pagination and critical indexes are tested.
- TypeScript types are generated and compile.
- Backup and restore procedures are documented and tested before production.
- No secrets, OTPs, or unnecessary personal data appear in logs or fixtures.
- Business owners and relevant professional reviewers approve workflows that affect contracts, payroll, taxes, or regulated data.

---

## 31. Claude Code implementation prompt

Use this prompt after opening the existing YCS repository in Claude Code:

> You are implementing the database layer for the Youthasia Consultancy Services (YCS) platform. Read `20-database-schema-and-erd.md` and the other project blueprint documents before changing code.
>
> **First, inspect; do not modify yet.** Inventory the existing repository, Supabase configuration, SQL migrations, schemas, tables, foreign keys, indexes, RLS policies, storage buckets, generated TypeScript types, and all current data-access code. Identify existing canonical entities and duplicate/conflicting models.
>
> Produce a concise schema audit with:
> 1. Existing table inventory and relationships.
> 2. Existing RLS and grants.
> 3. Existing storage policies.
> 4. Gaps against this blueprint.
> 5. Proposed phased migration plan, dependencies, and risks.
> 6. Tables or fields that should be reused rather than recreated.
>
> Wait for explicit approval before applying migrations or making destructive changes.
>
> After approval, implement only the next approved phase. Use versioned SQL migrations, UUID keys, foreign keys, appropriate unique/check constraints, indexes justified by queries, `timestamptz`, exact numeric money types, and explicit ownership fields. Enable and test RLS on every client-exposed table. Keep service-role credentials server-only. Do not store passwords, OTPs, bearer tokens, payment-card data, or secrets in application tables.
>
> Use transactions for multi-row workflows, idempotency for retryable operations, and an outbox for external event delivery. Keep financial/audit history immutable or correction-based. Store private files in private storage and only metadata/object keys in PostgreSQL.
>
> Generate TypeScript database types from the resulting schema. Add automated tests for migrations, constraints, RLS, cross-organization isolation, candidate privacy, and privileged operations. Update the ERD and schema documentation whenever the implementation intentionally differs from this blueprint.
>
> Do not invent legal, tax, payroll, or regulatory rules. Flag those areas for qualified review. Do not activate international recruitment or country-specific payroll schemas without an approved compliance design.
>
> At the end, report changed files, migrations, tables, policies, tests run, unresolved risks, and the exact next recommended phase. Do not claim success for tests or migrations that were not actually executed.

---

## 32. Final design decisions requiring confirmation before production

The following are business decisions, not matters to guess in code:

1. Whether each employer/client is represented by one organization with multiple branches and users.
2. Whether recruiter-created candidate records can exist before a candidate login is created.
3. Whether a candidate may reapply to the same job after withdrawal or closure.
4. Whether attendance supports multiple shifts/records per employee per day.
5. Which entity is the legal employer for each staffing arrangement.
6. Invoice numbering, tax treatment, accounting periods, and chart of accounts.
7. Data retention periods by category and legal-hold rules.
8. Whether e-signature integration is required and which provider is approved.
9. Which Admin actions require dual approval.
10. Which data is accessible to employer users, YCS recruiters, candidates, partners, and training staff.

Document the approved decisions in the repository before encoding them as constraints or workflow assumptions.

---

**End of Document 20 — Database Schema & ER Diagram**

This document defines the target logical model. The live repository and approved migrations remain the implementation source of truth.
