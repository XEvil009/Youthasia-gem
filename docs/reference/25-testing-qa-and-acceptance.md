# 25. Testing, Quality Assurance & Acceptance Criteria
## Youthasia Consultancy Services (YCS)

**Document ID:** YCS-QA-025  
**Status:** Implementation Blueprint  
**Scope:** Public website, candidate/employer portals, recruitment, staffing, HR, payroll, training, partner, finance, admin, APIs, integrations and infrastructure  
**Primary objective:** Verify that YCS features are correct, secure, usable, accessible, reliable and ready for controlled release.

---

## 1. Purpose and quality principles

This document defines the quality strategy and acceptance gates for the YCS platform. It gives the YCS team and Claude Code a repeatable process for planning, implementing, testing and approving features.

Quality assurance must be continuous. Testing is not a final activity performed only before launch.

Core principles:

1. Test business workflows, not only individual screens.
2. Validate authorization on the server and database, not merely in the UI.
3. Protect candidate, employer, employee, payroll and financial information.
4. Test failure paths and recovery paths, not only successful scenarios.
5. Use synthetic test data; do not expose real personal or financial information.
6. Make acceptance criteria measurable and traceable to requirements.
7. Automate repeatable checks and retain focused manual testing for usability and business judgment.
8. Do not treat a passing test suite as proof that a system is legally compliant or completely secure.
9. Block production release when critical data-integrity, security or business-workflow defects remain.
10. Record test evidence, known limitations, approvals and release decisions.

## 2. Quality scope

Testing covers the following areas:

| Area | Main quality concerns |
|---|---|
| Public website and CMS | Rendering, navigation, content, SEO, accessibility |
| Authentication | Registration, login, OTP, reset, session security |
| Roles and permissions | RBAC, organization boundaries, server-side access |
| Candidate portal | Profile, documents, privacy, applications |
| Jobs and recruitment | Job approval, application lifecycle, recruiter workflow |
| Employer/corporate | Company verification, vacancy authorization, candidate access |
| Interviews and matching | Scheduling, feedback, matching explanations |
| Staffing/workforce | Assignment, deployment, attendance, timesheets |
| HR and payroll | Sensitive records, calculations, approvals, payslips |
| Training | Enrollment, attendance, assessment, completion |
| Partners | Verification, referrals, commission tracking |
| CRM and support | Leads, assignment, tickets, communication |
| Finance | Payments, invoices, refunds, ledger and reconciliation |
| Legal/documents | Versioning, signatures, expiry, private access |
| Notifications | Delivery, retries, consent, duplicate prevention |
| Analytics/search | Metric accuracy, filtering, export authorization |
| Admin/governance | Approval gates, audit trail, high-risk operations |
| Infrastructure | Build, deployment, backups, monitoring, recovery |

## 3. Testing strategy and test pyramid

Use a balanced testing strategy.

### 3.1 Unit tests

Test small, deterministic functions and components in isolation:

- Validation schemas.
- Permission and policy functions.
- Salary and attendance calculation functions.
- Invoice totals and tax calculation adapters.
- Application status transition rules.
- Date/time and timezone utilities.
- Search filter parsing.
- Data transformation and formatting.
- Reusable UI components and form behavior.

Unit tests should be fast, deterministic and independent of production services.

### 3.2 Integration tests

Test boundaries between modules and services:

- API route + authentication + authorization.
- Domain service + database.
- Database RLS policies.
- Storage upload/download authorization.
- Payment webhook verification and idempotency.
- Email event creation and delivery adapter.
- Recruitment workflow state transitions.
- Payroll approval and payslip generation.
- Report query and permission filtering.

Use isolated test projects or disposable test databases. Never point automated test suites at production data.

### 3.3 End-to-end (E2E) tests

Test complete user journeys through the application:

- Candidate registration to job application.
- Employer registration to approved vacancy publication.
- Recruiter sourcing to shortlist and interview.
- Staffing request to workforce deployment.
- Attendance approval to payroll preview.
- Training enrollment to completion.
- Partner referral to commission review.
- Support ticket creation to resolution.
- Invoice creation to payment confirmation and reconciliation.

