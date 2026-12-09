# 14 — Partner & Referral Management
## Youthasia Consultancy Services (YCS)
**Document type:** Product, functional, technical and implementation specification  
**Status:** Implementation blueprint  
**Primary market:** West Bengal, India → selected Indian metro cities → Pan-India  
**Currency at launch:** INR  
**Architecture:** Modular monolith, API-first, role-based access control  
**Related documents:** Project Overview, Authentication & Verification, RBAC, Employer & Corporate Portals, Staffing & Workforce Management, Payments & Accounting, Legal & Compliance, Notifications & Integrations, Admin Governance, Database Schema, API Contracts, Security & Privacy.

---

## 1. Purpose and product outcomes

Build a secure Partner & Referral Management module for YCS to register, verify, approve, manage and support external business partners who lawfully introduce candidates, employers, corporate clients, training institutions or other business opportunities to YCS.

The module must provide:
- Public partner enquiry/registration with controlled onboarding.
- Internal review, verification, approval, suspension and termination workflows.
- Partner profiles, organization details, contacts, service capabilities and geographic coverage.
- Referral creation, attribution, validation, ownership and status tracking.
- Basic commission rule configuration and transparent commission records.
- Partner dashboard for permitted referrals, status, documents and commission summaries.
- Internal YCS dashboard for partner operations, review, reporting and audit.
- Communication history, support requests and policy acknowledgements.
- Exportable reports with privacy safeguards.

**MVP principle:** deliver a dependable basic partner ecosystem, not a complex multi-level affiliate network. Advanced partner tiers, multi-level commissions, automated settlements, marketplace discovery and self-service API integrations are future capabilities.

## 2. Scope and exclusions

### 2.1 In-scope MVP
1. Partner registration and profile.
2. Individual or organization partner type.
3. Email/mobile verification through the central authentication module.
4. Document submission and verification status.
5. Admin review and approval.
6. Partner agreement and policy acknowledgement tracking.
7. Unique referral code and shareable referral URL.
8. Referral submission and duplicate checks.
9. Referral ownership and status history.
10. Basic, configurable commission plans.
11. Commission eligibility review and approval.
12. Commission ledger and payment status tracking.
13. Partner dashboard and notifications.
14. Internal partner management dashboard.
15. Audit logs, access control and basic analytics.

### 2.2 Not in MVP
- Multi-level/downline commission trees.
- Unrestricted public partner directory or marketplace.
- Automatic commission payout without finance approval.
- Cryptocurrency or non-INR settlement.
- Unverified claims about guaranteed earnings or placement outcomes.
- Automated scraping or importing of personal data without a lawful basis.
- Partner access to candidate CVs or employer records by default.
- Cross-border partner payments or international recruitment activity before country-specific compliance approval.

These capabilities may be considered later after security, legal, financial and operational review.

## 3. Partner types and use cases

Use a configurable `partner_type` catalogue. Initial types:

| Partner type | Typical contribution | Important controls |
|---|---|---|
| Individual Referral Partner | Introduces a candidate or employer lead | Identity/contact verification; clear agreement |
| Recruitment Agency | Sources candidates or supports recruitment | Business verification; authorization and service scope |
| Corporate/Business Partner | Introduces corporate staffing opportunities | Organization verification and contract review |
| Training Institution | Refers learners or delivers approved training | Institution verification; program-specific terms |
| Training/Skill Provider | Provides approved training services | Trainer/provider credentials and quality review |
| Regional Business Associate | Supports approved local business development | Territory, authority and brand-use limits |
| Technology/Service Partner | Provides an approved operational service | Technical/security review; no recruitment commission unless separately approved |

Partner type must not itself grant permissions. Permissions are based on explicit role, organization membership, contract scope and assigned records.

## 4. Roles and authorization

Integrate with the central RBAC system. Do not create a parallel authentication system.

### 4.1 External roles
- **Partner Owner:** manages the partner organization profile, authorized contacts and permitted partner users.
- **Partner Staff:** accesses only assigned organization records and allowed referrals.
- **Individual Partner:** manages own profile and own referrals.
- **Partner Finance Viewer:** sees approved commission statements and payment status only, if explicitly granted.

### 4.2 Internal roles
- **Partner Operations:** reviews applications, manages partner profiles, handles referrals and routine support.
- **Verification Reviewer:** reviews identity/business documents and records decisions.
- **Recruitment/Business Owner:** validates referral relevance and business outcomes within assigned scope.
- **Finance Officer:** reviews commission calculations, payable records and settlement evidence.
- **Finance Approver:** approves payment batches according to delegated authority.
- **Compliance Reviewer:** reviews agreements, conflicts, risk flags and policy exceptions.
- **Admin:** manages operational settings within delegated permissions.
- **Super Admin:** controls system-level settings and exceptional access, with mandatory audit.

### 4.3 Permission matrix

