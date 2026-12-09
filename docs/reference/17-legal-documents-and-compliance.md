# 17 — Legal, Documents & Compliance
## Youthasia Consultancy Services (YCS)

**Document type:** Product, functional, technical and implementation specification  
**Status:** Implementation blueprint — requires qualified legal and compliance review  
**Initial operating geography:** West Bengal, India; progressive expansion across India  
**International operations:** Future-only; disabled until country-specific readiness and approvals  
**Architecture:** Modular monolith, API-first, role-based access, auditable records  
**Related documents:** Project Overview, Authentication & Verification, RBAC, Candidate Portal, Employer Portal, Staffing & Workforce, HR & Payroll, Finance, Notifications, Admin Governance, Database Schema, API Contracts, Security & Privacy, DevOps, Testing, Backup & Incident Response.

---

## 1. Purpose

Build a centralized Legal, Documents & Compliance module for YCS. It must help the organization manage legal documents, business contracts, candidate and employee documents, employer and partner verification, consent records, document approvals, expiry reminders, compliance tasks and audit evidence.

The module is an operational record-management and workflow system. It is **not** a substitute for a qualified lawyer, Chartered Accountant, company secretary, statutory filing portal, government verification service or professional compliance assessment.

The application must never display an unverified statement such as “legally compliant”, “government approved”, “identity verified” or “document authentic” merely because a file was uploaded or an internal reviewer clicked a button.

## 2. Scope and rollout

### 2.1 MVP
- Central document registry and secure private storage.
- Document categories, metadata, versioning and ownership.
- Candidate, employer, corporate, partner and employee document workflows.
- Basic identity/business verification status tracking.
- Manual reviewer queue and approval/rejection with reasons.
- Contract register and renewal/expiry reminders.
- Terms, Privacy, Cookie and consent-version management.
- Candidate/employer/staff consent capture.
- Basic compliance checklist and task assignment.
- Access logs, document audit trail and retention/deletion workflow.
- Admin dashboard and reports.

### 2.2 Progressive capabilities
- E-signature provider integration after legal review.
- Advanced identity/business verification providers, where lawful and available.
- Automated expiry and renewal workflows.
- Country-specific compliance packs.
- Regulatory change register and professional review workflow.
- Advanced retention schedules, legal holds and data-subject request management.
- Compliance dashboards, evidence packs and audit exports.
- Vendor/contractor due diligence and risk assessments.
- Digital-signature validation and timestamping.

### 2.3 Out of scope for MVP
- Claiming that YCS is a government-authorized verifier.
- Automated legal advice or interpretation.
- Automated immigration or work-permit approval.
- Automatic statutory filing or tax submission.
- Unsupervised legal document generation as final legal advice.
- Storing unnecessary sensitive identity information.
- Activating international recruitment without country-specific legal readiness.
- Public access to private candidate, employee or employer documents.

## 3. Legal and compliance governance

### 3.1 Governing principle
Every legal or compliance workflow must have:
- An accountable business owner.
- A documented purpose.
- A named reviewer/approver role.
- A source document or authoritative reference.
- An effective date and review date where relevant.
- A record of decisions and changes.
- A clear status: draft, under review, approved, rejected, expired, superseded or not applicable.

### 3.2 Professional review
Before production use, qualified Indian legal and accounting professionals must review the applicability and implementation of relevant requirements, including:
- Business registration and entity obligations.
- Recruitment and placement operations.
- Staffing and contract-labour arrangements.
- Employment agreements and workplace policies.
- Wage, working-time, overtime, leave and social-security obligations.
- Payroll, GST, TDS and accounting documentation.
- Privacy, personal-data processing, consent and data-subject rights.
- Consumer, advertising and website disclosures where applicable.
- Electronic records, digital signatures and evidence requirements.
- State-specific registrations, licences and local obligations.

Applicable laws and commencement rules can change. Do not hardcode a compliance checklist as universally applicable. Store applicability decisions with reviewer, evidence, jurisdiction and review date.

### 3.3 Responsibility model
Do not assume YCS is the employer of record for every worker or staffing engagement. Employment status, employer-of-record, payroll responsibility, supervision, workplace safety and statutory obligations must be determined from the actual operating model and signed contract, after professional review.

The system must record responsibility allocation per customer contract and worker engagement. It must not infer legal responsibility from a user role or from the fact that YCS manages a worker's profile.

## 4. User roles and permissions

Use central RBAC and organization-level data isolation.

| Role | Permitted scope |
|---|---|
| Candidate | Own documents, own consent records, permitted status and requests |
| Employee | Own employment documents, policies, payslip-related documents as permitted |
| Employer user | Own organization's documents, contracts and verification status |
| Partner user | Own organization's documents, agreements and verification status |
| HR Officer | Employment records and HR documents assigned to authorized scope |
| Recruiter | Candidate documents strictly needed for authorized recruitment workflow |
| Verification Reviewer | Assigned verification cases and evidence needed for review |
| Legal Officer | Contracts, legal templates, legal tasks and restricted case records |
| Compliance Officer | Compliance register, assigned evidence and review workflows |
| Department Manager | Department-level records and assigned compliance tasks |
| Finance Officer | Finance-related contracts, invoices and tax documents as permitted |
| Admin | Operational administration under granted permissions |
| Super Admin | System-level governance, exceptional access subject to audit |