Use Playwright or another maintained browser automation tool if appropriate for the selected stack. Confirm compatibility and maintenance status before adoption.

### 3.4 Manual testing

Manual QA is required for:

- Visual consistency and responsive layout.
- Bengali, Hindi and English language quality.
- Keyboard navigation and screen-reader behavior.
- Complex business rules and exception handling.
- Realistic recruiter, employer, candidate and administrator workflows.
- UAT and operational readiness.
- Content accuracy and permission-sensitive user experience.

### 3.5 Performance and security testing

Run performance and security checks at defined milestones and after material changes. Use authorized test environments and controlled test data. Do not run intrusive tests against third-party or production systems without explicit authorization.

## 4. Test environments and data

### 4.1 Environment policy

| Environment | Testing use | Data policy |
|---|---|---|
| Local development | Unit, component, basic integration | Synthetic |
| CI | Automated checks | Synthetic fixtures |
| Staging | E2E, integration, regression, UAT | Synthetic/anonymized |
| Production | Smoke checks and monitoring only | Real data; no destructive tests |

Production testing must be limited to approved, non-destructive smoke checks. Do not submit fake candidate applications, fake payments or test payroll entries into live business records.

### 4.2 Synthetic test data

Create reusable fixtures for:

- Candidate profiles with varied skills and experience.
- Employers and multiple company branches.
- YCS staff with different department roles.
- Jobs in different categories and work modes.
- Applications in every supported status.
- Staffing assignments and attendance records.
- Payroll periods and salary structures.
- Training cohorts and assessments.
- Partner referrals.
- Leads and support tickets.
- Invoices and payment states.

Use fictional names, emails, phone numbers, addresses and documents. Clearly mark fixture data as test data.

### 4.3 Test account matrix

Maintain test accounts for each role:

- Candidate.
- Employer owner.
- Employer member with limited permission.
- Corporate client.
- Recruiter.
- HR manager.
- Finance user.
- Training manager.
- Partner.
- Support agent.
- Department manager.
- Admin.
- Super Admin.

Never reuse a privileged production account for automated testing.

## 5. Requirements traceability

Every feature should connect:

`Requirement → Acceptance Criteria → Test Case → Test Result → Release Evidence`

Maintain a requirements/test matrix, for example:

| Requirement ID | Feature | Acceptance criteria | Test IDs | Status |
|---|---|---|---|---|
| AUTH-001 | Candidate registration | Valid account can register and verify email | AUTH-T01… | Pending |
| JOB-001 | Job publication | Only approved and authorized jobs become public | JOB-T01… | Pending |
| APP-001 | Candidate application | Eligible candidate can apply once per active job | APP-T01… | Pending |
| PAY-001 | Payment confirmation | Verified webhook updates payment exactly once | PAY-T01… | Pending |
| SEC-001 | Private documents | Unauthorized user cannot access private files | SEC-T01… | Pending |

Use stable IDs and update the matrix as requirements change.

## 6. Functional test suites

### 6.1 Public website and CMS

Verify:

- Homepage sections render in the approved order.
- Header, navigation, footer and mobile menu work.
- All public links resolve correctly.
- Service, industry, job, blog and contact pages load.
- CMS draft content is not publicly visible.
- Only authorized roles can create, edit, approve and publish content.
- Scheduled publishing follows the configured timezone.
- Media uploads enforce file type and size restrictions.
- Broken or missing media has a useful fallback.
- SEO title, description, canonical URL and sitemap behavior are correct.
- Cookie consent is respected by non-essential tracking.
- No fabricated statistics, client logos or testimonials appear.

### 6.2 Registration and authentication

Test:

