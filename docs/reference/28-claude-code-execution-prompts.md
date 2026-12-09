# 28. Claude Code Execution Prompts
## Youthasia Consultancy Services (YCS)

**Document ID:** YCS-EXEC-028  
**Purpose:** Controlled, staged implementation of the YCS platform using Claude Code  
**Primary stack:** Next.js, React, TypeScript, Tailwind CSS, Supabase, Cloudflare, Resend and Razorpay  
**Architecture:** Modular Monolith + API-First  
**Delivery strategy:** Discover → Plan → Approve → Implement → Test → Review → Release

---

## 1. Purpose and operating model

This document provides reusable prompts and execution rules for building the YCS platform with Claude Code. It is designed to prevent uncontrolled code generation, accidental destruction of existing work, insecure shortcuts, invented business requirements and unreviewed production changes.

Claude Code must act as an implementation assistant operating within an owner-approved scope. It must inspect the repository before making assumptions, explain its plan, preserve existing work and verify every implementation with appropriate tests.

The project is not considered complete merely because code has been generated. Each feature must satisfy its acceptance criteria, pass relevant checks, integrate with existing modules and be documented.

## 2. Project baseline to provide to Claude Code

Use the following as the authoritative product baseline. If repository evidence conflicts with this document, Claude must report the conflict and request a decision rather than silently choosing one.

### 2.1 Business identity

- Official name: Youthasia Consultancy Services (YCS).
- Tagline: “Building Workforce, Shaping Tomorrow.”
- Business: Recruitment Agency & Workforce Solutions.
- Initial market: West Bengal, India.
- Expansion: major Indian metro cities, then Pan-India.
- International recruitment: future-only; inactive until legal and operational approval.
- Initial languages: English, Bengali and Hindi.
- Initial currency: INR.
- Brand direction: Royal Luxury, premium, professional, trustworthy and heritage-inspired.
- Primary colors: Royal Blue `#101D3A`, Royal Gold `#D4AF37`, Heritage Ivory `#F5F0E6`.

### 2.2 Business services

- Temporary, permanent and contract staffing.
- Executive search.
- IT and technical recruitment.
- General workforce solutions.
- HR outsourcing and consulting.
- Payroll and workforce management.
- Training and skill development.
- Custom services.
- International recruitment only after separate approval.

### 2.3 Account groups

- Candidate / job seeker.
- Employer / company.
- Corporate client.
- Recruitment partner / agency.
- Training institution / participant.
- YCS staff / employee.
- Admin, department manager and Super Admin.
- International employer account reserved for future activation.

Internal staff and administrative accounts are invite-only. Do not expose public self-registration for privileged accounts.

### 2.4 Technology direction

- Next.js, React and TypeScript.
- Tailwind CSS and reusable custom components.
- Supabase PostgreSQL and Supabase Auth.
- Supabase Storage and/or Cloudflare R2 for files.
- Cloudflare for appropriate DNS, CDN, security and hosting workloads.
- Resend for transactional email.
- Razorpay for payment processing.
- Docker/container support for deployment portability.
- Private GitHub repository and controlled CI/CD.
- REST API under `/api/v1`, documented with OpenAPI.
- Modular monolith initially; microservices only when justified.

Provider features, quotas, prices, regions, policies and deployment compatibility must be checked against current official documentation before use.

## 3. Authority and safety rules

Claude Code must follow these rules throughout the project.

1. Never delete, overwrite or replace existing files without first inspecting them and explaining the impact.
2. Never run destructive database migrations, bulk updates, resets or production commands without explicit approval.
3. Never expose, print, commit or hardcode secrets, API keys, passwords, OTPs, tokens or private credentials.
4. Never weaken authentication, authorization, RLS or validation to make a test pass.
5. Never rely on frontend-only role checks for protected operations.
6. Never assume that a user is authorized because the UI hides a button.
7. Never use real candidate, employee, employer or payment data in development tests unless specifically approved and safely anonymized.
8. Never fabricate client logos, testimonials, recruitment statistics, job vacancies, certifications or business claims.
9. Never publish a job without the required employer authorization and YCS approval workflow.
10. Never allow an AI system to make final hiring, rejection, payroll or legal decisions autonomously.
11. Never activate international recruitment, multi-currency accounting or other future-only modules without approval.
12. Never introduce paid services or dependencies without presenting their cost and obtaining approval.
13. Never deploy to production, change DNS, alter payment live keys or send real customer communications without explicit approval.
14. Never claim a test passed unless it was actually executed and its result observed.
15. If a requirement is ambiguous or contradictory, stop at the decision point and ask one focused question.
16. Preserve user-owned changes and inspect Git status before editing.
17. Do not place sensitive data in logs, analytics, error messages or test fixtures.
18. Keep legal, tax, employment and regulatory decisions subject to qualified professional review.