### 4.1 Field-level restrictions
- Identity numbers, tax identifiers, bank details and sensitive personal data must be masked in broad views.
- Medical, disability, background-check or other sensitive records must have a separate purpose-specific permission model and should not be collected unless necessary and lawful.
- Recruiters must not receive unrestricted access to all identity documents.
- Employer users must not see candidate documents unrelated to an authorized application or placement.
- Client supervisors must see only information needed for their operational responsibility.
- Legal case notes and privileged communications must be restricted to designated legal personnel.
- Exports and bulk downloads require explicit permissions and audit logging.

### 4.2 Break-glass access
Exceptional access must:
- Require a documented reason.
- Be time-limited.
- Be approved where practical.
- Trigger a high-priority audit event.
- Be reviewed after use.

Never implement a hidden, unaudited universal access path.

## 5. Document taxonomy

Use configurable categories, not hardcoded one-off upload fields.

### 5.1 Candidate documents
Examples, collected only when relevant:
- Resume/CV.
- Education certificates.
- Skill/training certificates.
- Experience letters.
- Portfolio or work samples.
- Identity/address evidence only where necessary and lawful.
- Work authorization evidence where relevant to a specific role and jurisdiction.
- Offer/placement-related documents.

### 5.2 Employer and corporate documents
Examples:
- Business registration evidence.
- Authorized representative evidence.
- Tax registration details where applicable.
- Registered/business address evidence.
- Purchase order or service request.
- Signed service agreement.
- Approved vacancy authorization.
- Relevant workplace/site information.

### 5.3 Employee and workforce documents
Examples:
- Employment/engagement agreement.
- Joining and onboarding forms.
- Policy acknowledgements.
- Role/site assignment documents.
- Training and safety acknowledgements where relevant.
- Leave or attendance supporting documents, where policy requires.
- Exit, clearance and handover documents.

Avoid collecting medical details or other sensitive information through general-purpose HR forms. If a legitimate legal or safety need exists, use a restricted workflow reviewed by professionals.

### 5.4 Partner and vendor documents
Examples:
- Partner agreement.
- Business registration evidence.
- Authorized representative details.
- Tax and billing information where applicable.
- Service scope and regional authorization.
- Due-diligence evidence.

### 5.5 YCS internal legal documents
- Terms of Service.
- Privacy Policy.
- Cookie Policy.
- Candidate consent notices.
- Employer service agreements.
- Staffing/workforce agreements.
- Partner agreements.
- Training terms.
- Vendor agreements.
- Internal policies and SOPs.
- Legal notices and approved correspondence.
- Board/management approvals where applicable.

## 6. Document registry and lifecycle

### 6.1 Required metadata
Each document record should contain:
- Document UUID.
- Owner entity type and owner entity ID.
- Document category and type.
- Display title and description.
- Storage object reference.
- Original filename and normalized filename.
- MIME type and detected file type.
- File size and checksum/hash.
- Version number and superseded document reference.
- Uploaded by and uploaded timestamp.
- Issued date and expiry date, if applicable.
- Issuer/source and jurisdiction, if relevant.
- Verification status and reviewer.
- Sensitivity classification.
- Retention category and retention review date.
- Consent/purpose reference, where relevant.
- Created/updated timestamps.

Do not put file contents, full identity numbers or secrets in ordinary database logs.

### 6.2 Document statuses
`UPLOADED`, `QUARANTINED`, `PENDING_REVIEW`, `UNDER_REVIEW`, `VERIFIED_INTERNAL`, `REJECTED`, `EXPIRED`, `SUPERSEDED`, `WITHDRAWN`, `ARCHIVED`, `DELETION_PENDING`, `DELETED`.

`VERIFIED_INTERNAL` means only that an authorized YCS reviewer completed the configured internal review. It does not imply government verification or guaranteed authenticity.

### 6.3 Versioning
- New uploads create a new version or a new linked record.
- Preserve the original upload metadata and checksum.
- Never silently replace an approved file.
- Keep reviewer decisions attached to the exact version reviewed.
- Mark old versions as superseded where appropriate.
- Allow authorized users to view version history.
- Restrict downloads of superseded versions unless there is a legitimate need.

### 6.4 File validation and safety
- Allow only configured file types.
- Validate extension, MIME type and file signature.
- Enforce size and page-count limits.
- Rename storage objects using generated identifiers.
- Store files in private buckets by default.
- Scan uploads for malware where an appropriate service is available.
- Quarantine unscanned or suspicious files.
- Prevent executable files and unsafe active content.
- Use safe PDF preview/conversion processes.
- Do not render untrusted HTML or SVG as active content.
- Generate short-lived signed download URLs after authorization.
- Log downloads and bulk exports of sensitive documents.