| Action | Partner | Partner Ops | Verification | Finance | Compliance | Admin |
|---|---:|---:|---:|---:|---:|---:|
| View own partner profile | Yes | Assigned | Limited | Limited | Limited | Authorized |
| Edit public profile fields | Own | Yes | No | No | No | Yes |
| Submit verification documents | Own | On behalf, if authorized | No | No | No | Authorized |
| Review verification | No | No | Yes | No | Review/override policy | Authorized |
| Create referral | Allowed scope | Yes | No | No | No | Yes |
| View referral | Own/authorized | Assigned | Limited | Limited | Limited | Authorized |
| Change referral outcome | No | Assigned | No | No | No | Authorized |
| Configure commission plans | No | Request only | No | Propose/review | Review | Authorized |
| Approve commission | No | No | No | According to limits | Review exceptions | Authorized |
| Mark payment settled | No | No | No | Yes, with evidence | Audit | Authorized |
| Suspend partner | No | Recommend | Risk flag | Payment hold request | Recommend/approve per policy | Authorized |
| View audit log | Own limited history | Assigned limited | Verification events | Finance events | Relevant events | Authorized |

Enforce all permissions server-side. UI hiding is not authorization.

## 5. Partner onboarding lifecycle

### 5.1 Registration journey
1. User selects “Become a YCS Partner”.
2. Selects Individual or Organization.
3. Provides minimum required details and accepts the privacy notice.
4. Completes email/mobile verification through central Auth.
5. Creates a partner profile.
6. Submits required verification documents through private storage.
7. Reviews partner terms and relevant policies.
8. Submits application.
9. Receives application reference and status notifications.
10. YCS reviewer checks completeness, identity/business evidence, scope and risk.
11. Reviewer requests clarification, rejects with reason, or recommends approval.
12. Authorized approver activates the partner and assigns the applicable partner type, scope and commission plan.
13. Partner receives activation notice and dashboard access.

### 5.2 Application statuses
`DRAFT` → `SUBMITTED` → `UNDER_REVIEW` → `MORE_INFORMATION_REQUIRED` → `RESUBMITTED` → `APPROVED` or `REJECTED`.

Additional administrative statuses:
- `SUSPENDED`
- `EXPIRED`
- `TERMINATION_PENDING`
- `TERMINATED`
- `WITHDRAWN`

Do not silently overwrite status. Record every transition, actor, timestamp, reason and supporting evidence.

### 5.3 Verification checklist
Depending on partner type and risk:
- Individual: legal name, verified contact details, identity evidence where lawfully necessary.
- Organization: legal/trade name, organization type, registered/business address, authorized representative, relevant registration/tax details where applicable.
- Recruitment agency: business credentials, applicable registrations/licences where required, service scope and authorization.
- Training institution/provider: institution identity, program scope, trainer credentials where relevant.
- Bank/payment details: collect only when required for an approved payable; restrict access and verify using a controlled process.

Do not collect every document from every partner. Use purpose limitation and data minimization. Define document requirements through configurable checklists and compliance review.

### 5.4 Approval controls
- Separate submission, verification and final approval where practical.
- Higher-risk partner categories require compliance review.
- Record conflicts of interest and reviewer declarations where applicable.
- Approval must specify effective date, territory, permitted activities, contract version and commission plan.
- No partner may represent YCS, promise jobs, make binding offers, collect candidate fees, sign contracts or use YCS marks beyond written authorization.
- Provide clear rejection/suspension reasons without exposing confidential risk signals.

## 6. Partner profile and organization management

### 6.1 Profile fields
**Common fields**
- Partner ID and public/reference code.
- Partner type and legal status.
- Display name and legal name (where applicable).
- Primary contact name, verified email and mobile.
- Address and service locations.
- Languages and service capabilities.
- Website/business profile URL (optional).
- Profile description (moderated).
- Status, onboarding date and expiry/review date.
- Assigned YCS relationship manager.
- Contract/agreement references.
- Verification summary (never expose sensitive reviewer notes externally).

**Organization-only fields**
- Legal entity/business name.
- Organization type.
- Registration identifiers only where required.
- Registered and operating addresses.
- Authorized representative and authority evidence.
- Branches and approved users.
- Approved service categories and territory.

### 6.2 Organization users
Partner Owner may invite additional users if enabled. Invited users must:
- Authenticate individually.
- Accept invitation and applicable terms.
- Receive explicit organization-scoped permissions.
- Be removable by authorized Partner Owner or YCS Admin.
- Lose access immediately when membership is revoked or partner status is suspended.

Do not share logins. Maintain membership history and audit events.

### 6.3 Partner profile pages
External:
- Overview and profile completion.
- Organization details.
- Verification checklist/status.
- Agreements and policy acknowledgements.
- Authorized team members.
- Referral tools and referral history.
- Commission summary and statements.
- Notifications and support.

