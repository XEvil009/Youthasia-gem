# 09 — Employer & Corporate Portals
## Youthasia Consultancy Services (YCS)

**Document type:** Product and engineering specification  
**Status:** Implementation blueprint  
**Primary market:** West Bengal, India  
**Initial languages:** English, Bengali, Hindi  
**Initial currency:** INR  
**Architecture:** Next.js + React + TypeScript, Supabase PostgreSQL/Auth/Storage, modular monolith, API-first

---

## 1. Purpose and scope

The Employer & Corporate Portals provide verified organizations with a secure workspace to engage YCS for recruitment, staffing, workforce solutions, HR outsourcing, payroll-related services, and other approved offerings.

The portal must support different organization sizes and service relationships, from a small employer with one authorized contact to a corporate client with multiple branches, departments, and users.

The portal is an organization workspace, not a public job-posting system. Employers may submit vacancy requests and participate in recruitment, but YCS retains the required approval and publication controls defined in the Jobs & Recruitment module.

### 1.1 MVP outcomes

An authorized employer or corporate client must be able to:

1. Register an organization account or accept an invitation to join an existing organization.
2. Create and maintain an organization profile.
3. Submit business and verification information.
4. Add branches, departments, and authorized team members.
5. Request recruitment or staffing services.
6. Submit vacancy and workforce requirements.
7. Track request and job-approval progress.
8. Review candidates explicitly shared for an authorized vacancy.
9. Participate in interviews and submit permitted feedback.
10. View agreed service records, contracts, invoices, and payment status where those modules are enabled.
11. Communicate with YCS through approved channels.
12. Manage organization users, roles, notifications, and account settings.

### 1.2 Out of scope for MVP

- Unrestricted candidate database search.
- Direct public publication of employer jobs without YCS approval.
- Full enterprise HRMS or ERP replacement.
- Automated payroll disbursement unless separately implemented and approved.
- Complex procurement, purchase-order, or vendor-management workflows.
- International employer onboarding until country-specific readiness is approved.
- Multi-entity consolidated finance beyond the implemented accounting scope.
- Custom enterprise workflows that have not been configured and tested.

---

## 2. Account and organization model

### 2.1 Distinguish user accounts from organizations

A person authenticates through an individual user account. That user may be a member of one or more organizations, subject to YCS policy.

An organization is a separate business record with its own:
- Legal and display names.
- Registration and verification information.
- Addresses and branches.
- Authorized members.
- Recruitment requests and vacancies.
- Contracts and service relationships.
- Billing records.
- Audit history.

Do not store organization-specific permissions directly as global user roles. Use organization membership and scoped permissions.

### 2.2 Organization types

Initial supported types:
- Private company.
- Public company.
- Partnership.
- Limited Liability Partnership (LLP).
- Sole proprietorship.
- Startup.
- Non-profit / trust / society.
- Educational institution.
- Government or public-sector organization, if YCS approves the workflow.
- Other / custom organization type.

The organization type is descriptive and must not be treated as proof of legal registration or authority.

### 2.3 Account categories

Support:
- Employer.
- Corporate client.
- International employer (future, disabled initially).

The same organization may use more than one YCS service category if approved. Avoid duplicate organization records when the same legal entity uses multiple services.

### 2.4 Organization lifecycle

Suggested states:

| State | Meaning |
|---|---|
| `draft` | Registration started but not submitted |
| `pending_verification` | Submitted for review |
| `changes_requested` | Additional information required |
| `verified` | Organization verification completed |
| `active` | Approved to use enabled services |
| `restricted` | Some actions limited |
| `suspended` | Access temporarily disabled |
| `rejected` | Verification not approved |
| `closed` | Organization account closed |

Verification and service activation should be separate. A verified organization may still need a service agreement or vacancy authorization before using a particular service.

---

## 3. Organization registration and onboarding

### 3.1 Entry points

- Employer registration from the public website.
- Corporate enquiry form.
- Invitation from an authorized YCS staff member.
- Invitation to join an existing organization.
- Admin-created organization record for an approved business relationship.

Do not create a second organization when an invitation matches an existing verified organization. Route possible duplicates to a review workflow.

### 3.2 Registration steps

Recommended flow:

1. User creates or signs in to an individual account.
2. User selects “Create organization” or “Join an organization”.
3. User enters basic organization details.
4. User enters primary business contact details.
5. User provides required verification information.
6. User reviews the privacy notice and applicable consent.
7. User submits the organization for verification.
8. YCS reviews the information and may request changes.
9. Authorized YCS staff approves or rejects verification.
10. Organization is activated for the approved services.
11. Organization owner invites additional authorized users.

### 3.3 Organization registration fields