## 7. Secure storage architecture

Use Supabase Storage private buckets or Cloudflare R2 private storage, according to the approved architecture.

Recommended logical storage areas:
- `candidate-private-documents`
- `employer-private-documents`
- `employee-private-documents`
- `partner-private-documents`
- `legal-contracts`
- `compliance-evidence`
- `public-approved-media` (only for intentionally public assets)

Storage rules:
- No public bucket for identity, employee, candidate or contract documents.
- Object keys must not contain names, phone numbers, email addresses or identity numbers.
- Authorization must be checked server-side before signed URL generation.
- Signed URLs must be short-lived and scoped to a single object/action.
- Apply encryption in transit and at rest through the selected provider.
- Back up critical metadata and files according to the backup policy.
- Test restoration and access controls.
- Record deletion and retention events.

## 8. Verification workflows

### 8.1 Verification types
- Email/mobile account verification (owned by Authentication module).
- Candidate document review.
- Employer/business document review.
- Partner/vendor review.
- Employee onboarding document review.
- Contract signature/status review.
- Other configured checks.

The Legal & Compliance module consumes verification outcomes and evidence; it should not duplicate the authentication provider's OTP state.

### 8.2 Verification workflow
1. A user or authorized staff member submits required information.
2. System validates required metadata and file safety.
3. Case enters the review queue.
4. Reviewer checks the exact document version against configured criteria.
5. Reviewer records outcome, reason, evidence source and review date.
6. If rejected, user receives a safe explanation and resubmission path.
7. If approved, status is updated with reviewer identity and timestamp.
8. Expiry/review reminders are scheduled where relevant.
9. Material changes can trigger re-review.

### 8.3 Verification statuses
`NOT_STARTED`, `SUBMITTED`, `IN_REVIEW`, `ACTION_REQUIRED`, `APPROVED_INTERNAL`, `REJECTED`, `EXPIRED`, `SUSPENDED`.

### 8.4 Reviewer controls
- No self-approval for high-risk cases unless an approved exception exists.
- Two-person review for configured high-risk documents.
- Reviewer checklist must be category-specific.
- Do not expose full document details in email notifications.
- Record reason codes and optional reviewer notes.
- Escalate suspected fraud through a restricted case workflow.
- Do not label a document “authentic” unless a legally and technically valid verification method supports that conclusion.

## 9. Contract and agreement management

### 9.1 Contract categories
- Employer recruitment service agreement.
- Staffing/workforce service agreement.
- Corporate consulting/HR service agreement.
- Partner/referral agreement.
- Training institution agreement.
- Trainer/vendor agreement.
- Employee/worker agreement, where applicable to the operating model.
- Confidentiality agreement.
- Data processing or data-sharing agreement, where needed.
- Other approved contract types.

### 9.2 Contract fields
- Contract UUID and human-readable reference.
- Contract category and title.
- Parties and legal names.
- Authorized signatories and authority evidence.
- Jurisdiction and governing-law metadata.
- Effective date and expiry date.
- Renewal type and notice period.
- Service scope and locations.
- Fee/pricing schedule reference.
- Payment terms reference.
- Employment/responsibility allocation where relevant.
- Data processing and confidentiality terms.
- Attachments and schedules.
- Signature status and evidence.
- Approval history.
- Version and amendment history.
- Contract owner and responsible department.

### 9.3 Contract lifecycle
`DRAFT` → `INTERNAL_REVIEW` → `LEGAL_REVIEW` → `PENDING_SIGNATURE` → `ACTIVE` → `EXPIRING` → `EXPIRED` or `TERMINATED`.

Additional statuses:
`REJECTED`, `SUPERSEDED`, `ON_HOLD`, `RENEWAL_PENDING`.

### 9.4 Signature controls
- Use an approved e-signature provider only after legal review.
- Store provider transaction/reference IDs and completion evidence.
- Validate signer identity and authority according to the chosen process.
- Preserve the exact signed document version.
- Do not draw a signature image and represent it as a legally valid electronic signature.
- Do not claim that a typed name or checkbox is a valid signature for every document type.
- Support manual wet-signature upload and review where appropriate.
- Track amendments as separate versions or linked instruments.

### 9.5 Renewal and expiry
- Configurable reminders before expiry (for example, 90/60/30/7 days).
- Reminders must respect contract-specific notice periods.
- Assign an owner and follow-up task.
- Escalate overdue reviews to Legal/Admin.
- Do not automatically renew or terminate a contract unless a reviewed workflow and explicit authorization exist.

## 10. Policies, legal pages and consent management

### 10.1 Public legal pages
Maintain CMS-controlled pages for:
- Terms of Service.
- Privacy Policy.
- Cookie Policy.
- Candidate Terms/Consent Notice.
- Employer/Corporate Terms.
- Partner Terms.
- Training Terms.
- Accessibility statement, if adopted.
- Other required notices.