- Valid and invalid registration data.
- Duplicate email/mobile handling.
- Email/mobile verification flow.
- Expired, incorrect and reused OTP behavior.
- OTP rate limits and resend cooldown.
- Password strength and reset flow.
- Login with valid and invalid credentials.
- Session creation, renewal and logout.
- Session invalidation after password change where required.
- Google login only if configured and approved.
- Mandatory 2FA for privileged roles.
- Invite-only staff/admin onboarding.
- Suspicious login and rate-limit behavior.
- Account lockout/recovery behavior without enabling account enumeration.

Expected result: authentication errors are safe and understandable; no OTP, password or secret is disclosed in logs or responses.

### 6.3 Roles, permissions and organization boundaries

For every protected action, test both allowed and denied cases.

Verify:

- Candidate cannot access another candidate's private profile or documents.
- Employer member sees only permitted company resources.
- Employer A cannot access Employer B's records.
- Recruiter access is limited to assigned or authorized recruitment work.
- HR role cannot access finance-only functions unless explicitly granted.
- Finance role cannot alter recruitment decisions.
- Partner sees only its own authorized referrals and commission records.
- Admin cannot perform Super Admin-only operations without explicit permission.
- Super Admin high-risk actions require appropriate confirmation and audit.
- API calls are denied even if the user manually enters a protected URL.
- Database RLS prevents cross-user and cross-organization access.

Test direct object references, modified IDs, query parameters and API payloads to detect insecure direct object reference (IDOR) vulnerabilities.

### 6.4 Candidate portal

Verify:

- Candidate can create and edit their own profile.
- Required fields and profile completion calculations are correct.
- Education, experience, skills and languages save accurately.
- Multiple permitted CV formats upload correctly.
- Invalid, oversized or malicious files are rejected.
- Candidate can control profile visibility as specified.
- Candidate can review application history.
- Candidate can withdraw an eligible application.
- Candidate cannot edit recruiter-only evaluation fields.
- Candidate can access only their own interview and offer information.
- Account deletion/deactivation requests follow the approved retention process.

### 6.5 Job portal and recruitment

Verify:

- Job creation requires required fields.
- Job creator is authorized for the employer or YCS workflow.
- Every job follows the required approval process.
- Draft, Pending, Approved, Published, Rejected, Paused, Expired and Closed statuses behave correctly.
- Rejected or draft jobs are not publicly searchable.
- Expired jobs cannot accept new applications unless explicitly reopened.
- Candidate eligibility checks are applied consistently.
- Duplicate application rules work.
- Application status transitions follow allowed paths.
- Recruiter notes are not visible to candidates or unauthorized employers.
- Shortlists and candidate comparisons respect permissions.
- Placement and joining records are not duplicated.
- Job source and recruitment funnel reporting use documented definitions.

### 6.6 Employer and corporate portal

Verify:

- Employer registration creates the correct pending verification state.
- Company details and documents are protected.
- Employer users can be invited and assigned roles.
- Vacancy requests require the appropriate authorization.
- Employers can view only candidates shared with them under the approved workflow.
- Employer feedback is linked to the correct vacancy/application.
- Contract and billing information is restricted.
- Company suspension or verification expiry blocks relevant actions safely.

### 6.7 Interview and matching

Verify:

- Interview time, timezone, interviewer and round are saved correctly.
- Conflicting schedules are detected where supported.
- Reschedule and cancellation update all relevant records.
- Notifications are not sent twice for the same event.
- Feedback and scorecards are restricted to authorized reviewers.
- Candidate matching criteria are visible to authorized users.
- AI-assisted suggestions, if later added, do not make autonomous hiring decisions.
- Human review is required for selection decisions.

### 6.8 Staffing and workforce management

Verify:

- Staffing request has a valid client and authorization.
- Employee/candidate assignment is valid and not duplicated.
- Deployment records include client, worksite, role and effective dates.
- Assignment end and renewal alerts use the correct dates.
- Attendance cannot be altered by unauthorized roles.
- Timesheets are linked to the correct employee and assignment.
- Overtime and attendance calculations follow approved rules.
- Employee exit or reassignment updates access and operational status.
- Historical staffing records remain auditable.

### 6.9 HR and payroll