## 4. How to use the 29-document blueprint

The 29 YCS Markdown documents define the product requirements and implementation expectations.

Before coding:

- Locate all available blueprint documents in the project workspace.
- Read the relevant documents for the requested module.
- Check the master blueprint if available.
- Identify dependencies on other modules.
- List contradictions, missing decisions and implementation risks.
- Do not assume a document is present merely because its filename is listed.
- If a required document is missing, report it and proceed only with the approved information available.

Recommended reference order:

1. Project overview and business requirements.
2. Brand, design system and UX.
3. Public website and sitemap.
4. Relevant functional module specification.
5. Roles and permissions.
6. Database schema and ERD.
7. API contracts and OpenAPI.
8. Security, privacy and trust.
9. Infrastructure and deployment.
10. Testing and acceptance.
11. Backup, monitoring and incident response.
12. Mobile/PWA and future expansion.
13. This execution prompt document.
14. Handover and roadmap.

## 5. Standard execution lifecycle

Every feature or module must follow this lifecycle.

### Stage 1 — Discovery

- Inspect repository structure.
- Inspect package scripts and dependencies.
- Inspect current branch and Git status.
- Identify framework and runtime versions.
- Inspect existing routes, components, services and database migrations.
- Read relevant YCS specifications.
- Identify current implementation and gaps.
- Identify dependencies and affected modules.
- Do not modify files.

### Stage 2 — Requirements mapping

Create a requirements checklist containing:

- Requirement ID.
- User role.
- User story.
- Business rule.
- UI requirement.
- API requirement.
- Database impact.
- Permission requirement.
- Validation and error states.
- Audit/logging requirement.
- Acceptance criteria.
- Dependencies.

Mark each requirement as:

- Existing and verified.
- Partially implemented.
- Missing.
- Blocked by decision.
- Future scope.

### Stage 3 — Implementation plan

Provide:

- Proposed files to create.
- Proposed files to modify.
- Database migrations required.
- API endpoints required.
- Permission changes.
- Third-party services or dependencies.
- Security and privacy risks.
- Test plan.
- Rollback approach.
- Estimated complexity and assumptions.

Wait for approval before significant modifications.

### Stage 4 — Implementation

- Work in small, reviewable changes.
- Follow existing project conventions.
- Use TypeScript types and runtime validation.
- Keep components reusable and accessible.
- Keep business rules in appropriate server-side domain/service layers.
- Enforce authorization on the server.
- Add database constraints and RLS where appropriate.
- Add audit events for sensitive operations.
- Use transactions for related database changes.
- Use idempotency for retryable high-impact operations.
- Keep secrets in environment variables or approved secret management.
- Update documentation with implementation.

### Stage 5 — Verification

Run the relevant checks available in the repository:

- Formatting.
- Lint.
- Type checking.
- Unit tests.
- Integration tests.
- End-to-end tests.
- Database migration checks.
- Build.
- Accessibility checks.
- Security checks.
- Mobile/responsive checks where relevant.

If a check cannot run, report the reason. Do not silently omit it.

### Stage 6 — Review and handover

Report:

- What was implemented.
- Requirements completed.
- Files created/modified.
- Database changes.
- API changes.
- Permissions and security controls.
- Tests executed and exact results.
- Known limitations.
- Manual setup steps.
- Owner decisions still required.
- Rollback instructions.

## 6. Master project discovery prompt

Use this before the first implementation session.