Legal pages must be reviewed and approved before publication. A CMS editor must not be able to publish unreviewed legal changes directly.

### 10.2 Versioned policy records
Each policy version should include:
- Policy type.
- Version identifier.
- Language.
- Content reference/hash.
- Effective-from and effective-until dates.
- Draft/review/approved/published/retired status.
- Legal reviewer and approval date.
- Change summary.
- Superseded version reference.

### 10.3 Consent capture
For each consent event, record:
- User/account reference.
- Purpose and consent category.
- Policy version shown.
- Language shown.
- Consent state (granted, declined, withdrawn, not required).
- Timestamp.
- Capture channel.
- Minimal technical evidence needed to demonstrate the event.
- Withdrawal timestamp and method, if applicable.

Requirements:
- Separate necessary service terms from optional marketing consent.
- Do not preselect optional marketing consent.
- Make withdrawal as accessible as granting consent, subject to lawful exceptions.
- Do not bundle unrelated purposes into one checkbox.
- Explain the purpose in plain language.
- Store consent history rather than overwriting it.
- Do not treat continued use as consent where explicit consent is required.
- Ensure translations preserve meaning and are reviewed.

### 10.4 Cookie and tracking consent
- Essential cookies may operate as required for core functionality.
- Non-essential analytics/advertising technologies must follow the applicable consent model.
- Respect user choices and withdrawal.
- Record consent version and timestamp.
- Do not load optional trackers before the required consent signal.
- Provide a persistent way to change preferences.

## 11. Compliance register and task management

### 11.1 Compliance register
Create configurable compliance items with:
- Compliance item name and description.
- Jurisdiction and business activity.
- Applicability status: `APPLICABLE`, `NOT_APPLICABLE`, `UNDER_REVIEW`, `UNKNOWN`.
- Professional reviewer.
- Evidence/reference.
- Effective date and next review date.
- Responsible department/owner.
- Risk level and priority.
- Current status.
- Notes and audit history.

Never mark an item not applicable without recording the reason and reviewer.

### 11.2 Compliance tasks
Task fields:
- Task title and description.
- Related compliance item/contract/document.
- Assigned owner and department.
- Due date and recurrence rule.
- Priority and status.
- Evidence attachment.
- Reviewer and approval.
- Completion timestamp.
- Escalation history.

Task statuses:
`OPEN`, `IN_PROGRESS`, `WAITING_FOR_EVIDENCE`, `PENDING_REVIEW`, `COMPLETED`, `OVERDUE`, `CANCELLED`.

### 11.3 Compliance calendar
- Contract renewals.
- Document expiries.
- Policy review dates.
- Internal review deadlines.
- Professional review milestones.
- Other configured recurring obligations.

Calendar events are reminders, not proof that a statutory filing has been completed.

## 12. Privacy and data-subject request workflows

Provide controlled workflows for:
- Access/request for a copy of personal data.
- Correction/update request.
- Consent withdrawal.
- Erasure/deletion request where applicable.
- Restriction/objection request where applicable.
- Grievance or privacy complaint.
- Data portability where applicable.

Workflow:
1. Receive request through authenticated portal or verified channel.
2. Verify requester authority proportionately.
3. Classify request and jurisdiction.
4. Identify relevant data systems and processors.
5. Assign privacy/legal reviewer.
6. Assess legal basis, retention duties and third-party rights.
7. Approve, partially approve or reject with reason.
8. Execute authorized actions across relevant systems.
9. Record completion and communicate outcome.
10. Retain only the minimum evidence required by approved retention policy.

Do not promise deletion where a lawful retention obligation or legal hold applies. Do not reject a request solely because data exists in a backup; follow the reviewed backup and restoration policy.

## 13. Retention, archival and deletion

### 13.1 Retention policy
Retention periods must be configured by document category, purpose, jurisdiction and applicable law. Do not set one universal retention period for all records.

Each retention rule should include:
- Category and purpose.
- Applicable entity/jurisdiction.
- Retention start event.
- Retention duration or review date.
- Legal basis/source and professional reviewer.
- Legal-hold override.
- Disposal method.
- Approval and audit history.

### 13.2 Deletion workflow
- Mark record `DELETION_PENDING`.
- Check legal hold and retention rule.
- Obtain required approval.
- Delete or cryptographically render inaccessible according to storage/provider capability.
- Handle derived copies, previews, exports and linked records.
- Record deletion evidence without retaining the deleted content.
- Propagate to connected systems where required.
- Apply backup expiry according to documented backup lifecycle.

### 13.3 Legal hold
- Authorized Legal Officer can place a hold with reason and scope.
- Prevent scheduled deletion for in-scope records.
- Record hold owner, start date and review date.
- Release only through an authorized workflow.
- Audit all hold changes.

## 14. Legal templates and document generation

MVP:
- Store professionally reviewed templates.
- Support controlled placeholders.
- Generate drafts from approved data.
- Mark generated documents as drafts until reviewed.
- Preserve template version and input snapshot.
- Restrict template editing and publication.