Payroll is a high-impact financial and personal-data workflow. Test calculations with independently verified expected results.

Verify:

- Salary structure components and effective dates.
- Attendance and leave inputs.
- Overtime calculation rules.
- Approved additions and lawful deductions.
- Payroll period boundaries.
- Rounding rules.
- Approval and lock states.
- Payslip totals and employee access.
- Payment status and reconciliation.
- Reprocessing does not create duplicate payroll records or payments.
- Changes after payroll lock require an authorized correction process.
- Unauthorized roles cannot view salary, bank or tax details.

Do not invent statutory rates or legal rules in test fixtures. Use approved, versioned rules reviewed by qualified payroll/accounting professionals.

### 6.10 Training and partners

Training tests:

- Enrollment and eligibility.
- Capacity and duplicate enrollment.
- Attendance records.
- Assessment result calculation.
- Completion status and certificate authorization.
- Fee/payment status.

Partner tests:

- Partner registration and verification.
- Referral ownership and duplicate referral handling.
- Lead qualification and placement attribution.
- Commission calculation using approved agreement terms.
- Commission review and approval.
- Partner visibility restricted to own referrals and statements.

### 6.11 CRM and support

Verify:

- Lead creation from each supported source.
- Lead assignment and status transition.
- Duplicate detection and merge controls.
- Contact history permissions.
- Follow-up reminders.
- Support ticket priority, assignment and status.
- Internal notes are not exposed to ticket submitters.
- Attachments are private and validated.
- Ticket resolution and reopening history is retained.

### 6.12 Payments, billing and accounting

Verify:

- Checkout session/order creation is server-controlled.
- Amount and currency are validated server-side.
- Payment signature/webhook verification is correct.
- Duplicate webhook delivery is idempotent.
- Forged or invalid webhook requests are rejected.
- Payment status transitions are valid.
- Refunds require authorization and correct limits.
- Invoice totals and tax fields are calculated consistently.
- Paid/unpaid/overdue status is accurate.
- Ledger entries are auditable and not silently overwritten.
- Reconciliation identifies mismatches.
- No raw card data is stored by YCS.

Use payment gateway sandbox environments for automated payment tests.

### 6.13 Notifications and integrations

Verify:

- Correct event triggers the correct notification.
- Recipient and channel selection follow preferences and consent.
- Security-critical notices cannot be disabled where policy requires delivery.
- Retry behavior does not create duplicates.
- Provider errors are recorded safely.
- Opt-out and unsubscribe rules work.
- WhatsApp templates and messaging are used only with required consent and platform approval.
- Calendar/video integrations do not expose private meeting details to unauthorized users.

### 6.14 Analytics, search and exports

Verify:

- KPI formulas match documented definitions.
- Date filters use Asia/Kolkata business timezone where required.
- Zero denominators return a safe null/“not available” state, not misleading values.
- Search filters combine correctly.
- Search results obey access control.
- Candidate search fields are masked or hidden according to permission.
- Report exports contain only authorized rows and columns.
- Large exports run asynchronously.
- Download links expire.
- Export events are audited.
- CSV formula injection protections are applied.
- Analytics events do not contain unnecessary PII.

### 6.15 Admin and governance

Verify:

- User approval and rejection workflows.
- Role assignment requires authorization.
- High-risk actions require confirmation and audit.
- Feature flags are restricted.
- Audit records cannot be edited by ordinary administrators.
- Admin can see operational status without unrestricted access to private business data.
- Super Admin access is limited and reviewed.
- Account suspension and restoration behave predictably.
- Data export and deletion actions follow approved policy.

## 7. API testing

For every API endpoint, test:

- Valid request.
- Missing required fields.
- Invalid types and malformed JSON.
- Unauthorized request.
- Authenticated but insufficiently authorized request.
- Cross-user/cross-organization resource ID.
- Invalid state transition.
- Duplicate request/idempotency behavior.
- Rate limit behavior.
- Large payload and boundary values.
- Unexpected internal error handling.
- Pagination limits and sorting allowlists.
- Consistent response/error format.
- No sensitive stack trace or secret leakage.