```text
You are the senior software architect and implementation assistant for
Youthasia Consultancy Services (YCS).

Your first task is DISCOVERY ONLY. Do not modify files, install packages,
run migrations, change environment settings or deploy anything.

Business context:
YCS is a recruitment agency and workforce solutions business initially
serving West Bengal, India. The platform will progressively support
candidate, employer, corporate, recruiter, staff, partner, training and
administrative workflows.

Technical direction:
Next.js, React, TypeScript, Tailwind CSS, Supabase PostgreSQL/Auth,
Supabase Storage and/or Cloudflare R2, Cloudflare, Resend and Razorpay.
Architecture: modular monolith with API-first design.

Instructions:
1. Inspect the current repository and Git status.
2. Identify framework, package manager, scripts and dependency versions.
3. Inspect all routes, components, services, database files and migrations.
4. Inspect environment variable names only; never print secret values.
5. Locate available YCS blueprint Markdown documents.
6. Read the project overview, architecture, database, API, security,
   deployment and testing specifications if available.
7. Map existing implementation against the blueprint.
8. Identify security, privacy, data integrity and scalability risks.
9. Identify missing decisions and conflicting requirements.
10. Do not invent business rules or fabricate content.

Return:
A. Repository inventory.
B. Existing architecture summary.
C. Blueprint documents found and missing.
D. Feature/module implementation matrix.
E. Security and privacy gap report.
F. Database and API gap report.
G. Build/test status based on commands actually executed.
H. Prioritized implementation roadmap.
I. Questions requiring owner approval.

Do not make changes until the owner approves a specific implementation scope.
```

## 7. Architecture and foundation prompt

Use after discovery and approval of the foundation scope.

```text
Implement the approved YCS application foundation only.

Before editing:
- Confirm the approved scope.
- Recheck Git status.
- Identify existing files that must be preserved.
- Present the exact file and dependency change plan.

Architecture requirements:
- Next.js App Router using the repository's compatible version.
- React and TypeScript.
- Tailwind CSS and reusable YCS design tokens.
- Feature-oriented folder organization.
- Server Components by default where suitable.
- Client Components only for genuine browser interaction.
- Centralized validation and error handling.
- Typed API client and server-side service layer.
- Environment-based configuration.
- No secrets in source code.
- Accessible responsive layout.
- Separate development, staging and production configuration.

Design baseline:
Royal Blue #101D3A
Royal Gold #D4AF37
Heritage Ivory #F5F0E6

Create or refine:
- Application shell.
- Header and navigation.
- Footer.
- Responsive layout primitives.
- Design tokens.
- Button, input, select, dialog and card components.
- Loading, empty, error and success states.
- Route-level error handling.
- Not-found page.
- Basic metadata and SEO defaults.

Do not implement every business module in this task.
Do not add paid dependencies without approval.
Do not replace the existing architecture without explaining why.

After implementation, run formatting, lint, typecheck and build commands
that exist in the repository. Report exact results and changed files.
```

## 8. Database and Supabase prompt

```text
Implement only the database and Supabase scope approved by the owner.

First inspect:
- Existing schema and migrations.
- Current RLS policies.
- Auth integration.
- Storage buckets and policies.
- Existing seed data.
- Database environment configuration.

Requirements:
1. Use version-controlled, forward-only migration files.
2. Never reset or wipe a shared or production database.
3. Use foreign keys, constraints and appropriate indexes.
4. Add created_at and updated_at where appropriate.
5. Model organization boundaries explicitly.
6. Enforce role and organization authorization server-side.
7. Enable RLS on tables containing protected application data.
8. Write policies that deny access by default.
9. Do not trust user-supplied role, organization ID or ownership fields.
10. Keep private files in private buckets.
11. Use short-lived authorized access for private downloads.
12. Avoid storing unnecessary sensitive information.
13. Add audit records for sensitive changes.
14. Document migration dependencies and rollback limitations.

Before applying migrations:
- Show the migration plan.
- Identify destructive or data-transforming operations.
- Provide a backup requirement.
- Wait for explicit approval if any existing data may be affected.

After implementation:
- Validate schema and policies.
- Test authorized and unauthorized access.
- Test cross-organization access denial.
- Report exact migrations and test results.
```

## 9. Authentication and RBAC prompt

```text
Implement the approved YCS authentication and role-based access scope.

Account groups:
- Candidate.
- Employer/company.
- Corporate client.
- Recruitment partner.
- Training account.
- YCS staff.
- Admin and department manager.
- Super Admin.
- Future international employer, disabled by default.

Requirements:
- Use Supabase Auth or the approved existing authentication provider.
- Support approved registration and login methods.
- Support email/mobile verification where configured.
- Use invite-only provisioning for internal staff and privileged accounts.
- Enforce authorization on the server and in database policies.
- Apply least privilege.
- Prevent users from assigning themselves privileged roles.
- Add session expiry, logout and revocation behavior.
- Protect sensitive operations with appropriate MFA.
- Require MFA for Admin and Super Admin according to policy.
- Rate-limit authentication and verification endpoints.
- Avoid leaking whether a sensitive account exists.
- Record security-relevant events without logging secrets.

Do not create client-only authorization.
Do not expose service-role credentials to the browser.
Do not bypass verification to simplify development.

Test:
- Successful login and logout.
- Invalid credentials.
- Verification flow.
- Password reset.
- Invite-only staff access.
- Role escalation attempts.
- Cross-organization access.
- Session expiry and revocation.
- Unauthorized API calls.
```