| Field | Requirement | Notes |
|---|---|---|
| Legal organization name | Required | As represented in submitted records |
| Display / trading name | Optional | Public-facing name |
| Organization type | Required | Controlled list |
| Industry | Required | Shared industry taxonomy |
| Website | Optional | Validate URL |
| Country | Required | India initially |
| Registered address | Conditional | Collect according to verification need |
| Operating address | Recommended | May differ from registered address |
| Primary contact name | Required | Individual account reference where possible |
| Business email | Required | Verify contact channel |
| Business phone | Configurable | Verify where required |
| Approximate workforce size | Optional | Use ranges |
| Service interests | Required | Recruitment, staffing, HR, etc. |
| Organization description | Optional | Sanitize content |
| Referral source | Optional | CRM linkage |

Avoid collecting bank account credentials, personal identity numbers, or other sensitive data in general profile fields. If specific documents are required for verification or payment, use restricted document workflows.

### 3.4 Verification documents

Document requirements must be configurable by organization type and reviewed by authorized YCS staff. Possible evidence includes:
- Business registration evidence.
- Tax registration evidence where relevant.
- Proof of business address.
- Authorization letter for the representative.
- Other approved supporting documents.

Do not require every document for every organization. Collect only what is necessary for the stated verification purpose.

All submitted documents must be stored privately, validated, and accessible only to authorized reviewers. Verification must not be represented as legal certification or a guarantee of business reliability.

---

## 4. Organization profile and workspace

### 4.1 Organization profile

Sections:
1. Overview.
2. Legal and business details.
3. Industry and organization type.
4. Registered and operating addresses.
5. Website and public contact details.
6. Branches and locations.
7. Departments.
8. Organization members.
9. Verification status.
10. Service relationships.
11. Documents.
12. Activity and audit history, scoped to the viewer.

### 4.2 Organization dashboard

Dashboard content:
- Organization verification state.
- Service activation status.
- Pending actions and requested corrections.
- Open recruitment requests.
- Active vacancies and publication states.
- Candidate shortlists awaiting review.
- Upcoming interviews.
- Open support tickets.
- Contract and invoice summaries, if enabled.
- Recent organization activity.

All metrics must come from real, permission-scoped records. Do not display fabricated client counts, candidate counts, or hiring performance.

### 4.3 Dashboard role differences

- Organization Owner: full organization-level overview and member management.
- Organization Admin: operational overview and configured administration.
- Recruitment Manager: vacancies, candidate shortlists, interviews, and recruitment progress.
- HR Manager: workforce or HR-related services enabled for the organization.
- Finance User: invoices, payment records, and billing documents.
- Viewer: read-only access to explicitly permitted sections.

---

## 5. Organization branches and departments

### 5.1 Branches

Support multiple operating locations:
- Branch name/code.
- Address.
- City, state, country.
- Contact details.
- Branch manager.
- Active/inactive state.
- Optional cost centre or internal reference.

Branch-level access may be introduced progressively. In the MVP, branch records can be managed centrally while preserving branch references on recruitment requests and workforce assignments.

### 5.2 Departments

Support:
- Department name.
- Department code.
- Parent department, if hierarchical structure is enabled.
- Department head.
- Branch association.
- Active/inactive state.

Do not create an unlimited hierarchy before there is a real operational need. Use a simple parent-child model and validate cycles if hierarchy is enabled.

---

## 6. Organization members and access management

### 6.1 Membership lifecycle

- Invitation created.
- Invitation sent.
- Invitation accepted.
- Membership active.
- Membership suspended.
- Membership removed.

Invitations must expire and be single-use. The invited person must authenticate before joining. A user must not gain membership merely by knowing an organization ID.

### 6.2 Organization roles

Suggested initial roles:

| Role | Main permissions |
|---|---|
| Organization Owner | Organization settings, member administration, service requests, broad organization access |
| Organization Admin | Manage permitted organization settings and members |
| Recruitment Manager | Vacancy requests, candidate review, interview coordination |
| HR Manager | Workforce and HR-related services, if enabled |
| Finance User | Billing, invoices, payment status, financial documents |
| Department Manager | Scoped access to assigned department or branch |
| Viewer | Read-only access to explicitly permitted areas |

Use permissions as the actual enforcement mechanism. Role names are reusable permission bundles, not hard-coded authorization checks throughout the codebase.

### 6.3 Permission examples

- `organization.profile.read`
- `organization.profile.update`
- `organization.members.read`
- `organization.members.invite`
- `organization.members.manage`
- `organization.branches.manage`
- `organization.departments.manage`
- `organization.verification.submit`
- `organization.documents.read`
- `organization.documents.upload`
- `recruitment.request.create`
- `recruitment.request.read`
- `recruitment.request.update`
- `recruitment.candidates.read`
- `recruitment.feedback.submit`
- `recruitment.interviews.manage`
- `billing.invoices.read`
- `billing.payments.read`
- `support.tickets.manage`