Internal:
- Partner overview and risk/status indicators.
- Application and verification review.
- Organization/users.
- Referrals and attribution.
- Agreements, commission plan and finance history.
- Notes, tasks, contact history and audit trail.

## 7. Referral management

### 7.1 Referral categories
- Candidate referral.
- Employer/client lead referral.
- Corporate staffing requirement referral.
- Training learner referral.
- Training institution/provider referral.
- Other approved business opportunity.

Only show categories enabled for that partner’s contract and permissions.

### 7.2 Referral creation
Referral form should collect the minimum information needed:
- Referral category.
- Referred person or organization name.
- Contact details only where necessary and lawfully shared.
- Relevant job, vacancy, service or opportunity reference, if known.
- Short context/notes.
- Consent/permission confirmation where required.
- Source channel and optional supporting attachment.
- Referral code, campaign or link attribution.

Do not require a candidate CV at initial referral stage unless the workflow genuinely needs it. Prefer a candidate-controlled registration/invitation flow so the candidate can provide information directly and see the privacy notice.

### 7.3 Attribution rules
- Each active partner receives a unique, non-guessable referral code.
- Referral URLs use signed or opaque identifiers; do not expose sequential database IDs.
- Record first-party attribution event, timestamp, campaign and landing page.
- A referral is not automatically commissionable merely because a link was clicked.
- Define attribution window, existing-contact exclusions, duplicate rules and dispute process in the signed partner agreement and commission plan.
- Existing YCS CRM records, previously active applicants, duplicate contacts and pre-existing client relationships must be checked before acceptance.
- Use normalized email/phone matching carefully; restrict who can see duplicate-match details.
- Referral ownership must be immutable in the audit history. Corrections require an authorized reassignment event with reason.

### 7.4 Referral statuses
`DRAFT`, `SUBMITTED`, `RECEIVED`, `DUPLICATE_REVIEW`, `ACCEPTED`, `IN_PROGRESS`, `QUALIFIED`, `CONVERTED`, `NOT_QUALIFIED`, `REJECTED`, `WITHDRAWN`, `CLOSED`.

Category-specific sub-statuses may be added without changing the common lifecycle.

### 7.5 Referral workflow
1. Partner submits a referral or a referral is captured through an attributed link.
2. System validates required fields, consent confirmation and partner status.
3. Duplicate/previous-contact checks run.
4. Referral Operations accepts, requests information or rejects.
5. Accepted referral is assigned to the appropriate internal team.
6. Internal team updates progress using the connected CRM/recruitment/training workflow.
7. Outcome is recorded with a permitted reason.
8. Commission eligibility is evaluated against the active plan and contract.
9. Partner receives status updates that do not reveal confidential candidate, employer or commercial data.

### 7.6 Referral data isolation
Partners may see only their own referrals or referrals explicitly shared with their organization. They must not see:
- Other partners’ referrals.
- Private candidate documents or full recruitment notes.
- Internal recruiter scorecards or sensitive interview feedback.
- Employer confidential terms not approved for partner disclosure.
- Internal fraud/risk notes.
- Other clients’ commercial data.

## 8. Commission plans and calculations

### 8.1 Design principles
- Commission terms must be explicit, versioned, approved and linked to a valid agreement.
- No commission should be promised in UI or marketing unless the applicable plan and contract support it.
- Use INR as the initial currency.
- Calculate on the server using decimal-safe monetary types; never use floating-point arithmetic for money.
- Preserve calculation inputs and rule version for every commission record.
- Never allow a partner to edit commission rates or payable amounts.
- Commission is not automatically earned at referral submission. Eligibility depends on contract-defined milestones and verified outcomes.

### 8.2 MVP commission models
Support a small configurable set:
1. Fixed amount per eligible, verified conversion.
2. Percentage of a defined eligible fee/revenue base.
3. Tiered rate based on an approved volume threshold, if explicitly enabled.
4. No-commission referral for non-incentivized partner categories.

For MVP, prefer fixed or single-rate percentage rules. Advanced tiers and multi-level commissions are deferred.

### 8.3 Commission plan fields
- Plan name and unique code.
- Partner type/category eligibility.
- Referral category eligibility.
- Calculation model.
- Rate or fixed amount.
- Currency (INR initially).
- Calculation base definition.
- Triggering milestone.
- Eligibility conditions and exclusions.
- Cap/floor if contractually approved.
- Effective start/end dates.
- Tax treatment metadata, subject to CA review.
- Approval status and approvers.
- Version and change reason.

### 8.4 Commission lifecycle
`NOT_ELIGIBLE` → `PENDING_VALIDATION` → `ELIGIBLE` → `CALCULATED` → `PENDING_APPROVAL` → `APPROVED` → `PAYABLE` → `PAYMENT_PROCESSING` → `PAID`.