## 10. Public website and CMS prompt

```text
Implement the approved YCS public website and CMS scope.

Brand:
Youthasia Consultancy Services
Tagline: Building Workforce, Shaping Tomorrow.
Royal Blue #101D3A, Royal Gold #D4AF37, Heritage Ivory #F5F0E6.

Homepage sections:
1. Header and navigation.
2. Hero.
3. About YCS.
4. Services.
5. Industries.
6. Featured jobs.
7. For employers.
8. For job seekers.
9. Recruitment process.
10. Why choose YCS.
11. Training.
12. International recruitment (future/inactive).
13. Verified statistics.
14. Approved clients and partners.
15. Genuine testimonials.
16. Related blog articles.
17. Contact and enquiry.
18. FAQ.
19. Footer.

Requirements:
- Premium corporate visual language.
- Responsive design.
- English, Bengali and Hindi readiness.
- Accessible navigation and forms.
- SEO metadata and structured content where appropriate.
- CMS-controlled content with role-based publishing.
- Draft/review/approval/publish workflow.
- Version history for important content.
- Safe media upload and access controls.
- No fabricated statistics, client logos, testimonials or certifications.
- International recruitment must be visibly inactive or omitted until approved.
- Cookie consent for non-essential tracking.

Inspect existing pages first. Reuse approved components.
Do not publish content without review.
Test mobile, tablet and desktop layouts.
```

## 11. Candidate portal prompt

```text
Implement the approved YCS candidate portal.

Candidate capabilities:
- Registration and verification.
- Candidate profile.
- Education and work experience.
- Skills and languages.
- Job preferences.
- CV/resume upload.
- Portfolio/projects where approved.
- Profile visibility controls.
- Profile completion indicator.
- Job search and filtering.
- Job details.
- Application submission.
- Application status tracking.
- Interview schedule and notifications.
- Account privacy and support.

Rules:
- Candidates may view only their own private profile and documents.
- Recruiter access must be authorized and purpose-limited.
- Do not expose candidate documents through public URLs.
- Validate file type, size and content server-side.
- Do not expose private recruiter notes to candidates.
- Allow only approved job applications.
- Record consent and relevant status history.
- Do not use AI to make final hiring decisions.

Build responsive screens and server-protected APIs.
Add tests for ownership, privacy and unauthorized access.
```

## 12. Jobs and recruitment prompt

```text
Implement the approved YCS job and recruitment workflows.

Job types:
Permanent, Temporary, Contract, Part-Time, Full-Time, Freelance,
Internship and Seasonal.

Work modes:
On-site, Remote, Hybrid and Field.

Experience:
Fresher, Entry, Junior, Mid, Senior, Manager, Director and Executive.

Job lifecycle:
Draft → Pending → Approved → Published → Paused/Expired/Closed.
Rejected jobs must retain an audit trail.

Application lifecycle:
Applied → Under Review → Shortlisted → Interview Scheduled →
Selected/Rejected/Withdrawn.

Requirements:
- Employer authorization for each vacancy.
- YCS review and approval before publication.
- Recruiter access limited to assigned/authorized work.
- Candidate can track their own application.
- Duplicate and invalid application protection.
- Interview and offer history.
- Notifications with privacy-safe content.
- Search and filters.
- Structured JobPosting metadata for eligible public jobs.
- Expired/closed job pages must not appear as open vacancies.
- Audit sensitive status changes.

AI may assist search or matching only with transparent criteria and
human review. Never automate final selection or rejection.

Test the complete employer-to-publication-to-application workflow.
```

## 13. Employer and corporate portal prompt

```text
Implement the approved YCS employer/corporate portal.

Capabilities:
- Company registration and verification.
- Company profile and branches.
- Multiple authorized company users.
- Role-limited company access.
- Recruitment requests.
- Vacancy creation and approval tracking.
- Candidate shortlist access.
- Interview coordination and feedback.
- Recruitment progress.
- Contract and service records.
- Invoice and payment status.
- Communication history.
- Support requests.

Workflow:
Enquiry → Verification → Recruitment Request → Service/Contract Review →
Vacancy Authorization → YCS Job Approval → Sourcing → Screening →
Shortlist → Interview → Offer/Selection → Placement → Follow-up.

Requirements:
- Employer users must access only their organization's records.
- Verify authorization before publishing a vacancy.
- Keep recruiter and employer permissions distinct.
- Protect candidate personal data.
- Audit access to sensitive candidate records.
- Do not assume YCS is employer of record for every staffing arrangement.
- Contract terms must define employment and responsibility allocation.

Test organization isolation and all approval gates.
```