Do not grant billing or private candidate-data permissions automatically to every organization member.

### 6.4 Owner protection

- Require a verified account and appropriate authorization to transfer ownership.
- Prevent accidental removal of the only active owner.
- Require confirmation and audit logging for ownership changes.
- Provide a recovery path through YCS Admin if the owner loses access.
- Do not allow an organization member to promote themselves to Owner.

---

## 7. Employer and corporate service catalogue

Show only services YCS has actually enabled and is prepared to deliver.

Initial service categories:
- Permanent recruitment.
- Temporary staffing.
- Contract staffing.
- Executive search.
- IT and technical recruitment.
- General workforce solutions.
- HR outsourcing and consulting.
- Payroll and workforce management.
- Training and skill development.
- Custom service enquiry.

Each service page or request form should explain:
- Service overview.
- Intended customer type.
- Information required to request it.
- What happens after submission.
- Whether a consultation or agreement is required.
- Any known limitations.

Do not publish unapproved pricing, service-level guarantees, or claims about legal responsibility.

---

## 8. Recruitment and vacancy requests

### 8.1 Request types

- Single vacancy.
- Multiple vacancies.
- Bulk hiring.
- Executive search.
- Temporary workforce requirement.
- Contract workforce requirement.
- Replacement hiring.
- Confidential recruitment request.

### 8.2 Recruitment request fields

- Organization ID.
- Requesting member.
- Contact person.
- Service type.
- Job title(s).
- Number of vacancies.
- Industry and department.
- Job description / responsibilities.
- Required and preferred skills.
- Qualification.
- Experience range.
- Employment type.
- Work mode.
- Work location(s).
- Salary / compensation range, if approved to share.
- Expected joining date.
- Hiring timeline.
- Shift or schedule.
- Required documents, where lawful and relevant.
- Confidentiality level.
- Additional notes.
- Related branch / department.
- Authorization confirmation.

Allow draft and submission. A submitted request must be immutable in its original version; edits should create a new version or an auditable change record.

### 8.3 Request statuses

| Status | Meaning |
|---|---|
| `draft` | Not submitted |
| `submitted` | Received by YCS |
| `under_review` | YCS reviewing details |
| `information_required` | More details needed |
| `proposal_preparation` | Service scope or proposal being prepared |
| `awaiting_agreement` | Agreement or authorization pending |
| `approved` | Approved for operational processing |
| `in_progress` | Recruitment/staffing underway |
| `on_hold` | Temporarily paused |
| `completed` | Service request completed |
| `cancelled` | Cancelled with recorded reason |
| `rejected` | Not accepted by YCS |

A request being approved does not automatically publish a job. It must pass the Jobs module's authorization and publication workflow.

### 8.4 Request tracking

The organization dashboard should show:
- Request reference.
- Request type.
- Submission date.
- Current status.
- YCS point of contact, if assigned.
- Pending action.
- Related jobs.
- Last update.

Do not show internal YCS notes or confidential commercial discussions unless explicitly designated as organization-visible.

---

## 9. Candidate review and employer participation

### 9.1 Controlled candidate sharing

Employers may review only candidate profiles that YCS has shared for an authorized vacancy or service workflow.

The shared candidate view may include:
- Candidate reference.
- Relevant experience summary.
- Skills and qualifications relevant to the vacancy.
- Candidate-selected CV or approved document.
- Application status visible to the employer.
- Interview availability or scheduling details where shared.

Do not expose:
- Private contact details unless necessary and authorized.
- Candidate documents unrelated to the vacancy.
- Internal recruiter notes.
- Other applications.
- Sensitive personal information.
- Private candidate preferences unrelated to the job.

### 9.2 Employer actions

Where enabled, employer users may:
- Review a shared candidate profile.
- Mark a candidate as reviewed.
- Submit structured feedback.
- Request an interview.
- Provide interview availability.
- Record a selection recommendation.
- Request clarification through YCS.

Employer feedback is not necessarily the final application status. YCS recruitment staff must record the authoritative workflow transition.

### 9.3 Candidate-data access audit

Record:
- Which organization member accessed the shared profile.
- Which candidate/application was accessed.
- Timestamp.
- Action type (view, download, feedback, etc.).
- Authorized vacancy or purpose.

Do not log the full CV contents or unnecessary sensitive data.

---

## 10. Interview coordination

Employer users with permission may:
- View proposed interview slots.
- Confirm or request changes.
- Provide interviewer details.
- View confirmed schedule and permitted meeting information.
- Submit interview feedback through the approved form.