Exception states:
- `ON_HOLD`
- `DISPUTED`
- `REVERSED`
- `CANCELLED`

A reversal must create a compensating ledger entry; do not delete or rewrite an already approved/paid record.

### 8.5 Calculation example
Illustrative only: if a signed plan defines a 5% commission on an eligible net service fee of ₹20,000, the pre-tax commission calculation is ₹1,000. The actual base, exclusions, tax withholding, invoice treatment and payment timing must be defined in the contract and reviewed by a qualified accountant.

### 8.6 Commission approval
- Operations confirms referral outcome and contractual milestone.
- System calculates a proposed amount using the plan version.
- Finance validates the base amount, supporting transaction and adjustments.
- Authorized approver approves or places on hold with reason.
- Approved commission becomes payable according to contract terms.
- Payment is recorded only after settlement evidence is available.
- Reconciliation compares payable records, payment batch and finance ledger.

No automated payout in MVP. If payment automation is introduced later, require explicit authorization, beneficiary verification, limits, idempotency, reconciliation and exception handling.

## 9. Partner statements and payment tracking

Partner dashboard should show:
- Pending validation amount (clearly marked estimate/not payable).
- Approved commission.
- Payable amount.
- Paid amount and payment date.
- On-hold/disputed amount with a non-sensitive explanation.
- Statement period and downloadable statement, if enabled.

Payment record fields:
- Payable reference.
- Partner and commission references.
- Amount and currency.
- Payment method/provider reference (never store credentials).
- Payment batch/reference.
- Initiated, processed and settled timestamps.
- Status and failure reason.
- Finance approver and settlement evidence.
- Reconciliation status.

Bank account and tax identifiers are sensitive. Display masked values and restrict access to designated finance personnel. Use a secure provider or controlled encrypted storage; never log full bank details.

## 10. Agreements, policies and partner conduct

Store agreement metadata and private documents:
- Agreement type and version.
- Partner and YCS signatory references.
- Effective/expiry dates.
- Signature status and evidence.
- Scope, territory and permitted activities.
- Commission plan reference.
- Confidentiality and data-handling terms.
- Brand and marketing permission.
- Candidate/employer contact rules.
- Termination, dispute and clawback provisions where lawful and contractually agreed.
- Renewal reminders and review status.

Require explicit acknowledgement of current policies. Preserve the exact version acknowledged, timestamp, actor and source. Changes to material terms require a new version and, where required, renewed acceptance.

Partner conduct controls:
- No false job guarantees or misleading earnings claims.
- No unauthorized representation of YCS.
- No unauthorized collection of candidate money or sensitive documents.
- No sharing of candidate data outside approved purpose.
- No discrimination, coercion, fraud or deceptive referral practices.
- Report suspected fraud, conflicts or data incidents through a defined channel.

Any candidate fee or recruitment fee arrangement must be independently reviewed for legality and contract compliance. Do not configure prohibited or unlawful charges.

## 11. Partner dashboard UX

### 11.1 Navigation
- Overview
- My Profile
- My Organization (organization partners only)
- Team & Access (if enabled)
- Submit Referral
- My Referrals
- Commission & Statements
- Agreements & Documents
- Notifications
- Support
- Security & Account Settings

### 11.2 Overview widgets
- Partner status and verification checklist.
- Referral counts by status.
- Recent referral activity.
- Approved commission and payment summary.
- Agreement expiry/reminder.
- Outstanding profile/document actions.
- Quick actions based on permissions.

Do not use fabricated performance rankings or guaranteed conversion indicators.

### 11.3 Referral list
Filters:
- Date range.
- Referral category.
- Status.
- Reference number.
- Campaign/source.
- Commission status.

Display only approved fields. Provide pagination, accessible empty states and export only where authorized.

### 11.4 Internal operations UI
- Partner application queue.
- Verification work queue.
- Partner directory with status/type/territory filters.
- Referral queue and duplicate-review workspace.
- Commission plan editor with version preview.
- Commission approval queue.
- Payment reconciliation view.
- Agreement expiry queue.
- Risk/incident review with restricted notes.
- Audit and reporting views.

## 12. Notifications and communication

Use the central notification service. Events include:
- Application submitted/received.
- More information required.
- Partner approved/rejected/suspended/reactivated.
- Document expiring or rejected.
- Agreement awaiting acknowledgement/expiring.
- Referral received/accepted/rejected/status changed.
- Commission calculated/approved/on hold.
- Payment initiated/settled/failed.
- Support ticket update.
- Security or account access alert.

Channels:
- In-app and email in MVP.
- WhatsApp or push only after opt-in, approved templates and platform policy checks.

Notifications must not expose sensitive documents, bank details, candidate data or internal notes. Link to an authenticated portal page instead.

## 13. Data model