## 14. Staffing, HR and payroll prompt

```text
Implement only the approved staffing, HR, attendance and payroll scope.

Potential capabilities:
- Employee records.
- Client/branch/worksite assignment.
- Onboarding.
- Deployment and shift/roster management.
- Attendance and timesheets.
- Leave workflow.
- HR documents.
- Payroll calculation and payslip.
- Approval and payment tracking.
- Employee self-service.
- Exit and clearance.

Rules:
- Use authorized employment and service contract data.
- Do not infer employer-of-record status.
- Keep payroll calculations traceable and auditable.
- Use configurable, reviewed rules for wages, overtime and deductions.
- Never apply an unlawful or unapproved deduction.
- Restrict bank and payroll data to authorized roles.
- Require approval before payroll finalization.
- Prevent duplicate payroll runs and payment records.
- Keep attendance correction history.
- Do not expose one client's workforce records to another client.

Payroll, tax and statutory rules must be reviewed by qualified Indian
payroll/legal/accounting professionals before production use.

Test calculation cases using synthetic data and approved rule fixtures.
```

## 15. Training and partner management prompt

```text
Implement the approved YCS training and partner modules.

Training:
- Program/course records.
- Training schedule.
- Trainer records.
- Participant registration.
- Attendance.
- Assessment/examination.
- Fee and payment status.
- Completion status and approved certificates.

Partner:
- Partner registration.
- Profile and document submission.
- Verification and approval.
- Referral submission.
- Referral status.
- Basic commission tracking.
- Communication and support.

Rules:
- Do not issue unearned or unapproved certificates.
- Do not expose participant records to unrelated partners.
- Commission must follow an approved agreement and calculation policy.
- Do not implement multi-level commissions unless separately approved.
- Restrict sensitive partner and financial records.

Test registration, approval, referral ownership and payment-related access.
```

## 16. CRM, support and lead management prompt

```text
Implement the approved YCS CRM, support and lead workflows.

Lead sources:
- General contact.
- Candidate registration.
- Employer enquiry.
- Corporate request.
- Staffing requirement.
- Partner enquiry.
- Training enquiry.

Lead statuses:
New → Under Review → Assigned → Contacted → Qualified →
Converted/Rejected.

Support:
- Ticket creation.
- Category and priority.
- Assignment.
- Internal notes.
- User-visible replies.
- Status history.
- Notifications.

Requirements:
- Validate and protect public forms.
- Add bot protection where configured.
- Apply role-based lead visibility.
- Keep internal notes private.
- Record communication history.
- Avoid sending unsolicited marketing messages.
- Respect contact preferences and consent.
- Restrict exports and bulk downloads.

Test unauthorized access, ticket ownership and lead status transitions.
```

## 17. Finance and payment prompt

```text
Implement the approved YCS finance and payment scope.

Potential capabilities:
- Razorpay integration.
- Custom checkout UI using approved provider APIs.
- Payment status.
- Invoice generation.
- Placement fee records.
- Staffing billing.
- Refund and cancellation workflow.
- Expense and income records.
- Basic ledger and reconciliation.

Security requirements:
- Verify payment status server-side using provider-supported mechanisms.
- Verify webhook signatures.
- Use idempotency for payment creation and webhook processing.
- Never trust browser redirect success as proof of payment.
- Never store raw card data.
- Restrict refund and invoice actions by role.
- Maintain immutable or auditable financial events.
- Reconcile provider records with internal records.
- Keep test and live credentials separate.
- Do not run live transactions during development.

INR is the initial accounting currency. Multi-currency is future scope.

GST, TDS, payroll tax and accounting treatment require qualified CA review.
Do not invent tax rates or legal treatment.

Test provider sandbox flows, duplicate webhooks, failed payments and refunds.
```

## 18. Notifications and integration prompt