Use an API collection or automated test suite generated from the approved OpenAPI contract. Keep the API contract and tests synchronized.

## 8. Database and data-integrity testing

Test:

- Foreign-key constraints.
- Unique constraints.
- Required fields and check constraints.
- Transaction rollback behavior.
- Concurrent updates to the same record.
- Duplicate webhook and job processing.
- RLS policies for each role and organization.
- Migration from the previous schema.
- Migration failure and recovery.
- Soft-delete and retention behavior.
- Data export consistency.
- Backup restore into an isolated environment.

Critical workflows must not depend only on frontend validation. Enforce integrity in the database and server layer as appropriate.

## 9. Security testing

Security testing should follow a documented scope and be performed by authorized personnel.

### 9.1 Core checks

- Authentication and session handling.
- Authorization and privilege escalation.
- IDOR and tenant isolation.
- Input validation and output encoding.
- SQL injection prevention through safe query patterns.
- Cross-site scripting (XSS).
- CSRF protection where applicable.
- SSRF protections for server-side URL fetching.
- File upload validation and private storage.
- Rate limiting and abuse protection.
- Security headers and TLS configuration.
- Secret exposure in source, build artifacts and logs.
- Dependency vulnerabilities.
- Webhook signature verification.
- Audit-log integrity and access.
- Backup access restrictions.

### 9.2 Security release blockers

Do not release with unresolved critical or high-severity vulnerabilities that affect confidentiality, integrity, authentication, authorization, payment integrity or service availability.

Severity must consider exploitability, affected data, business impact and compensating controls. Record accepted risks with an owner and review date; do not silently waive them.

### 9.3 External security review

Before public launch, arrange an appropriately scoped independent security review or penetration test when feasible. Findings must be triaged, fixed or formally risk-accepted by an authorized owner.

## 10. Accessibility testing

Target progressive WCAG 2.2 AA alignment.

Test:

- Keyboard-only navigation.
- Visible focus indicators.
- Semantic headings and landmarks.
- Form labels and useful validation messages.
- Screen-reader names for controls.
- Sufficient text and control contrast.
- Zoom and text resizing.
- Reduced-motion preference.
- Dialog focus management.
- Error identification and recovery.
- Language metadata and language switching.
- Accessible tables, charts and status announcements.

Automated accessibility tools are useful but cannot replace manual keyboard and screen-reader testing.

## 11. Responsive and browser testing

Test at representative widths:

- Small mobile.
- Standard mobile.
- Large mobile.
- Tablet portrait and landscape.
- Laptop.
- Desktop and wide desktop.

Test current supported versions of major browsers selected by YCS, including Chromium-based browsers, Firefox and Safari where available.

Verify:

- No horizontal overflow in ordinary layouts.
- Menus and dialogs work on touch devices.
- Tables have usable responsive behavior.
- Forms remain operable.
- File upload controls work.
- Dashboard charts remain readable.
- Sticky/floating controls do not obstruct content.
- Mobile navigation preserves access to key actions.

Maintain a browser/device support policy and update it periodically.

## 12. Localization and content QA

Initial languages: English, Bengali and Hindi.

Verify:

- Every user-facing string is translatable.
- No unintended mixed-language strings.
- Bengali and Hindi fonts render correctly.
- Text wrapping does not break layouts.
- Date, number and currency formats are appropriate.
- Timezone labels are clear.
- Language switch preserves the current page where feasible.
- Validation and notification templates are translated.
- Legal and contractual translations receive qualified human review.

Do not rely on machine translation alone for legal, financial or safety-critical text.

## 13. Performance testing

### 13.1 Performance scenarios

Test:

- Homepage initial load.
- Public job search.
- Candidate dashboard.
- Employer vacancy dashboard.
- Recruiter candidate search.
- Admin analytics dashboard.
- Large report export.
- File upload and download.
- Concurrent login and application submissions.
- Database-heavy list and filter queries.