Use UUID primary keys, UTC timestamps, explicit status enums or validated lookup tables, and standard `created_at`, `updated_at`, `created_by`, `updated_by` fields where appropriate. Monetary values should use `NUMERIC`, never floating point.

### 13.1 Core tables

**`partners`**
- `id`
- `partner_code` (unique, non-sequential public reference)
- `partner_type_id`
- `partner_kind` (`INDIVIDUAL`, `ORGANIZATION`)
- `display_name`
- `legal_name` (nullable)
- `primary_user_id`
- `status`
- `relationship_manager_user_id`
- `approved_at`, `approved_by`
- `review_due_at`
- `created_at`, `updated_at`

**`partner_organizations`**
- `id`, `partner_id`
- `organization_type`
- `registration_reference` (restricted, nullable)
- `registered_address_id`
- `operating_address`
- `authorized_representative`
- `website_url`
- `created_at`, `updated_at`

**`partner_memberships`**
- `id`, `partner_id`, `user_id`
- `membership_role`
- `status`
- `invited_by`, `accepted_at`, `revoked_at`
- Unique active membership constraint per partner/user.

**`partner_applications`**
- `id`, `partner_id`
- `application_status`
- `submitted_at`
- `reviewer_user_id`
- `decision_reason_code`
- `decision_note_internal`
- `decided_at`
- `application_snapshot` (structured, minimize sensitive data)

**`partner_verification_items`**
- `id`, `partner_id`
- `document_type`
- `storage_object_id`
- `status`
- `reviewer_user_id`
- `reviewed_at`
- `expiry_date`
- `rejection_reason_code`
- Keep document bytes in private object storage, not database blobs.

**`partner_agreements`**
- `id`, `partner_id`
- `agreement_type`, `version`
- `document_storage_id`
- `status`
- `effective_at`, `expires_at`
- `accepted_by`, `accepted_at`
- `ycs_approver_id`
- `commission_plan_version_id`

**`partner_referral_codes`**
- `id`, `partner_id`
- `code_hash` or protected code representation
- `status`
- `campaign_id`
- `valid_from`, `valid_until`
- `created_at`

**`partner_referrals`**
- `id`, `referral_reference`
- `partner_id`, `submitted_by_user_id`
- `referral_category`
- `referred_entity_type`
- `referred_entity_id` (nullable until linked)
- `referred_name`
- `contact_reference` (restricted/encrypted or linked to a canonical CRM contact)
- `source_code_id`
- `status`
- `assigned_team_id`, `assigned_user_id`
- `submitted_at`, `accepted_at`, `closed_at`
- `consent_basis_reference`
- `outcome_reason_code`

**`partner_referral_events`**
- `id`, `referral_id`
- `from_status`, `to_status`
- `event_type`, `reason_code`
- `actor_user_id`
- `public_note`, `internal_note`
- `created_at`

**`partner_commission_plans`**
- `id`, `plan_code`, `name`
- `partner_type_id`
- `referral_category`
- `calculation_model`
- `currency`
- `effective_from`, `effective_until`
- `status`

**`partner_commission_plan_versions`**
- `id`, `plan_id`, `version`
- `rate`, `fixed_amount`, `calculation_base`
- `trigger_milestone`
- `conditions_json`
- `approved_by`, `approved_at`
- `change_reason`

**`partner_commissions`**
- `id`, `commission_reference`
- `partner_id`, `referral_id`
- `plan_version_id`
- `calculation_base_amount`
- `rate_snapshot`, `fixed_amount_snapshot`
- `gross_commission_amount`
- `adjustment_amount`
- `currency`
- `status`
- `calculation_snapshot_json`
- `calculated_at`, `approved_at`, `approved_by`

**`partner_commission_ledger_entries`**
- `id`, `commission_id`, `partner_id`
- `entry_type` (`CREDIT`, `REVERSAL`, `ADJUSTMENT`, `PAYMENT`)
- `amount`, `currency`
- `source_reference`
- `created_by`, `created_at`

**`partner_payments`**
- `id`, `payment_reference`, `partner_id`
- `amount`, `currency`
- `payment_status`
- `payment_method`
- `provider_reference`
- `initiated_at`, `settled_at`
- `approved_by`
- `reconciliation_status`
- `evidence_storage_id`

**`partner_payment_allocations`**
- `id`, `payment_id`, `commission_id`
- `allocated_amount`

**`partner_notes`**
- `id`, `partner_id`
- `visibility` (`INTERNAL`, `PARTNER_VISIBLE`)
- `note`, `created_by`, `created_at`

**`partner_tasks`**
- `id`, `partner_id`, `referral_id` nullable
- `title`, `description`
- `assigned_to`, `due_at`, `status`
- `created_by`, `created_at`

**`partner_support_links`**
- `id`, `partner_id`, `support_ticket_id`
- `created_at`