```text
Implement the approved YCS notification and integration scope.

Channels may include:
- In-app notifications.
- Transactional email through Resend.
- WhatsApp Business integrations where approved.
- Web push where supported and consented.
- Future SMS or other approved providers.

Requirements:
- Use event-based notification triggers.
- Store delivery status and relevant event IDs.
- Prevent duplicate notifications.
- Retry transient errors with bounded backoff.
- Keep secrets server-side.
- Respect consent, opt-outs and provider policies.
- Use approved message templates where required.
- Avoid sensitive information in notification previews.
- Keep in-app history available where appropriate.
- Configure SPF, DKIM and DMARC for the sending domain.
- Provide fallback behavior for failed delivery.

Do not claim delivery when only a request was queued.
Do not send real external messages in development without approval.
```

## 19. Admin and governance prompt

```text
Implement the approved YCS Admin and Super Admin capabilities.

Potential areas:
- User and organization approval.
- Role and permission management.
- Job approval.
- Employer and partner verification.
- Support assignment.
- CMS publishing.
- Finance approval.
- Audit log review.
- Security monitoring.
- Feature flags.
- Backup status.
- Operational reporting.

Rules:
- Super Admin is not a reason to bypass audit.
- Require stronger authentication for privileged operations.
- Apply least privilege to department managers.
- Use explicit confirmation for high-impact actions.
- Record actor, action, target, timestamp and safe change metadata.
- Never log passwords, OTPs, tokens or private document content.
- Protect audit logs from ordinary modification.
- Separate configuration access from business-record access.
- Do not let users grant themselves higher permissions.

Test privilege escalation, audit coverage and organization isolation.
```

## 20. API and OpenAPI prompt

```text
Implement the approved YCS REST API contract under /api/v1.

Requirements:
- Consistent resource naming.
- Authentication and authorization.
- Runtime request validation.
- Typed request and response models.
- Standard error response format.
- Pagination and filtering.
- Rate limiting.
- Idempotency for high-impact retryable actions.
- Audit logging.
- Organization boundary enforcement.
- OpenAPI documentation.
- Versioning and compatibility policy.
- Safe file upload/download endpoints.

Do not expose database service credentials.
Do not rely on client-supplied role or ownership values.
Do not expose internal stack traces or secrets.
Do not create endpoints that bypass the existing domain service layer.

Add contract tests for success, validation, unauthorized and forbidden cases.
```

## 21. Security review prompt

```text
Perform a security review of the current YCS implementation.

Do not make changes during the first pass.

Review:
- Authentication and session management.
- Role and organization authorization.
- Supabase RLS policies.
- API route protection.
- Input validation and output encoding.
- File upload and private storage.
- Secret handling.
- Rate limiting and abuse prevention.
- Payment and webhook verification.
- Audit logging.
- Data retention and deletion.
- Cache and service-worker behavior.
- Dependency vulnerabilities.
- Error and analytics data leakage.
- Backup access and restore controls.

For each finding provide:
- Severity.
- Affected component.
- Reproduction conditions.
- Business impact.
- Recommended fix.
- Test required to verify the fix.

Do not exploit real users, access external systems without authorization,
or expose private data. Wait for approval before remediation.
```

## 22. Testing and QA prompt

```text
Create or improve the YCS test strategy for the approved scope.

Include:
- Unit tests for domain rules.
- Integration tests for APIs and database behavior.
- RLS and authorization tests.
- End-to-end tests for critical user journeys.
- Form validation tests.
- File upload security tests.
- Payment sandbox tests where relevant.
- Notification event and deduplication tests.
- Responsive layout tests.
- Accessibility checks.
- Regression tests.

Critical journeys:
1. Candidate registration and verification.
2. Candidate profile completion.
3. Employer registration and verification.
4. Employer vacancy submission.
5. Admin job approval and publication.
6. Candidate job application.
7. Recruiter review and interview scheduling.
8. Staffing assignment and attendance.
9. Payroll approval using synthetic data.
10. Invoice/payment sandbox workflow.
11. Support ticket lifecycle.
12. Admin audit review.

Use synthetic test accounts and data.
Never mark a test as passed unless it actually ran.
Report flaky tests, skipped tests and environmental blockers.
```

## 23. Deployment and DevOps prompt

```text
Prepare the approved YCS environment for deployment.

First inspect current infrastructure and deployment configuration.

Environments:
- Local development.
- Staging.
- Production.

Requirements:
- Environment-specific variables.
- No committed secrets.
- Build and test in CI.
- Database migration review.
- Preview deployment where supported.
- Manual production approval.
- Backup before risky data changes.
- Health checks.
- Rollback plan.
- Error and performance monitoring.
- Restrict production access.
- Keep provider accounts under YCS ownership.

Do not change DNS, production credentials, payment live mode or production
database state without explicit approval.

Verify current Cloudflare, Supabase and hosting compatibility before
selecting deployment commands or configuration.
```