Requirements:
- All interviews link to an application and job.
- Use a clear time zone.
- Rescheduling and cancellation must be recorded.
- Meeting links must be visible only to authorized participants.
- External calendar or video integrations must use official APIs and explicit authorization.
- If an integration is not configured, support manual scheduling without claiming that an external meeting was created.

The Interview module remains responsible for the interview record and scheduling state. Employer Portal should present a scoped view, not a duplicate interview database.

---

## 11. Contracts, service agreements, and documents

### 11.1 Agreement visibility

The portal may display:
- Agreement reference.
- Service type.
- Parties.
- Effective date.
- Expiry / renewal date.
- Current status.
- Authorized downloadable copy.
- Pending signature or action.

Only authorized users may access legal and commercial documents. Finance Users do not automatically receive access to all HR or candidate documents.

### 11.2 Agreement workflow

Possible states:
- Draft.
- Under review.
- Awaiting approval.
- Awaiting signature.
- Active.
- Expiring.
- Expired.
- Terminated.
- Superseded.

The Legal module owns the authoritative agreement record and version history. Employer Portal displays the permitted fields and actions.

### 11.3 Digital signatures

If electronic signing is introduced:
- Use a reviewed provider and legally appropriate workflow.
- Record signer identity, authorization, document version, timestamp, and provider evidence.
- Do not simulate a legally binding signature with a simple checkbox.
- Require qualified legal review for the relevant jurisdiction.

### 11.4 Organization document vault

Categories may include:
- Organization verification documents.
- Authorization letters.
- Service agreements.
- Purchase orders, if supported.
- Invoices and receipts.
- Other approved business documents.

Use private storage, file validation, short-lived signed URLs, access audit, retention controls, and malware scanning/quarantine where available.

---

## 12. Billing and payment views

The Finance module owns invoices, payments, refunds, and ledger records. Employer Portal provides an authorized organization-scoped view.

Potential features:
- Invoice list.
- Invoice detail and PDF.
- Due date.
- Amount and currency.
- Tax breakdown where applicable.
- Payment status.
- Payment history.
- Receipt download.
- Payment initiation through the approved provider.
- Dispute or billing enquiry.

Rules:
- Initial currency INR.
- Display taxes only from approved finance calculations.
- Do not calculate or promise tax treatment in the browser.
- Payment confirmation must be verified server-side through provider callbacks/webhooks.
- Never store raw card data.
- Prevent duplicate payment processing through idempotency.
- Refunds require the configured approval process.
- GST, TDS, and accounting treatment require qualified CA review.

Do not expose invoices belonging to another organization or unrelated legal entity.

---

## 13. CRM, support, and communication

### 13.1 CRM integration

Employer organization and contact records should link to CRM:
- Lead source.
- Enquiry history.
- Assigned YCS account manager.
- Follow-up tasks.
- Meeting history.
- Service interests.
- Conversion status.

Do not duplicate CRM contact histories in the Employer Portal database. Use domain references and authorized read models.

### 13.2 Support

Employer users may:
- Create a support ticket.
- Choose a category and priority where permitted.
- Link a ticket to a request, job, invoice, or organization.
- Attach a validated private file.
- View permitted replies and ticket status.

Ticket access must be organization-scoped. A ticket created by one member may be visible to other organization members only according to the configured sharing policy.

### 13.3 Communication channels

- In-app notifications.
- Transactional email.
- WhatsApp Business only with applicable consent and approved templates.
- Phone or meeting records entered by authorized staff.
- Future portal messaging, if implemented.

Do not expose private staff contact details or candidate contact information through broad organization notifications.

---

## 14. Organization settings and preferences

Settings may include:
- Display name and profile information.
- Business contact details.
- Language preference.
- Time zone.
- Notification preferences.
- Member invitations and roles.
- Branches and departments.
- Privacy and consent.
- Security and active sessions.
- Account closure request.

Essential security, legal, billing, and service notices must remain deliverable. Optional marketing messages should have separate controls.

---

## 15. Suggested routes and page structure

Use Next.js App Router and the existing project route conventions.

```text
/app
  /(employer-auth)
    /register/employer
    /organization-invitation/[token]
  /(organization)
    /organization
      /page                         # Organization dashboard
      /profile
      /verification
      /branches
      /departments
      /members
      /services
      /requests
        /page
        /new
        /[requestId]
      /jobs
        /page
        /[jobId]
      /candidates
        /page
        /[candidateShareId]
      /interviews
        /page
        /[interviewId]
      /agreements
        /page
        /[agreementId]
      /documents
      /billing
        /page
        /invoices/[invoiceId]
      /support
      /settings
        /page
        /notifications
        /security
        /privacy
```

Every route must enforce server-side organization membership and permission checks. A route parameter containing an organization ID is not proof of membership.