**`partner_audit_events`**
- `id`, `partner_id`, `actor_user_id`
- `action`, `target_type`, `target_id`
- `before_snapshot`, `after_snapshot`
- `reason`, `ip_metadata` (minimized)
- `created_at`

### 13.2 Relationships
- One partner can have many memberships, applications, verification items, agreements, referral codes, referrals, commissions, payments, notes and tasks.
- One referral may have zero or one eligible commission in the basic model; if multiple commission components are required later, model them as separate commission line items.
- One commission plan has many immutable versions.
- One payment can allocate funds to multiple commission records.
- Referral events and audit events are append-only.

### 13.3 Database constraints
- Unique partner code, referral reference and commission reference.
- Unique active referral code where required.
- Foreign keys for all internal references.
- Check constraints: amount >= 0 unless a signed reversal/adjustment model explicitly allows negative ledger entries.
- Effective dates must be valid.
- Prevent duplicate active commission for the same referral, plan version and milestone.
- Use transactions for approval, ledger posting and payment allocation.
- Avoid deleting financial records; use reversal/void states with audit.
- Add indexes for partner/status, referral/status/date, commission/status, payment/status and assigned-user queues.

## 14. API design

Use versioned REST endpoints under `/api/v1`. All routes require server-side authentication and authorization unless explicitly marked public.

### 14.1 Partner endpoints
- `POST /partners/applications`
- `GET /partners/me`
- `PATCH /partners/me`
- `GET /partners/me/status`
- `POST /partners/me/documents`
- `GET /partners/me/agreements`
- `POST /partners/me/agreements/{agreementId}/acknowledge`
- `GET /partners/me/members`
- `POST /partners/me/invitations`
- `DELETE /partners/me/members/{membershipId}`

### 14.2 Referral endpoints
- `POST /partners/me/referrals`
- `GET /partners/me/referrals`
- `GET /partners/me/referrals/{referralId}`
- `GET /partners/me/referral-code`
- `POST /referral-attribution/resolve` (strict abuse controls; avoid leaking partner data)
- Internal:
  - `GET /admin/partner-referrals`
  - `POST /admin/partner-referrals/{id}/accept`
  - `POST /admin/partner-referrals/{id}/request-information`
  - `POST /admin/partner-referrals/{id}/reject`
  - `POST /admin/partner-referrals/{id}/assign`
  - `POST /admin/partner-referrals/{id}/update-outcome`

### 14.3 Commission and payment endpoints
- `GET /partners/me/commissions`
- `GET /partners/me/statements`
- `GET /partners/me/payments`
- `GET /admin/commission-plans`
- `POST /admin/commission-plans`
- `POST /admin/commission-plans/{id}/versions`
- `POST /admin/commissions/{id}/calculate`
- `POST /admin/commissions/{id}/approve`
- `POST /admin/commissions/{id}/hold`
- `POST /admin/commissions/{id}/reverse`
- `POST /admin/partner-payments/batches`
- `POST /admin/partner-payments/{id}/record-settlement`
- `POST /admin/partner-payments/{id}/reconcile`

### 14.4 API standards
- Validate request bodies with shared schemas (e.g. Zod).
- Return consistent success/error envelopes.
- Use cursor or page-based pagination with bounded page size.
- Rate-limit public referral and registration endpoints.
- Apply idempotency keys to operations that create financial records or process payment callbacks.
- Use optimistic concurrency/version checks for sensitive edits.
- Do not accept partner ID from client as proof of access; derive accessible partner scope from the authenticated membership.
- Publish OpenAPI documentation and contract tests.

## 15. Security, privacy and abuse prevention

- Enforce tenant/partner row isolation at the database and service layers.
- Use Supabase RLS as defense in depth; privileged service-role operations only on trusted server code.
- Never expose service-role keys or secrets to the browser.
- Keep verification documents in private buckets with short-lived signed URLs.
- Validate MIME type, extension, size and file signatures; scan uploads where supported.
- Encrypt sensitive identifiers at rest where appropriate; mask them in UI.
- Apply least privilege, MFA for privileged internal roles, secure sessions and rate limits.
- Protect against referral spam, enumeration, bot submissions and referral-code abuse.
- Add duplicate detection and manual review for suspicious patterns.
- Record audit events for approvals, commission plan changes, financial changes, access grants, suspension and data exports.
- Keep internal notes and risk signals hidden from partners.
- Redact personal data, bank data, tokens and document contents from logs.
- Define retention and deletion schedules for rejected applications, referrals and verification files.
- Provide privacy notice, consent records and appropriate access/correction/deletion workflows subject to legal retention duties.
- Create an incident response path for suspected data exposure or partner misconduct.

## 16. Integrations and source-of-truth boundaries