Potential templates:
- Recruitment service agreement.
- Staffing service agreement.
- Partner agreement.
- NDA/confidentiality agreement.
- Candidate consent notice.
- Offer/engagement document where legally appropriate.
- Training enrollment terms.
- Vendor agreement.

Do not allow AI-generated or automatically populated contract text to become an executed legal agreement without designated human/legal approval. Do not invent clauses or represent templates as legally sufficient in every jurisdiction.

## 15. Data model

Use UUID primary keys, foreign keys, UTC timestamps, soft-state transitions where appropriate and immutable audit events. Keep sensitive document metadata restricted.

### 15.1 Document records
**`document_categories`**
- `id`, `code`, `name`, `description`
- `owner_entity_types`, `sensitivity_level`
- `allowed_mime_types`, `max_file_size`
- `requires_expiry`, `requires_review`
- `retention_rule_id`, `is_active`

**`documents`**
- `id`, `owner_entity_type`, `owner_entity_id`
- `category_id`, `title`, `description`
- `storage_provider`, `storage_bucket`, `storage_object_key`
- `original_filename`, `mime_type`, `file_size_bytes`, `checksum`
- `version_number`, `supersedes_document_id`
- `issued_at`, `expires_at`, `issuer_name`, `jurisdiction`
- `status`, `sensitivity_level`
- `uploaded_by`, `uploaded_at`, `created_at`, `updated_at`

**`document_reviews`**
- `id`, `document_id`, `reviewer_id`
- `review_status`, `reason_code`, `review_notes`
- `evidence_reference`, `reviewed_at`
- `review_checklist_snapshot`

**`document_access_events`**
- `id`, `document_id`, `actor_id`
- `action`, `purpose`, `access_channel`
- `occurred_at`, `safe_metadata`

### 15.2 Verification
**`verification_cases`**
- `id`, `subject_entity_type`, `subject_entity_id`
- `verification_type`, `status`, `risk_level`
- `assigned_reviewer_id`, `submitted_at`, `completed_at`
- `decision_reason`, `review_snapshot`

**`verification_case_documents`**
- `id`, `verification_case_id`, `document_id`
- `requirement_code`, `review_result`

### 15.3 Contracts
**`contracts`**
- `id`, `contract_reference`, `contract_type`
- `party_a_entity_type`, `party_a_entity_id`
- `party_b_entity_type`, `party_b_entity_id`
- `title`, `jurisdiction`, `governing_law_reference`
- `effective_from`, `effective_until`, `renewal_type`
- `notice_period_days`, `status`, `owner_user_id`
- `current_version_id`, `created_at`, `updated_at`

**`contract_versions`**
- `id`, `contract_id`, `version_number`
- `document_id`, `change_summary`
- `review_status`, `approved_by`, `approved_at`
- `created_by`, `created_at`

**`contract_signatures`**
- `id`, `contract_version_id`, `signer_entity_type`, `signer_entity_id`
- `signer_name_snapshot`, `signer_authority_reference`
- `signature_method`, `provider_reference`
- `status`, `signed_at`, `evidence_document_id`

**`contract_events`**
- `id`, `contract_id`, `event_type`
- `actor_id`, `reason`, `event_snapshot`, `created_at`

### 15.4 Policies and consent
**`policy_documents`**
- `id`, `policy_type`, `version`, `language`
- `content_storage_reference`, `content_hash`
- `effective_from`, `effective_until`
- `status`, `legal_reviewer_id`, `approved_at`
- `change_summary`, `supersedes_policy_id`

**`consent_events`**
- `id`, `subject_user_id`, `purpose_code`
- `policy_document_id`, `consent_state`
- `capture_channel`, `language`, `captured_at`
- `withdrawn_at`, `evidence_metadata`

**`cookie_preferences`**
- `id`, `user_id` or privacy-safe anonymous identifier
- `necessary_enabled`, `analytics_enabled`, `marketing_enabled`
- `policy_version`, `updated_at`

### 15.5 Compliance and retention
**`compliance_items`**
- `id`, `code`, `title`, `description`
- `jurisdiction`, `business_activity`
- `applicability_status`, `risk_level`, `status`
- `owner_user_id`, `professional_reviewer_id`
- `source_reference`, `last_reviewed_at`, `next_review_at`

**`compliance_tasks`**
- `id`, `compliance_item_id`, `related_entity_type`, `related_entity_id`
- `title`, `description`, `assigned_to`
- `due_at`, `priority`, `status`
- `completed_at`, `reviewed_by`, `evidence_document_id`

**`retention_rules`**
- `id`, `category_code`, `purpose_code`, `jurisdiction`
- `retention_trigger`, `duration_value`, `duration_unit`
- `legal_basis_reference`, `reviewer_id`
- `legal_hold_allowed`, `is_active`