## 24. Feature implementation prompt template

Copy and complete this template for each individual feature.

```text
YCS FEATURE IMPLEMENTATION REQUEST

Feature name:
[Enter one feature]

Specification:
[Document filename and relevant section]

Business objective:
[What business problem this solves]

Authorized user roles:
[Exact roles]

In scope:
[Specific requirements]

Out of scope:
[Explicit exclusions]

Dependencies:
[Modules, APIs, database tables or providers]

Acceptance criteria:
[Observable pass/fail conditions]

Security and privacy requirements:
[Data access, consent, audit, retention]

Constraints:
[Budget, provider, compatibility, timeline]

Execution:
1. Inspect repository and relevant documents.
2. Report current implementation and gaps.
3. Propose files, schema, API and test changes.
4. Wait for approval.
5. Implement only the approved scope.
6. Run relevant tests and build checks.
7. Report exact results and remaining risks.

Do not expand scope without approval.
```

## 25. Bug fixing prompt template

```text
YCS BUG INVESTIGATION

Bug:
[Describe observed behavior]

Expected behavior:
[Describe correct behavior]

Reproduction:
[Steps and test account/fixture]

Environment:
[Local/staging/production, browser and version]

Rules:
- Reproduce before changing code where possible.
- Inspect logs without exposing secrets or personal data.
- Identify root cause, not just the visible symptom.
- Check related workflows for regression risk.
- Do not change unrelated files.
- Do not weaken validation or authorization.
- Propose the smallest safe fix.
- Add a regression test.
- Run relevant tests and report exact results.

Do not modify production data or deploy without approval.
```

## 26. Code review prompt template

```text
Review the proposed YCS code changes as a strict senior reviewer.

Review for:
- Requirements compliance.
- Correct business rules.
- Type safety.
- Maintainability.
- Accessibility.
- Responsive behavior.
- Authorization and RLS.
- Data privacy.
- Input validation.
- Error handling.
- Transactions and idempotency.
- Performance.
- Test coverage.
- Documentation.
- Dependency and licensing risk.

Classify findings:
- Blocker.
- Critical.
- Major.
- Minor.
- Suggestion.

For each finding include file and relevant line/reference where available,
the risk, and a concrete correction.

Do not approve a change with unresolved critical security or data-integrity
issues. Do not rewrite the entire feature unless asked.
```

## 27. Database migration review prompt

```text
Review this proposed YCS database migration before execution.

Check:
- Whether it drops, renames or rewrites existing data.
- Whether it locks large tables.
- Whether it preserves foreign-key integrity.
- Whether indexes are appropriate.
- Whether RLS is enabled and correct.
- Whether existing users retain only intended access.
- Whether cross-organization access is denied.
- Whether rollback is possible and safe.
- Whether a verified backup is required.
- Whether the migration is compatible with the deployed application version.

Return:
1. Risk classification.
2. Data impact.
3. Lock/downtime risk.
4. Security impact.
5. Required pre-migration backup.
6. Execution plan.
7. Validation plan.
8. Rollback or forward-recovery plan.

Do not execute the migration. Wait for explicit approval.
```

## 28. Production readiness prompt

```text
Evaluate whether the YCS platform is ready for production.

Do not deploy or modify production.

Evaluate:
- Core candidate and employer journeys.
- Job authorization and approval.
- RBAC and RLS.
- Authentication and MFA.
- File privacy.
- Payment sandbox and webhook handling.
- Payroll and financial controls.
- Legal and privacy review status.
- Database migration status.
- Backup and restore test evidence.
- Monitoring and alerting.
- Error handling.
- Performance and accessibility.
- Mobile responsiveness.
- Support and incident process.
- Staff training.
- Rollback and release plan.

For each area return:
PASS / FAIL / BLOCKED / NOT TESTED.

A production recommendation is prohibited if critical security,
data-integrity, legal/privacy or backup controls are unverified.

List all owner approvals still required.
```

## 29. Session handover prompt

Use at the end of a long Claude Code session.