| System | Owns | Partner module consumes |
|---|---|---|
| Authentication | Login, MFA, verified contacts, sessions | User identity and auth state |
| RBAC | Roles, permissions, organization scope | Authorization decisions |
| CRM/Lead Management | Canonical leads, contacts, client lifecycle | Referral linkage and outcome |
| Candidate/Recruitment | Candidate profile, job applications, hiring stages | Permitted referral status only |
| Employer Portal | Employer organization and vacancies | Approved employer lead linkage |
| Training | Programs, learners, enrollment outcomes | Training referral outcomes |
| Finance | Accounting ledger, payable settlement, reconciliation | Approved commission payable instructions/status |
| Documents | Private file storage and access controls | Document references and metadata |
| Notifications | Delivery and preferences | Event notifications |
| Audit/Security | Central security and audit policy | Partner domain events |

Do not duplicate canonical candidate, employer or finance records. Use foreign keys/domain references and controlled service interfaces.

## 17. Analytics and reporting

MVP metrics:
- Total partners by type and status.
- Applications received, approved, rejected and pending.
- Verification turnaround time.
- Active partners.
- Referrals by category, source and status.
- Accepted/qualified/converted referral counts.
- Duplicate and rejected referral rates.
- Commission pending, approved, payable and paid.
- Payment processing and reconciliation status.
- Partner activity and agreement expiry queue.

Controls:
- Use verified, time-bounded data.
- Define metric formulas and attribution windows.
- Restrict financial reports to authorized users.
- Avoid public partner rankings unless criteria are transparent and approved.
- Export only necessary fields; log exports and apply rate limits.

## 18. Admin settings

Provide controlled settings for:
- Partner types and eligibility.
- Required documents by partner type.
- Application workflow and reviewer queues.
- Referral categories and allowed fields.
- Duplicate detection policy.
- Attribution window and exclusions.
- Commission plan templates and approval thresholds.
- Agreement templates and versioning.
- Notification templates.
- Partner status and suspension reasons.
- Data retention policy references.

Critical settings require elevated permission, confirmation, reason and audit record. Changes to commission plans must create a new version and must not retroactively change previously calculated commissions unless an authorized contractual adjustment is recorded.

## 19. Accessibility, localization and responsive behavior

- Initial UI languages: English, Bengali and Hindi.
- Use translation keys; do not hardcode UI copy.
- Store canonical status codes and translate labels at presentation time.
- Human-review partner agreements and legal notices in each language.
- Responsive layouts for mobile, tablet and desktop.
- Keyboard-accessible forms, tables, filters, dialogs and status indicators.
- Clear field labels, validation messages and focus management.
- Do not rely on color alone to communicate status.
- Respect reduced-motion preferences and maintain readable contrast.
- Use accessible downloadable statement/document names.

## 20. Testing strategy

### 20.1 Unit tests
- Partner eligibility and status transitions.
- Referral validation and duplicate policy.
- Attribution window calculation.
- Commission calculation with decimal precision.
- Commission plan effective-date selection.
- Payment allocation and remaining payable balance.
- Permission checks and field-level masking.

### 20.2 Integration tests
- Registration → verification → approval → activation.
- Partner organization invitation and revocation.
- Referral submission → duplicate review → acceptance → outcome.
- Referral outcome → commission calculation → approval.
- Payment batch → allocation → settlement → reconciliation.
- Agreement acknowledgement and version renewal.
- Notification delivery events.
- RLS isolation between two unrelated partners.

### 20.3 Security tests
- Partner A cannot access Partner B records by changing IDs.
- Partner cannot access internal notes or reviewer documents.
- Partner staff cannot exceed organization membership permissions.
- Suspended partner cannot submit referrals or access restricted actions.
- Commission amounts cannot be changed by client requests.
- Unauthorized users cannot approve or settle payments.
- Public referral endpoints resist enumeration and abuse.
- Signed document URLs expire and cannot expose other files.

### 20.4 Acceptance criteria
The MVP is accepted when:
1. A user can submit an individual or organization partner application.
2. Verification documents are private and reviewer-controlled.
3. Authorized staff can approve, reject or request information with audit history.
4. Approved partner can access only its permitted dashboard and data.
5. Partner can submit a referral and see permitted status updates.
6. Duplicate referrals are flagged for review without exposing private records.
7. Referral status changes are recorded as immutable events.
8. Admin can configure a versioned commission plan.
9. Commission is calculated from a recorded plan version and approved milestone.
10. Finance can approve, hold, record and reconcile payment status.
11. Partner sees only its own commission statement and masked payment details.
12. Cross-partner access tests pass.
13. Critical actions generate audit events and relevant notifications.
14. Reports use real data and enforce role-based access.
15. Mobile and keyboard-accessibility checks pass for core workflows.

## 21. Phased implementation

### Phase 1 — Foundation
- Partner types, profiles and status model.
- RBAC integration and partner data isolation.
- Registration/application workflow.
- Private document upload and review.
- Admin approval and audit history.