---

## 16. Suggested data model

Use UUID primary keys, UTC timestamps, foreign keys, indexes, migrations, and explicit delete behavior.

### 16.1 Core organization tables

**`organizations`**
- `id`
- `legal_name`
- `display_name`
- `organization_type`
- `industry_id`
- `website`
- `country_code`
- `registered_address`
- `operating_address`
- `workforce_size_range`
- `description`
- `verification_status`
- `account_status`
- `created_by`
- timestamps

**`organization_members`**
- `id`
- `organization_id`
- `user_id`
- `membership_status`
- `joined_at`
- `invited_by`
- `created_at`
- unique constraint on `(organization_id, user_id)`

**`organization_roles`**
- `id`
- `organization_id` (nullable for reusable system roles)
- `role_key`
- `role_name`
- `description`

**`organization_permissions`**
- `id`
- `permission_key`
- `description`

**`organization_member_roles`**
- `id`
- `membership_id`
- `role_id`

**`organization_invitations`**
- `id`
- `organization_id`
- `email`
- `invited_role`
- `token_hash`
- `expires_at`
- `accepted_at`
- `revoked_at`
- `invited_by`
- timestamps

**`organization_branches`**
- `id`
- `organization_id`
- `branch_code`
- `name`
- `address`
- `city`
- `state`
- `country_code`
- `manager_user_id`
- `status`
- timestamps

**`organization_departments`**
- `id`
- `organization_id`
- `branch_id` (nullable)
- `parent_department_id` (nullable)
- `department_code`
- `name`
- `head_user_id`
- `status`
- timestamps

**`organization_verification_documents`**
- `id`
- `organization_id`
- `document_type`
- `storage_key`
- `original_filename`
- `mime_type`
- `file_size`
- `review_status`
- `reviewed_by`
- `reviewed_at`
- `review_note`
- timestamps

**`organization_verification_history`**
- `id`
- `organization_id`
- `previous_status`
- `new_status`
- `reason`
- `actor_id`
- `created_at`

### 16.2 Service and request tables

**`organization_service_requests`**
- `id`
- `organization_id`
- `request_reference`
- `request_type`
- `service_type`
- `status`
- `request_owner_user_id`
- `assigned_ycs_user_id`
- `submitted_at`
- `approved_at`
- `completed_at`
- timestamps

**`organization_service_request_versions`**
- `id`
- `service_request_id`
- `version_number`
- `request_payload`
- `submitted_by`
- `submitted_at`

**`organization_service_request_comments`**
- `id`
- `service_request_id`
- `author_id`
- `visibility_scope`
- `comment`
- timestamps

Use the Jobs domain's `jobs` and `job_authorizations` records for vacancies. Do not create a parallel job table inside the Employer Portal.

### 16.3 Access and audit tables

**`organization_access_audit`**
- `id`
- `organization_id`
- `actor_user_id`
- `target_type`
- `target_id`
- `action`
- `purpose_reference`
- `request_id`
- `created_at`

**`organization_member_activity`**
- `id`
- `organization_id`
- `membership_id`
- `activity_type`
- `metadata`
- `created_at`

Sensitive metadata must be minimized and redacted.

### 16.4 Domain ownership rules

- Legal module owns agreements and legal versions.
- Finance module owns invoices, payments, refunds, and ledger entries.
- Jobs module owns jobs and applications.
- Interview module owns interview records.
- CRM owns leads and contact activity.
- Support module owns tickets.
- Employer Portal owns organization membership and organization-facing presentation/configuration.
- Use foreign keys or stable domain references; do not duplicate domain source-of-truth records.

---

## 17. Authorization and Row Level Security

### 17.1 Organization scoping

Every organization-owned query must verify:
- Authenticated user.
- Active organization membership.
- Required permission.
- Resource belongs to the active organization.
- Resource state permits the requested action.

Never trust an `organization_id` supplied by the browser without server-side membership and resource checks.

### 17.2 Member access

- Owner can manage organization settings and memberships within policy.
- Admin can manage only configured administrative areas.
- Recruitment Manager can access recruitment-related records.
- HR Manager can access enabled workforce/HR services.
- Finance User can access billing records only.
- Department Manager receives only configured department/branch scope.
- Viewer receives read-only access to permitted records.

### 17.3 Cross-organization isolation

A user who belongs to Organization A must not read or modify Organization B records unless separately authorized as a member of B or an authorized YCS staff member.

Test:
- Cross-organization reads.
- Cross-organization writes.
- Invitation replay.
- Expired invitation.
- Removed-member access.
- Suspended organization access.
- Branch and department scoping.
- Candidate data sharing boundaries.
- Invoice and document access.

### 17.4 Staff access