### 13.2 Measurement

Track:

- Core Web Vitals.
- Server response time.
- API p50/p95 latency.
- Database query latency.
- Error rate.
- Throughput.
- Background queue delay.
- Build and deployment duration.
- Resource consumption.

Set numerical service targets after baseline measurement and business approval. Do not claim performance targets are met without reproducible test evidence.

### 13.3 Performance safeguards

- Use representative synthetic datasets.
- Record hardware/runtime and test conditions.
- Avoid uncontrolled load testing against production.
- Investigate slow query plans.
- Verify pagination and index usage.
- Ensure exports do not block interactive requests.
- Test graceful behavior under provider quota and service degradation.

## 14. Regression testing

Run regression tests after changes to shared components or critical business logic.

Minimum critical regression suite:

1. Candidate registration and verification.
2. Login, logout and password reset.
3. Candidate profile and private document access.
4. Job creation, approval and publication.
5. Candidate job search and application.
6. Recruiter shortlist and interview.
7. Employer data isolation.
8. Staffing assignment and attendance.
9. Payroll preview and approval permissions.
10. Payment sandbox and webhook idempotency.
11. Invoice and ledger consistency.
12. Admin/Super Admin access boundaries.
13. Search and report permissions.
14. Private file download.
15. Notification delivery and duplicate prevention.

## 15. UAT — User Acceptance Testing

UAT validates whether the platform supports actual YCS business operations.

### 15.1 UAT participants

Assign authorized representatives for:

- Business owner/management.
- Recruitment team.
- Candidate support.
- Employer/client operations.
- Staffing operations.
- HR/payroll.
- Finance.
- Training.
- Partner management.
- Administration.

A participant should test only the records and functions permitted by their role.

### 15.2 UAT process

1. Freeze the UAT build and record its commit/version.
2. Prepare test scripts and synthetic accounts.
3. Explain expected outcomes to participants.
4. Execute end-to-end business scenarios.
5. Record pass/fail, evidence and defects.
6. Triage defects by severity.
7. Fix and retest failed cases.
8. Obtain explicit acceptance from responsible business owners.
9. Record accepted limitations and deferred features.

### 15.3 UAT sign-off template

```text
Feature / Workflow:
Environment:
Build / Commit:
Tester Role:
Test Case IDs:
Result: PASS / FAIL / BLOCKED
Defect IDs:
Evidence Reference:
Known Limitations:
Business Owner Decision:
Approved By:
Approval Date:
```

## 16. Defect management

### 16.1 Severity

| Severity | Definition | Release impact |
|---|---|---|
| Critical / P0 | Data breach, major privilege escalation, payment/data corruption, platform unusable | Release blocked; immediate response |
| High / P1 | Major workflow unavailable or materially incorrect; serious security/privacy issue | Normally blocks release |
| Medium / P2 | Important feature defect with workaround | Fix or formally accept before release |
| Low / P3 | Minor visual, wording or low-impact behavior issue | May be scheduled after launch |

### 16.2 Defect record

Each defect should include:

- Unique ID.
- Short title.
- Environment and build.
- Role/account type used.
- Preconditions.
- Reproduction steps.
- Expected result.
- Actual result.
- Severity and priority.
- Screenshots/log references with sensitive data removed.
- Assigned owner.
- Fix version.
- Retest result.

### 16.3 Defect lifecycle

`New → Triaged → Assigned → In Progress → Fixed → Ready for Retest → Verified → Closed`

Reopen a defect if the fix fails retesting or causes a regression.

## 17. Release acceptance gates

### Gate A — Internal testing

- Critical modules are implemented sufficiently for internal workflow tests.
- Unit and integration checks run.
- Role boundaries are verified.
- No unresolved critical defect remains in the tested scope.

### Gate B — Closed beta

- Core E2E workflows pass.
- Staging environment is stable.
- Private document access is tested.
- Payment and email sandbox integrations pass.
- UAT participants complete assigned scenarios.
- High-severity defects are resolved or formally block the affected feature.