**`legal_holds`**
- `id`, `scope_type`, `scope_reference`
- `reason`, `placed_by`, `placed_at`
- `review_at`, `released_by`, `released_at`, `status`

**`data_subject_requests`**
- `id`, `requester_user_id`, `request_type`
- `received_at`, `verification_status`, `status`
- `assigned_reviewer_id`, `decision_reason`
- `completed_at`, `response_reference`

### 15.6 Governance and audit
- `legal_template_versions`
- `legal_review_requests`
- `compliance_applicability_reviews`
- `document_deletion_requests`
- `document_deletion_events`
- `legal_case_records` (restricted)
- `legal_case_access_events`
- `compliance_audit_events`
- `legal_approval_requests`

Use database constraints and indexes for owner references, document versions, expiry queues, contract status, consent history and task due dates. Avoid unrestricted polymorphic foreign keys where referential integrity can be implemented through explicit owner tables or validated service-layer rules.

## 16. API design

Use REST under `/api/v1`. All document access and workflow transitions must be authorized server-side.

### 16.1 Documents
- `POST /legal/documents/upload-intents`
- `POST /legal/documents/complete-upload`
- `GET /legal/documents`
- `GET /legal/documents/{id}`
- `GET /legal/documents/{id}/download`
- `POST /legal/documents/{id}/submit-review`
- `POST /legal/documents/{id}/reviews`
- `POST /legal/documents/{id}/versions`
- `POST /legal/documents/{id}/deletion-requests`

### 16.2 Verification
- `POST /legal/verification-cases`
- `GET /legal/verification-cases`
- `GET /legal/verification-cases/{id}`
- `POST /legal/verification-cases/{id}/assign`
- `POST /legal/verification-cases/{id}/decision`
- `POST /legal/verification-cases/{id}/request-information`

### 16.3 Contracts
- `POST /legal/contracts`
- `GET /legal/contracts`
- `GET /legal/contracts/{id}`
- `POST /legal/contracts/{id}/versions`
- `POST /legal/contracts/{id}/submit-review`
- `POST /legal/contracts/{id}/approve`
- `POST /legal/contracts/{id}/signature-events`
- `POST /legal/contracts/{id}/renewal-review`
- `POST /legal/contracts/{id}/terminate`

### 16.4 Policies and consent
- `GET /legal/policies/current`
- `GET /legal/policies/{type}/versions`
- `POST /legal/policies/{id}/submit-review`
- `POST /legal/policies/{id}/approve`
- `POST /legal/policies/{id}/publish`
- `POST /legal/consent-events`
- `GET /legal/consent-events/me`
- `POST /legal/consent-events/{id}/withdraw`
- `GET /privacy/cookie-preferences`
- `PUT /privacy/cookie-preferences`

### 16.5 Compliance and privacy requests
- `GET /legal/compliance-items`
- `POST /legal/compliance-items`
- `POST /legal/compliance-items/{id}/applicability-review`
- `POST /legal/compliance-tasks`
- `POST /legal/compliance-tasks/{id}/complete`
- `POST /privacy/data-subject-requests`
- `GET /privacy/data-subject-requests`
- `POST /privacy/data-subject-requests/{id}/decision`
- `POST /legal/holds`
- `POST /legal/holds/{id}/release`

### 16.6 API standards
- Validate ownership and permission on every request.
- Use signed upload/download URLs with short expiry.
- Enforce file limits and allowlists.
- Use idempotency for upload completion, signature events and deletion requests.
- Use explicit state-transition services.
- Do not accept client-supplied reviewer or approver identity.
- Do not expose private storage keys.
- Apply rate limits and abuse protection.
- Return safe errors and avoid leaking whether another user's document exists.
- Maintain OpenAPI schemas and audit every privileged transition.

## 17. User interface and page requirements

### 17.1 User-facing portal
- My Documents.
- Upload Document.
- Document Status and Review Feedback.
- Contract/Policy Acknowledgements.
- Consent and Privacy Preferences.
- Privacy Request Submission and Status.
- Secure document download.

### 17.2 Staff workspace
- Document Review Queue.
- Verification Case Detail.
- Contract Register and Detail.
- Contract Expiry Calendar.
- Compliance Register.
- Compliance Task Board.
- Policy Version Review.
- Data Subject Request Queue.
- Legal Hold Management.
- Audit and Export Activity.

### 17.3 Admin settings
- Document category configuration.
- File limits and MIME allowlist.
- Verification checklist configuration.
- Retention rule configuration.
- Contract type and reminder configuration.
- Policy publication permissions.
- Jurisdiction and business activity configuration.
- Role and field-level access settings.

### 17.4 UX requirements
- Clearly distinguish “uploaded”, “under review” and “verified internally”.
- Show who must take the next action.
- Provide clear rejection reasons without exposing internal risk signals.
- Display expiry dates and reminders.
- Show policy version and language before consent.
- Support English, Bengali and Hindi at launch.
- Provide accessible labels, keyboard navigation, focus states and screen-reader status announcements.
- Never display sensitive document previews in public pages or shared devices by default.