YCS staff access is separate from organization membership. Use internal RBAC, assignment, purpose, and audit controls. Do not grant staff access merely by adding a staff email to an organization member list.

---

## 18. API outline

Use versioned endpoints under `/api/v1`. Validate all input on the server.

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/organizations` | Create organization draft |
| `GET` | `/organizations/:id` | Read authorized organization profile |
| `PATCH` | `/organizations/:id` | Update permitted profile fields |
| `POST` | `/organizations/:id/submit-verification` | Submit verification |
| `GET` | `/organizations/:id/verification` | Read verification state |
| `GET` | `/organizations/:id/members` | List permitted members |
| `POST` | `/organizations/:id/invitations` | Invite member |
| `POST` | `/organization-invitations/:token/accept` | Accept invitation |
| `POST` | `/organization-invitations/:id/revoke` | Revoke invitation |
| `PATCH` | `/organizations/:id/members/:membershipId` | Update permitted member roles/state |
| `GET` | `/organizations/:id/branches` | List branches |
| `POST` | `/organizations/:id/branches` | Create branch |
| `PATCH` | `/organizations/:id/branches/:branchId` | Update branch |
| `GET` | `/organizations/:id/departments` | List departments |
| `POST` | `/organizations/:id/departments` | Create department |
| `POST` | `/organizations/:id/service-requests` | Create service request |
| `GET` | `/organizations/:id/service-requests` | List organization requests |
| `GET` | `/organizations/:id/service-requests/:requestId` | Read request detail |
| `PATCH` | `/organizations/:id/service-requests/:requestId` | Update permitted draft/request fields |
| `POST` | `/organizations/:id/service-requests/:requestId/submit` | Submit request |
| `GET` | `/organizations/:id/jobs` | List authorized organization jobs |
| `GET` | `/organizations/:id/shared-candidates` | List candidates shared for authorized vacancies |
| `POST` | `/organizations/:id/candidate-feedback` | Submit permitted feedback |
| `GET` | `/organizations/:id/interviews` | List authorized interviews |
| `POST` | `/organizations/:id/interviews/:interviewId/respond` | Confirm/request interview change |
| `GET` | `/organizations/:id/agreements` | Read permitted agreement summaries |
| `GET` | `/organizations/:id/invoices` | Read organization invoices |
| `GET` | `/organizations/:id/support-tickets` | List permitted tickets |

Use domain-specific services for legal, finance, jobs, interviews, and support operations. Employer endpoints should not bypass the owning domain's validation or authorization.

### 18.1 API conventions

- Standard response and error envelope.
- Stable error codes and request IDs.
- Pagination and query limits.
- Idempotency for invitation acceptance and payment-related actions.
- Rate limits for registration, invitation, and verification endpoints.
- Explicit permission checks for every operation.
- OpenAPI documentation.
- No sensitive document storage keys in responses.

---

## 19. Frontend component structure

Suggested feature-oriented structure:

```text
src/
  app/
    (organization)/
      organization/
        page.tsx
        profile/
        verification/
        branches/
        departments/
        members/
        services/
        requests/
        jobs/
        candidates/
        interviews/
        agreements/
        documents/
        billing/
        support/
        settings/
  features/
    organizations/
      components/
        OrganizationSwitcher.tsx
        OrganizationDashboard.tsx
        OrganizationProfileForm.tsx
        VerificationStatus.tsx
        BranchManager.tsx
        DepartmentManager.tsx
        MemberTable.tsx
        InviteMemberDialog.tsx
        PermissionEditor.tsx
      schemas/
      services/
      hooks/
      types/
    employer/
      components/
        ServiceRequestForm.tsx
        RequestStatusTimeline.tsx
        SharedCandidatePanel.tsx
        EmployerInterviewPanel.tsx
      services/
      schemas/
  lib/
    auth/
    permissions/
    validation/
    audit/
```

Adapt to the existing repository. Reuse shared design-system components and avoid duplicating Candidate, Jobs, Finance, Legal, and Support domain logic.

---

## 20. UX, responsive design, and accessibility

### 20.1 Visual direction

Use the YCS design system:
- Royal Blue `#101D3A`.
- Royal Gold `#D4AF37`.
- Heritage Ivory `#F5F0E6`.
- Premium corporate layout with clear operational hierarchy.
- Gold used as an accent, not the only status signal.
- Consistent tables, forms, cards, dialogs, timelines, and status labels.

Employer Portal should feel professional and operationally efficient. Avoid excessive animation or decorative effects that slow down business tasks.

### 20.2 Responsive behavior

- Desktop: sidebar and multi-column dashboard.
- Tablet: collapsible navigation and adaptive cards.
- Mobile: compact navigation, one-column forms, readable tables/cards.
- Support file selection and secure document preview on mobile.
- Do not require horizontal scrolling for core actions.