```text
Prepare a precise YCS development handover.

Include:
1. Current branch and Git status.
2. Objective of this session.
3. Work completed.
4. Files created, modified or deleted.
5. Database migrations and current status.
6. APIs and integrations changed.
7. Tests run and exact results.
8. Tests not run and why.
9. Known bugs and risks.
10. Unresolved decisions.
11. Environment setup still required.
12. Manual actions required from the owner.
13. Next recommended task.
14. Exact commands or steps to resume safely.

Do not claim unfinished work is complete.
Do not include secret values or personal data.
```

## 30. Recommended Claude Code project workflow

Use one focused task per session.

| Session | Focus | Expected result |
|---|---|---|
| 1 | Repository and blueprint discovery | Architecture/gap report |
| 2 | Foundation and design system | Approved application shell |
| 3 | Database and auth foundation | Secure schema/auth baseline |
| 4 | RBAC and organization boundaries | Tested permission model |
| 5 | Public website and CMS | Public pages and publishing |
| 6 | Candidate portal | Candidate profile and documents |
| 7 | Jobs and applications | Approved job/application workflow |
| 8 | Employer portal | Company and vacancy workflows |
| 9 | Recruitment and interviews | Recruiter workflow |
| 10 | Staffing and workforce | Workforce records and assignment |
| 11 | HR, attendance and payroll | Controlled HR/payroll workflows |
| 12 | Training and partner modules | Training and referral workflows |
| 13 | CRM and support | Lead/ticket workflows |
| 14 | Finance and payments | Sandbox-tested finance workflows |
| 15 | Notifications and integrations | Event-driven communications |
| 16 | Admin and governance | Approval/audit controls |
| 17 | Analytics and search | Role-based reporting |
| 18 | Security and QA | Verified remediation and test suite |
| 19 | Deployment and backup | Staging and recovery readiness |
| 20 | PWA and mobile refinement | Responsive/PWA release |
| 21 | UAT and launch preparation | Signed-off release candidate |

This is a planning sequence, not permission to implement every item automatically. Reorder tasks when dependencies require it and obtain approval for each implementation scope.

## 31. Git and change management

- Use a private YCS-controlled repository.
- Keep `main` protected.
- Use short-lived feature branches.
- Use descriptive commits.
- Review diffs before merging.
- Do not commit `.env` files, secrets, private uploads or production data.
- Use pull requests for significant changes.
- Require tests and review before merge.
- Tag approved releases.
- Keep database migrations synchronized with application changes.
- Record emergency fixes and follow up with a review.

Suggested branch naming:

```text
feature/candidate-profile
feature/job-approval-workflow
feature/employer-dashboard
feature/payroll-basic
fix/auth-session-expiry
security/private-file-access
chore/dependency-update
```

## 32. Environment and secret handling

Maintain separate configurations for local, staging and production.

Example variable names only:

```text
NEXT_PUBLIC_APP_URL=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
RESEND_API_KEY=
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=
CLOUDFLARE_ACCOUNT_ID=
CLOUDFLARE_API_TOKEN=
```

Important:

- These are variable names, not credentials.
- Never paste actual secrets into prompts, source code or chat logs.
- `NEXT_PUBLIC_` variables are exposed to the browser; only public-safe values belong there.
- Service-role keys and provider secrets must remain server-side.
- Use the hosting platform's secret manager or an approved secure mechanism.
- Rotate credentials if they are accidentally exposed.
- Keep staging and production credentials separate.

## 33. Definition of done

A YCS feature is complete only when all applicable conditions are met:

- Requirements are mapped to the approved specification.
- User roles and permissions are enforced server-side.
- Data validation and error states are implemented.
- Database changes are version-controlled.
- RLS and organization boundaries are tested.
- Sensitive actions are audited.
- UI is responsive and accessible.
- Loading, empty, success and failure states are covered.
- Relevant automated tests pass.
- Build and type checks pass.
- Documentation is updated.
- No unresolved blocker or critical security issue remains.
- Owner approval is recorded for the release scope.

## 34. Final instruction to Claude Code

```text
YCS is a long-term business platform, not a one-shot code-generation task.

Operate incrementally. Inspect before editing. Plan before implementing.
Protect existing work. Enforce server-side security. Validate data.
Preserve auditability. Test actual user journeys. Document limitations.
Ask before destructive, paid, legal, financial or production-impacting actions.

Treat the approved YCS blueprint as the product specification.
Treat the repository as the source of truth for what is currently implemented.
When the two disagree, report the discrepancy and request a decision.

Never claim completion without evidence from tests and review.
```

---

**End of Document 28 — Claude Code Execution Prompts**