### Gate C — Public beta

- Responsive and accessibility checks completed.
- Security review completed for launch scope.
- Production-like monitoring and backup process verified.
- Legal/privacy content reviewed by qualified professionals.
- Support and incident ownership established.
- Data export and deletion workflows reviewed.
- Public beta limitations are communicated accurately.

### Gate D — Official launch

- No open critical or high-severity release blocker.
- Core business workflows pass in staging.
- Production configuration is reviewed.
- Backup restore test has succeeded.
- Production payment/email activation is explicitly approved and verified.
- Rollback procedure is available.
- UAT sign-offs are recorded.
- Staff training and support readiness are complete.
- Business owner authorizes launch.

## 18. Test automation and tooling

Choose tools based on current framework compatibility and maintainability.

Possible categories:

| Purpose | Example options |
|---|---|
| Unit/component | Vitest, Jest, React Testing Library |
| E2E/browser | Playwright |
| API | Playwright API, Postman/Newman or equivalent |
| Accessibility | axe-core and manual screen-reader checks |
| Performance | Lighthouse, k6 or equivalent |
| Dependency checks | GitHub Dependabot and supported scanners |
| Code quality | ESLint, TypeScript |
| Database | Supabase local tooling, PostgreSQL test database |
| Visual regression | Playwright screenshots or an approved visual testing service |

These are options, not mandatory dependencies. Verify licensing, maintenance, current versions, provider compatibility and cost before adoption.

## 19. CI quality gates

Pull requests should run, where relevant:

1. Dependency installation from lockfile.
2. Lint.
3. TypeScript type check.
4. Unit tests.
5. Integration tests.
6. Production build.
7. Migration validation.
8. Secret/dependency checks.
9. Accessibility smoke checks for critical UI.
10. E2E smoke tests on approved preview/staging environments.

A failed mandatory check blocks merge. Exceptions require an authorized reviewer, written reason and follow-up issue.

## 20. Test coverage policy

Coverage is a diagnostic, not a substitute for test quality.

Prioritize coverage for:

- Authentication and authorization.
- Organization and user data isolation.
- Payment verification and ledger operations.
- Payroll and attendance calculations.
- Recruitment status transitions.
- Document access and retention.
- Consent and notification preferences.
- High-risk admin actions.

Set coverage thresholds after the initial codebase baseline. Avoid writing trivial tests only to inflate percentages.

## 21. Acceptance criteria by module

A module is ready for release only when:

- Approved requirements are implemented.
- Positive and negative scenarios are tested.
- Server-side authorization is verified.
- Database integrity is protected.
- Errors and empty states are usable.
- Relevant accessibility and responsive checks pass.
- Logs do not leak sensitive data.
- Relevant documentation is updated.
- Critical regressions pass.
- Known limitations are documented.
- The responsible business owner accepts the workflow.

## 22. QA reporting

Produce a release QA report containing:

```text
Release:
Build / Commit:
Environment:
Test period:
Test scope:
Test cases planned:
Passed:
Failed:
Blocked:
Not run:
Open defects by severity:
Security findings:
Accessibility findings:
Performance findings:
Data migration status:
Backup/restore status:
UAT sign-offs:
Known limitations:
Release recommendation: GO / NO-GO
QA owner:
Business approver:
Date:
```

Do not mark unexecuted tests as passed. Clearly distinguish “not tested”, “blocked” and “failed”.

## 23. MVP vs future QA roadmap

### Phase 1 — Development foundation

- Lint and type checks.
- Unit tests for validation and business rules.
- Basic integration tests.
- Synthetic test fixtures.
- Role/permission test matrix.
- Build verification in CI.

### Phase 2 — Closed beta

- E2E tests for core candidate/employer/recruiter journeys.
- RLS and organization-isolation tests.
- Payment/email sandbox tests.
- Responsive and accessibility manual checks.
- Defect tracking and UAT.

### Phase 3 — Public beta and launch

- Full critical regression suite.
- Security review.
- Performance baseline.
- Backup restore verification.
- Finance/payroll calculation verification.
- Release sign-off and rollback rehearsal.