## 18. Notifications and escalation

Trigger notifications for:
- Upload received.
- Additional information requested.
- Document approved/rejected.
- Document approaching expiry.
- Contract approaching expiry or renewal notice date.
- Contract awaiting signature.
- Policy update requiring acknowledgement.
- Compliance task assigned/due/overdue.
- Data-subject request received/updated.
- Legal hold placed/released.
- Deletion request approved/rejected/completed.

Notifications must contain minimal information and link to an authenticated page. Do not attach identity documents or legal case notes to ordinary email.

Escalation:
- Assign an owner and backup owner.
- Escalate overdue high-risk items to the designated manager.
- Keep an escalation history.
- Do not automatically declare a breach or legal violation from a missed task; flag it for qualified review.

## 19. Reporting and analytics

MVP reports:
- Documents by status/category.
- Pending verification queue and age.
- Documents expiring within configurable periods.
- Active/expiring/expired contracts.
- Contracts awaiting signature.
- Compliance tasks by status and owner.
- Policy acknowledgement coverage.
- Consent history and withdrawals.
- Privacy request status and completion.
- Deletion requests and legal holds.
- Access/download/export audit summary.

Reports must be permission-filtered and must not expose raw document contents or sensitive identifiers. Do not describe an operational completion percentage as a legal compliance score unless a qualified methodology has been reviewed and approved.

## 20. Security, privacy and audit requirements

- Private storage by default.
- Server-side RBAC and owner-level access checks.
- Supabase RLS as defense in depth.
- Encryption in transit and at rest.
- Short-lived signed URLs.
- File type and signature validation.
- Malware quarantine/scanning where supported.
- Rate limiting on upload and download endpoints.
- Audit upload, preview, download, export, review, approval, sharing, deletion and access changes.
- Field-level masking for identity and tax information.
- No sensitive values in application logs, analytics or error messages.
- No public indexing of private documents.
- No document URLs in public page metadata.
- Restrict bulk export and require reason.
- Test tenant/organization isolation.
- Document retention and deletion must cover derived copies and connected systems.
- Maintain incident response procedures for suspected data exposure.
- Require MFA for privileged legal/compliance/admin access where supported.

## 21. Testing and acceptance criteria

### 21.1 Unit tests
- Document category and file-limit validation.
- MIME/signature mismatch handling.
- Document version creation and supersession.
- Verification state transitions.
- Contract effective/expiry and reminder calculations.
- Consent version association and withdrawal.
- Retention rule evaluation.
- Legal hold override.
- Role and field-level permission evaluation.

### 21.2 Integration tests
- Upload intent → private upload → completion → quarantine/review.
- Reviewer approves exact version → audit event.
- Rejected document → user resubmission flow.
- Contract draft → legal review → approval → signature evidence → active.
- Contract expiry reminder → assigned task.
- Policy publication → consent/acknowledgement event.
- Consent withdrawal → preference update.
- Privacy request → review → authorized execution record.
- Retention task → legal hold prevents deletion.
- Deletion approval → storage deletion and audit record.

### 21.3 Security tests
- User A cannot view User B's documents.
- Employer A cannot access Employer B's contracts.
- Recruiter cannot access restricted employee/legal documents.
- Expired signed URL cannot retrieve a private file.
- Public bucket or direct object URL cannot expose private documents.
- MIME spoofing and unsafe file types are rejected/quarantined.
- Client cannot self-approve verification or contract review.
- Unauthorized user cannot publish legal policy.
- Consent records cannot be silently overwritten.
- Legal hold cannot be bypassed by ordinary deletion.
- Bulk export is denied without permission and reason.

### 21.4 Acceptance criteria
1. Authorized users can upload permitted documents to private storage.
2. File metadata, checksum, owner and version are recorded.
3. Reviewers can approve/reject with reason and audit history.
4. Internal review is not misrepresented as government verification.
5. Contract records preserve versions, approvals and signature evidence.
6. Expiry and renewal reminders create traceable tasks.
7. Public legal policies have version, language and approval status.
8. Consent is purpose-specific, versioned and withdrawable where applicable.
9. Compliance items record jurisdiction, applicability and reviewer.
10. Privacy requests have a controlled workflow.
11. Retention and deletion respect legal holds.
12. Sensitive documents are never publicly accessible.
13. All access and privileged actions are auditable.
14. Organization-level data isolation tests pass.
15. Lint, typecheck, tests and production build pass.

## 22. Phased implementation roadmap

### Phase 1 — Secure document foundation
- Document categories and metadata.
- Private storage and upload validation.
- Document registry and versioning.
- Basic review queue.
- Access audit events.
- Candidate/employer/partner/employee document views.

### Phase 2 — Contracts and consent
- Contract register and versioning.
- Expiry/renewal reminders.
- Public policy version management.
- Consent event capture and preferences.
- Legal review and publication approvals.