### 20.3 Accessibility

Target progressive WCAG 2.2 AA alignment:
- Keyboard-operable menus and forms.
- Visible focus indicators.
- Accessible labels and field errors.
- Screen-reader status announcements.
- Sufficient contrast.
- Reduced-motion support.
- Accessible tables, dialogs, and navigation.

### 20.4 Multilingual support

Initial languages:
- English.
- Bengali.
- Hindi.

Use translation keys, localized date/number/currency formatting, and appropriate fonts. Organization-entered legal names and document content must not be automatically translated or altered.

---

## 21. Security and privacy requirements

Minimum controls:
- Server-side authentication and organization membership checks.
- RBAC/permission checks and organization-scoped authorization.
- Supabase RLS on organization-owned records.
- Private verification and agreement storage.
- Short-lived signed URLs.
- Secure invitation token hashing and expiry.
- Rate limiting and abuse prevention.
- Audit logs for membership, access, and sensitive actions.
- Encryption in transit and provider-supported encryption at rest.
- No secrets in client code or source control.
- No passwords, OTPs, tokens, or private document URLs in logs.
- Dependency and vulnerability scanning.
- Data retention and deletion policy.
- Periodic organization-member access review.

The privacy notice, business verification process, service agreements, tax handling, and applicable employment/recruitment obligations require qualified professional review. This blueprint is not legal advice.

---

## 22. Analytics and reporting

Potential organization-facing reports:
- Service request status and aging.
- Vacancy status and hiring progress.
- Candidate shortlist and interview activity.
- Upcoming interviews.
- Workforce request summary.
- Invoice and payment status.
- Support ticket status.

Internal YCS reports:
- Organization onboarding funnel.
- Verification turnaround.
- Active organizations by service.
- Recruitment demand by industry and location.
- Request conversion and completion.
- Account-manager workload.
- Billing and outstanding amounts, sourced from Finance.

Rules:
- Show only organization-scoped information to clients.
- Define metric names and calculation rules.
- Do not expose other organizations' data.
- Avoid unsupported performance claims.
- Export actions require permission and audit.

---

## 23. Testing strategy

### 23.1 Unit tests

- Organization registration validation.
- Organization state transitions.
- Membership and role assignment.
- Invitation token expiry and replay protection.
- Permission resolution.
- Branch and department validation.
- Service request validation and status transitions.
- Organization-scoped query helpers.

### 23.2 Integration tests

- User can create an organization draft.
- User can submit verification documents privately.
- Unverified organization cannot use restricted services.
- Authorized Admin can review and update verification state.
- Owner can invite a member.
- Expired/revoked invitation cannot be accepted.
- Removed member loses organization access.
- Recruitment Manager cannot access Finance-only records.
- Finance User cannot access private candidate documents.
- Organization A cannot read or modify Organization B data.
- Employer cannot publish a job without YCS approval.
- Employer sees only candidates shared for authorized vacancies.
- Employer feedback is recorded without changing authoritative application state.
- Invoice and agreement access is organization-scoped.

### 23.3 End-to-end tests

1. Register an employer user.
2. Create an organization profile.
3. Submit verification details.
4. YCS reviewer requests additional information.
5. Organization updates and resubmits.
6. Authorized staff approves verification.
7. Owner invites a Recruitment Manager and Finance User.
8. Recruitment Manager submits a vacancy request.
9. YCS reviews the request and creates an authorized job workflow.
10. Job is approved and published through the Jobs module.
11. YCS shares a candidate for the authorized vacancy.
12. Employer reviews the candidate and submits feedback.
13. Employer participates in interview scheduling.
14. Finance User views an authorized invoice.
15. A removed member is denied access.
16. Cross-organization isolation tests pass.

### 23.4 Acceptance criteria

MVP acceptance requires:
- Organization registration, verification, and activation states work.
- Organization and user account data are separate.
- Membership invitations are secure and expire.
- Role and permission checks are enforced server-side.
- Branch and department records are organization-scoped.
- Service requests can be created, submitted, tracked, and updated through permitted transitions.
- Employer cannot bypass YCS job approval.
- Candidate information is shared only for authorized vacancies.
- Interview and feedback views respect access scope.
- Legal and Finance records remain owned by their respective modules.
- Cross-organization RLS and API tests pass.
- All sensitive membership and document actions are auditable.
- English, Bengali, and Hindi UI support is functional for implemented pages.
- Core flows work on mobile and desktop.
- No fabricated verification, service, hiring, or billing data is displayed.

---

## 24. Implementation sequence

**Phase 1 — Organization foundation**
- Organization schema and migrations.
- Organization creation and profile.
- Membership model.
- Organization switcher.
- Organization dashboard shell.
- RLS and server-side membership checks.