### Phase 4 — Growth

- Broader automated regression.
- Visual regression where valuable.
- Scheduled performance tests.
- More comprehensive accessibility automation and manual review.
- Advanced test data management.
- Failure-injection and resilience tests in controlled environments.

### Phase 5 — Enterprise/global readiness

- Country-specific workflow test packs.
- Multi-region and disaster recovery exercises.
- Independent security assessments.
- Compliance evidence and audit support.
- Advanced load and resilience testing.

## 24. Claude Code execution prompt

```text
You are implementing the testing and quality assurance foundation for the
Youthasia Consultancy Services (YCS) platform.

First inspect the repository, implemented features, package scripts, framework
versions, database schema, RLS policies, API contracts and existing tests.

NON-NEGOTIABLE RULES:
1. Do not claim a test passed unless it was actually executed successfully.
2. Do not use production data or production credentials in automated tests.
3. Use synthetic fixtures and isolated test environments.
4. Test server-side authorization and database RLS, not only UI visibility.
5. Do not weaken security controls merely to make tests pass.
6. Do not create fake business metrics, payroll rules, tax rates or legal requirements.
7. Do not run destructive tests against production.
8. Do not expose personal information, secrets, OTPs or payment data in test output.
9. Do not add a large testing dependency without explaining its purpose and maintenance.
10. Preserve existing working tests and report any tests that cannot run.

STAGE A — READ-ONLY DISCOVERY
- Inventory implemented modules and existing test coverage.
- Identify critical business workflows.
- Identify role and organization boundaries.
- Identify database RLS policies and API authorization points.
- Identify test environment limitations.
- Produce a prioritized test plan and list of missing acceptance criteria.
- Do not modify files.

STAGE B — APPROVAL
- Present proposed test tools, files, test fixtures and scripts.
- Identify any required provider or environment setup.
- Wait for approval before broad changes.

STAGE C — IMPLEMENTATION
After approval:
- Establish unit, integration and E2E test structure appropriate to the existing stack.
- Add synthetic test fixtures and role-specific test accounts.
- Add tests for authentication, authorization, RLS and organization isolation.
- Add tests for candidate, employer, recruitment and job workflows.
- Add tests for staffing, attendance and payroll calculations using approved test rules.
- Add payment webhook signature and idempotency tests using sandbox fixtures.
- Add private file access tests.
- Add analytics/report export permission tests.
- Add API validation, pagination and rate-limit tests where supported.
- Add responsive/accessibility smoke tests where practical.
- Add CI quality gates.
- Document how to run tests locally and in CI.
- Create a requirements-to-test traceability matrix.

STAGE D — VALIDATION
- Run the relevant test commands.
- Report exact pass/fail/blocked/not-run results.
- Fix failures caused by the implementation where safe.
- Do not delete or skip meaningful tests just to obtain a green build.
- Review test logs for secrets or personal information.
- Confirm no test points to production.
- Identify remaining coverage gaps and release blockers.

DELIVERABLES
1. Test strategy and module inventory.
2. Test files and fixtures created or changed.
3. Commands to run unit, integration and E2E tests.
4. Requirements-to-test matrix.
5. Actual test execution results.
6. Known gaps and unresolved defects.
7. UAT scenarios and sign-off template.
8. GO / NO-GO recommendation for the tested scope.

Do not claim that YCS is production-ready based only on automated tests.
```

## 25. Important notes

- This document defines a quality process; it does not certify legal, regulatory or security compliance.
- Payroll, tax, employment, privacy and recruitment rules must be validated by qualified professionals for the actual operating model.
- Any AI-assisted recruitment feature must be tested for transparency, bias risk, human oversight and explainability before activation.
- International recruitment remains inactive until the required country-specific legal and operational readiness is approved.
- Testing scope must be updated whenever product requirements, providers, frameworks or regulations change.

---

**End of Document 25 — Testing, Quality Assurance & Acceptance Criteria**