### Phase 3 — Compliance operations
- Compliance register and applicability reviews.
- Task assignment and calendar.
- Privacy request workflow.
- Retention rules and deletion approval.
- Legal hold workflow.
- Reporting and export controls.

### Phase 4 — Advanced assurance
- Approved e-signature integration.
- External verification integrations after due diligence.
- Advanced malware scanning and document classification.
- Country-specific compliance modules.
- Professional audit evidence exports.

### International activation gate
International recruitment and country-specific employment workflows remain disabled until:
- Each target country and activity is identified.
- Local legal advice is obtained.
- Required licences/registrations are confirmed.
- Immigration/work authorization responsibilities are documented.
- Contracts and privacy/data-transfer terms are reviewed.
- Tax, payroll and payment arrangements are validated.
- Country-specific operational controls and support are ready.
- YCS owner explicitly approves activation.

## 23. Implementation instructions for Claude Code

Before coding:
1. Inspect repository, project documents and current schema.
2. Map existing users, organizations, candidates, employees, employers, partners, contracts, storage, consent, audit and RBAC services.
3. Identify existing file upload/download components and provider configuration.
4. Confirm Supabase/R2 storage architecture and private-bucket policies.
5. Create a document classification and permission matrix.
6. Identify professional-review dependencies and mark them as configuration blockers.
7. Produce a migration plan and threat model before exposing document routes.

Implementation order:
1. Create document categories and secure document metadata schema.
2. Implement private upload intents and upload completion validation.
3. Add file quarantine/scanning integration where available.
4. Implement versioned document registry and access audit.
5. Implement reviewer queue and internal verification status.
6. Implement contract register, versions, approval and expiry reminders.
7. Implement policy versioning and consent events.
8. Implement compliance register and task workflow.
9. Implement privacy request, retention, deletion and legal hold flows.
10. Build role-specific pages and notifications.
11. Add reporting, localization and accessibility.
12. Add RLS, integration, security and end-to-end tests.
13. Document operational runbooks and professional-review blockers.

### Non-negotiable engineering rules
- Private documents must never be stored in public buckets.
- Never trust a client-provided owner ID without authorization checks.
- Never expose raw storage object keys or long-lived public URLs.
- Never label an internal review as government verification.
- Never allow a user to approve their own high-risk verification by default.
- Never overwrite a document version that has already been reviewed.
- Never publish a legal policy without the required approval.
- Never silently overwrite consent history.
- Never delete records while a valid legal hold is active.
- Never hardcode universal retention periods or statutory obligations.
- Never enable international recruitment without the activation gate.
- Never use AI output as final legal advice or an executed contract without human review.
- Do not invent laws, licences, statutory deadlines or compliance status.
- Do not seed production with fake identity documents or legal records.

### Claude Code master prompt

> Implement the YCS Legal, Documents & Compliance module using this specification and the existing repository architecture. First inspect the project and map existing authentication, RBAC, organization, candidate, employer, employee, partner, contract, storage, consent, notification and audit services. Reuse canonical records and do not create duplicate identity or organization sources of truth.
>
> Build a private document registry with category configuration, strict file validation, secure upload/download, versioning, reviewer queues, internal verification statuses, contract register and versioning, approval/signature evidence, expiry reminders, legal policy versioning, purpose-specific consent history, compliance register/tasks, privacy request workflow, retention rules, deletion approvals and legal holds.
>
> Enforce server-side authorization, organization-level isolation, field-level restrictions, private storage and short-lived signed URLs. Audit upload, preview, download, export, review, approval, policy publication, consent changes, deletion and legal hold actions. Do not describe internal review as government verification. Do not expose sensitive values in logs or notifications.
>
> Keep legal, tax, retention and jurisdiction-specific requirements configurable and clearly marked for qualified professional review. Do not invent legal rules, claim statutory compliance, activate international recruitment, or treat AI-generated text as final legal advice. Add comprehensive unit, integration, RLS, security and end-to-end tests. Run lint, typecheck, tests and production build. Report migrations, permissions, storage policies, environment variables, unresolved professional-review blockers and known limitations. Do not claim completion for unimplemented or untested functionality.

## 24. Professional review and launch checklist

Before production:
- [ ] Indian legal professional reviews public terms, privacy notices, contracts and employment/staffing workflows.
- [ ] Qualified CA reviews finance/tax document requirements and retention needs.
- [ ] Privacy/data-protection review confirms purposes, notices, consent and request handling.
- [ ] Applicable business/recruitment/staffing registrations and licences are assessed.
- [ ] Contract responsibility allocation is explicit for each service model.
- [ ] Document categories and collection purposes are approved.
- [ ] Retention and deletion schedule is approved.
- [ ] Private storage, RLS and signed URL expiry are tested.
- [ ] Access logs and privileged access reviews are enabled.
- [ ] Backup and restore tests include critical document metadata and files.
- [ ] Staff training and reviewer SOPs are completed.
- [ ] Owner approves production activation.

---

**End of Document 17 — Legal, Documents & Compliance**