### Phase 2 — Referral MVP
- Referral code and attribution.
- Referral submission/list/detail.
- Duplicate review and internal assignment.
- Referral lifecycle and notifications.
- CRM/recruitment/training outcome references.

### Phase 3 — Commission MVP
- Versioned commission plans.
- Eligibility checks and calculation snapshots.
- Finance approval workflow.
- Commission ledger and payment tracking.
- Partner statements and reconciliation.

### Phase 4 — Operational hardening
- Reports and exports.
- Agreement expiry reminders.
- Abuse monitoring and support links.
- UAT, security review, backup/restore validation and staff training.

### Future enhancements
- Partner tiers and performance-based benefits.
- Advanced agency/vendor management.
- Multi-level network only after legal and ethical review.
- Automated settlements with strict finance controls.
- Partner API/webhooks and integration portal.
- Partner campaign analytics and approved marketing assets.
- Multi-currency and country-specific partner operations after readiness.

## 22. Implementation instructions for Claude Code

Claude Code must inspect the existing repository and current project documents before coding. Do not replace existing architecture or duplicate modules.

### Required execution sequence
1. Inspect app structure, framework, database migrations, Auth, RBAC, storage, notification and finance modules.
2. Identify existing shared entities and services for users, organizations, leads, candidates, employers, training, documents, payments and audit.
3. Produce a short implementation plan and dependency map.
4. Define migrations and indexes before UI implementation.
5. Implement server-side domain services and authorization policies.
6. Implement RLS policies and test cross-partner isolation.
7. Implement partner onboarding and internal review screens.
8. Implement referral workflows and CRM/recruitment/training links.
9. Implement commission plan versioning, calculation snapshots and approval.
10. Implement payment tracking as a finance integration, not a separate accounting ledger.
11. Implement partner and internal dashboards.
12. Add notifications, audit events, localization and accessibility.
13. Add unit, integration, RLS and end-to-end tests.
14. Run lint, typecheck, tests and production build.
15. Document environment variables, migrations, permissions and operational runbooks.

### Non-negotiable engineering rules
- TypeScript strict mode.
- Reuse shared UI, validation, API, Auth and RBAC conventions.
- Never trust client-provided partner IDs, role claims, commission values or payment statuses.
- All sensitive operations must be server-side and permission-checked.
- Use database transactions for commission approval, ledger posting and payment allocation.
- Use decimal-safe arithmetic for money.
- Maintain immutable plan versions and financial audit history.
- No automatic payout in MVP.
- No cross-partner data access.
- No sensitive documents in public storage.
- No secrets in source control or browser bundles.
- Do not seed production with fake partners, referrals, reviews or commission figures.
- Keep future functionality feature-flagged and disabled until approved.

### Claude Code master prompt

> Implement the YCS Partner & Referral Management module according to this specification and the existing project architecture. First inspect the repository and identify reusable Auth, RBAC, organization, CRM, recruitment, training, document, finance, notification and audit services. Do not create duplicate sources of truth. Prepare a dependency-aware implementation plan, then implement in small, testable stages.
>
> Build partner registration, organization profiles, verification, approval, membership access, referral attribution and lifecycle, versioned commission plans, commission calculation snapshots, finance approval, payment tracking and partner/internal dashboards. Enforce strict partner-level data isolation at both service and database/RLS layers. Keep candidate, employer and financial source records in their owning modules.
>
> All money calculations must use decimal-safe server-side arithmetic. No automatic payouts in MVP. Do not expose internal notes, candidate documents, bank details, reviewer decisions or other partners’ records. Record append-only status and financial audit events. Add unit, integration, authorization, RLS, security and end-to-end tests. Use English, Bengali and Hindi translation keys, responsive accessible UI, and the established YCS Royal Blue/Gold design system.
>
> Before completion, run lint, typecheck, all relevant tests and production build. Report implemented files, migrations, environment variables, permissions, test results, known limitations and any decisions requiring owner, legal or accounting approval. Do not claim a feature is complete unless it is implemented and tested.

## 23. Legal, tax and operational review

This document is a product/technical blueprint, not legal, tax or accounting advice. Before activating partner recruitment, referral incentives or payments, YCS must obtain qualified review of:
- Whether the partner activity requires registration, licence or other authorization.
- Applicable Indian and state recruitment, employment and placement rules.
- Whether any fee or commission arrangement is lawful for the specific referral category.
- Contract enforceability, agency authority, liability, confidentiality and dispute handling.
- GST, TDS, invoicing, accounting recognition and payment documentation.
- Privacy, consent, data sharing, retention and cross-border transfer requirements.
- Any additional requirements for international recruitment or overseas partners.

Do not assume that every partner is an agent, employee, franchisee or legal representative of YCS. The legal relationship and authority must be defined in the signed agreement and actual operating model. International partner activity remains disabled until country-specific legal and compliance readiness is confirmed.

---

**End of Document 14 — Partner & Referral Management**