**Phase 2 — Verification and documents**
- Verification form.
- Private document upload.
- Review queue integration with Admin.
- Verification history and correction flow.
- Service activation controls.

**Phase 3 — Members and structure**
- Invitations.
- Organization roles and permissions.
- Member management.
- Branches and departments.
- Ownership protection and audit.

**Phase 4 — Service requests**
- Service catalogue.
- Recruitment/staffing request forms.
- Request versions and status timeline.
- YCS assignment and comments.
- Jobs module handoff.

**Phase 5 — Recruitment collaboration**
- Shared candidate list and detail.
- Employer feedback.
- Interview coordination.
- Candidate-data access audit.

**Phase 6 — Legal, finance, and support views**
- Agreement summaries from Legal.
- Invoice/payment views from Finance.
- Support ticket integration.
- Notifications and reporting.

**Phase 7 — Hardening and release**
- Cross-organization security tests.
- Responsive/accessibility QA.
- Multilingual QA.
- UAT with representative organization roles.
- Production security review.

Do not activate organization-wide access or candidate sharing before the relevant authorization and RLS tests pass.

---

## 25. Environment and provider configuration

Potential environment variables (adapt to actual project configuration):

```env
APP_BASE_URL=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
RESEND_API_KEY=
PRIVATE_ORGANIZATION_DOCUMENT_BUCKET=
ORGANIZATION_INVITATION_TTL_HOURS=72
```

Rules:
- Keep service-role keys and provider secrets server-only.
- Store invitation tokens as hashes, not plaintext.
- Use separate development, staging, and production configuration.
- Verify provider limits, pricing, data region, and terms before production.
- Do not activate paid integrations without owner approval.
- Do not claim an email, SMS, signature, or payment action succeeded unless provider confirmation is received.

---

## 26. Claude Code implementation prompt

> Implement the YCS Employer & Corporate Portals according to `09-employer-and-corporate-portals.md` and the project master blueprint.
>
> First inspect the existing repository, authentication, database schema, migrations, RLS policies, Candidate Portal, Jobs module, CRM, Legal, Finance, Support, Notifications, and design system. Identify existing organization/company entities before creating new tables. Do not create duplicate sources of truth.
>
> Before coding, report:
> 1. Existing organization, employer, company, and membership models.
> 2. Existing role/permission architecture and RLS policies.
> 3. Existing Jobs, Legal, Finance, CRM, Interview, and Support integrations.
> 4. Schema conflicts, missing dependencies, and proposed implementation sequence.
>
> Implement incrementally:
> 1. Organization profile, membership, and organization-scoped route protection.
> 2. Organization verification and private document workflows.
> 3. Invitations, roles, permissions, branches, and departments.
> 4. Service request creation, versioning, status tracking, and YCS assignment.
> 5. Authorized candidate sharing, employer feedback, and interview participation.
> 6. Read-only/authorized views into Legal agreements, Finance invoices, CRM, and Support.
>
> Mandatory requirements:
> - Separate individual user accounts from organizations.
> - Enforce organization membership and permissions on the server.
> - Enable and test RLS for all organization-owned data.
> - Prevent cross-organization data access.
> - Hash invitation tokens, enforce expiry, and prevent replay.
> - Protect the last active organization owner from accidental removal.
> - Keep candidate data private and vacancy-scoped.
> - Do not allow employers to publish jobs without YCS approval.
> - Keep jobs, applications, interviews, agreements, invoices, payments, CRM leads, and support tickets in their owning domains.
> - Use private storage and short-lived signed URLs for verification documents.
> - Audit membership, verification, document access, and sensitive actions.
> - Do not fabricate verification, hiring, financial, or service data.
> - Support English, Bengali, and Hindi through the existing i18n architecture.
> - Build responsive and keyboard-accessible interfaces using the established YCS design system.
>
> Add unit, integration, RLS, and end-to-end tests for the acceptance criteria. Run lint, type-check, tests, and production build. Fix issues introduced by this work.
>
> Do not silently enable paid providers or external integrations. If a dependency is unavailable, provide a safe disabled state and document the required setup.
>
> At completion, report files changed, migrations, RLS policies, permission rules, APIs, tests actually run and their results, unresolved dependencies, and manual setup steps. Never claim that an unexecuted test or unconfigured integration succeeded.

---

## 27. Definition of done

The Employer & Corporate Portals are complete when an organization can securely onboard, verify its account, manage authorized members, submit and track service requests, collaborate on approved recruitment processes, and view only its own permitted legal, financial, and support information.

A polished organization dashboard without organization-scoped authorization, secure invitations, private document handling, candidate-data controls, and tested cross-organization isolation is **not** an acceptable implementation.
