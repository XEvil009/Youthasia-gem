# 11 — Staffing & Workforce Management

**Project:** Youthasia Consultancy Services (YCS)  
**Document:** Staffing operations, workforce deployment and client-site workforce administration  
**Status:** Implementation blueprint  
**Initial market:** West Bengal, India; progressive expansion across India  
**Initial rollout:** Basic functional MVP, followed by controlled operational upgrades

---

## 1. Purpose and scope

This document defines the YCS Staffing & Workforce Management module. It manages the operational lifecycle after a client’s staffing requirement has been approved: workforce planning, employee onboarding handoff, client/site assignment, deployment, roster coordination, assignment tracking, timesheet review and operational follow-up.

The module is part of the YCS internal business platform. It is not a public job board and does not replace the Candidate, Jobs & Applications, HR, Attendance or Payroll domains.

### 1.1 MVP outcomes

The first release must support:

- Client staffing requirement records linked to an approved employer/corporate account.
- Staffing request review and approval.
- Basic workforce demand planning and vacancy allocation.
- Candidate/employee selection handoff from the recruitment workflow.
- Worker onboarding status tracking and required-document checklist.
- Client, branch, worksite and assignment records.
- Deployment start/end dates and assignment status.
- Basic shift/roster planning.
- Basic assignment-level attendance and timesheet references, integrated with the HR/Attendance module.
- Assignment changes, replacement requests and end-of-assignment workflow.
- Client operational notes and issue escalation.
- Basic staffing dashboard and reports.
- Audit history and role-based access.

MVP functionality must be usable and reliable, but should not attempt to implement every advanced workforce-management feature at launch.

### 1.2 Out of scope for MVP

- Complex workforce optimization and AI scheduling.
- Automated biometric attendance.
- GPS tracking or continuous employee location monitoring.
- Automated statutory compliance determinations.
- Full payroll calculation engine (owned by Document 12).
- Full HR employee master data (owned by Document 12).
- Client self-service workforce marketplace.
- International workforce deployment before country-specific readiness.
- Automatic worker termination or disciplinary decisions.
- Unreviewed legal contract generation.

---

## 2. Business model and employment responsibility

YCS may operate under different staffing arrangements over time. The software must not assume YCS is always the employer of record.

For every staffing engagement, authorized staff must record the approved commercial and operational model, including:

- Contracting parties.
- Employer of record, where applicable.
- Who issues the employment/engagement agreement.
- Who supervises day-to-day work.
- Who controls worksite access and safety.
- Who approves attendance and timesheets.
- Who handles payroll and statutory contributions.
- Who manages leave, discipline, grievances and separation.
- Who provides equipment, uniforms or access credentials.
- Who is responsible for insurance and workplace incident processes, as applicable.
- Contract start/end and renewal terms.

These responsibilities must be derived from the signed agreement and reviewed by qualified professionals. The application must not infer legal responsibility from a generic staffing label.

### 2.1 Engagement models

Support configurable records for:

- Temporary staffing
- Contract staffing
- Permanent placement (recruitment handoff only; not necessarily a YCS-managed workforce assignment)
- Project-based workforce
- Seasonal workforce
- Part-time workforce
- Managed workforce / outsourced service (future, subject to approved operating model)

### 2.2 Operational guardrail

Do not activate an assignment until the required contract/service approval, worker status, site information and mandatory onboarding checks are complete. Exceptions require an authorized approval, documented reason and audit trail. The system must not present an incomplete or unapproved assignment as “deployed”.

---

## 3. Domain boundaries and source of truth

| Domain | Owns | Relationship to Staffing |
|---|---|---|
| Employer/Corporate | Client organization, branches, users, verification and contracts | Staffing references approved client records |
| Jobs & Applications | Vacancy and application lifecycle | Provides recruitment source and selected applicant |
| Candidate | Candidate profile, preferences and candidate documents | Supplies candidate information before onboarding |
| HR/Employee | Employee master record, employment details, HR documents and lifecycle | Owns employee record after formal onboarding |
| Staffing | Client demand, staffing requests, assignment, deployment, worksite and operational status | Owns workforce-to-client assignment |
| Attendance | Attendance events, leave and approved timesheets | Staffing references assignment and site context |
| Payroll | Pay structures, payroll calculation, payslips and payment status | Consumes approved attendance/assignment data |
| Finance | Client invoices, expenses and accounting records | Consumes approved billable staffing data |

Avoid duplicating employee or candidate master data. Staffing records should reference `employee_id` once onboarding creates an employee record. Before that point, a staffing request may reference an application/candidate through the recruitment handoff.

---

## 4. Roles and access

| Role | Typical access |
|---|---|
| Super Admin | Platform governance and exceptional access |
| Staffing Manager | Staffing requests, approvals, assignments, deployment oversight and reports |
| Staffing Coordinator | Assigned client requests, worker allocation, onboarding checklist and deployment updates |
| Recruiter | View recruitment records needed for staffing handoff; cannot alter deployment or payroll data without permission |
| HR Manager | Employee onboarding and employment records; can view relevant assignment context |
| Payroll Officer | Approved assignment and timesheet inputs required for payroll; cannot edit staffing contracts |
| Client Admin | View workforce assigned to their organization and approved operational information |
| Client Supervisor | View assigned site/team workers and submit permitted attendance/operational confirmations |
| Employee/Worker | View own assignment, worksite, shift and permitted instructions |
| Auditor/Compliance Reviewer | Read-only access to approved records within assigned scope |

### 4.1 Authorization requirements

- Enforce permissions server-side and with RLS as defense in depth.
- Client users must only see their own organization’s authorized workforce assignments.
- Client supervisors must be restricted to assigned sites/teams.
- Workers must only see their own assignment and permitted work instructions.
- Recruiters must not gain payroll or sensitive HR access by default.
- Payroll users receive only the minimum staffing information needed for payroll.
- Sensitive documents require separate permissions.
- All exports, document downloads, assignment changes and privileged overrides must be audited.
- Staff/admin accounts are invite-only; no public staff registration.

---

## 5. Staffing request lifecycle

### 5.1 Request creation

A staffing request may originate from:
- Employer/corporate portal enquiry.
- Approved client account manager.
- Internal YCS staffing team.
- Approved contract renewal or expansion.

Required fields:
- Client organization ID
- Requesting contact and authorized branch
- Request title/reference
- Job role/designation
- Industry/sector
- Number of workers required
- Skills and qualification requirements
- Experience range
- Employment/engagement type
- Work location/site
- Work mode
- Shift pattern and expected hours
- Expected start date and duration
- Salary/pay range or agreed commercial basis, subject to permissions
- Client bill rate/commercial terms, restricted to authorized finance/staffing roles
- Contract/service agreement reference
- Required onboarding documents
- Safety/training/site access requirements
- Request priority
- Request owner
- Supporting attachments

Use structured fields wherever possible. Avoid storing sensitive information in free-text notes.

### 5.2 Staffing request statuses

- `draft`
- `submitted`
- `under_review`
- `information_required`
- `commercial_review`
- `contract_pending`
- `approved`
- `sourcing`
- `partially_fulfilled`
- `fulfilled`
- `paused`
- `cancelled`
- `closed`
- `rejected`

Transitions must be controlled. Approval requires the appropriate authorized role and any required contract/commercial review. Record status history and reasons.

### 5.3 Request approval gates

Before approval, verify:
- Client organization is active and appropriately verified.
- Requesting user is authorized.
- Scope and headcount are clear.
- Role requirements are sufficiently specific and job-related.
- Worksite and shift details are known.
- Commercial terms have been reviewed by authorized personnel.
- Contract/service agreement status is valid for the intended service.
- Employment responsibility allocation is recorded.
- Operational capacity and sourcing plan are feasible.
- Any required legal, safety or compliance review is complete.

A staffing request must not be marked approved solely because a form was submitted.

---

## 6. Workforce planning and allocation

### 6.1 Demand planning

For each approved staffing request, show:

- Approved headcount
- Candidates in sourcing
- Candidates under review
- Selected candidates
- Onboarding in progress
- Ready for deployment
- Currently deployed
- Vacancies remaining
- Planned start dates
- Assignment end dates
- Replacement demand

Calculate counts from linked authoritative records where possible. Do not maintain manually editable totals that can drift from the underlying assignments.

### 6.2 Allocation workflow

1. Staffing request is approved.
2. Recruitment team sources and screens candidates.
3. Employer/client interviews or approvals occur as required.
4. Selection is recorded in Jobs & Applications.
5. Candidate accepts the offer/engagement terms through the owning workflow.
6. HR creates or confirms the employee record where YCS is responsible for onboarding.
7. Staffing creates an assignment linked to the employee and approved request.
8. Required onboarding and site readiness checks are completed.
9. Authorized manager approves deployment.
10. Worker is marked deployed and receives permitted assignment details.

For permanent placement-only services, complete the placement handoff without creating an ongoing workforce assignment unless the signed service model requires one.

### 6.3 Allocation constraints

- A worker cannot be assigned to incompatible overlapping assignments unless an authorized exception is documented.
- Check assignment date ranges, shift overlap, site and work-hour constraints.
- Flag missing skills, qualification or mandatory training evidence.
- Do not infer qualifications from a job title.
- Do not assign a worker to a site before required site access/safety checks are completed.
- Reassignment must preserve prior assignment history.
- A worker’s availability must be confirmed through the relevant HR/worker workflow.

---

## 7. Worker onboarding handoff

Staffing does not own the employee master record. It coordinates and displays the readiness checklist while HR owns employee creation and employment records.

### 7.1 Onboarding checklist

Configurable checklist items may include:
- Candidate selection confirmed
- Offer/engagement acceptance recorded
- Employment/engagement documentation completed by responsible party
- Identity/work authorization checks where lawful and required
- Required qualification or licence verification
- Contact and emergency-contact details collected by authorized HR
- Bank/payroll information collected only by authorized payroll/HR
- Tax/social-security details where legally required
- Site induction and safety briefing
- Required training completed
- Uniform/equipment issued, if applicable
- Site access approved
- Client-specific induction completed
- Worker has received assignment and escalation instructions

Do not collect documents or sensitive information unless necessary for the defined purpose. Use private storage, limited access and retention rules.

### 7.2 Readiness status

- `not_started`
- `in_progress`
- `awaiting_worker`
- `awaiting_ycs`
- `awaiting_client`
- `blocked`
- `ready_for_deployment`
- `waived_with_approval`

A waiver requires authorized approval, a reason and audit record. Mandatory legal or safety requirements cannot be waived by a generic admin override.

---

## 8. Assignment and deployment management

### 8.1 Assignment record

Each assignment should include:
- Assignment ID
- Staffing request ID
- Employee ID (required for active deployment)
- Candidate/application reference for traceability where appropriate
- Client organization ID
- Client branch/site ID
- Role/designation
- Department/team
- Supervisor/contact
- Start date and planned end date
- Actual end date
- Employment/engagement model reference
- Shift/roster reference
- Work location and work mode
- Assignment status
- Billable/non-billable classification
- Approved commercial rate reference (restricted)
- Operational instructions
- Created/updated by and timestamps

Do not duplicate salary/payroll structures or full contract content in the assignment record. Reference the owning HR/Finance/Legal records.

### 8.2 Assignment statuses

- `planned`
- `onboarding`
- `ready`
- `deployed`
- `on_hold`
- `transfer_pending`
- `extension_pending`
- `ending_soon`
- `completed`
- `terminated`
- `cancelled`

Use separate status history events. `terminated` must not be treated as a generic button; it requires an approved HR/legal workflow and reason. Staffing users may request an end or transfer but cannot independently make employment decisions outside their authority.

### 8.3 Deployment approval

Deployment is permitted only when:
- Staffing request is approved and active.
- Client/site is active and authorized.
- Employee record exists and is active.
- Required onboarding checklist is complete.
- Site induction/safety prerequisites are satisfied.
- Shift and supervisor are assigned.
- Start date is valid.
- Any required contract/insurance/access conditions are confirmed.

The deployment approval action records approver, timestamp and checklist snapshot/reference.

### 8.4 Assignment changes

Support:
- Start-date adjustment
- End-date extension request
- Site transfer
- Shift change
- Supervisor change
- Role/task change (requires role/qualification revalidation)
- Temporary hold
- Completion
- Replacement request

Changes affecting pay, employment terms, legal responsibility or client billing must route to the owning HR/Finance/Legal approval workflows. Preserve old values and reasons.

---

## 9. Client, branch and worksite management

Reference the Employer/Corporate module’s organization and branch records. Do not create duplicate client organizations.

A worksite record may include:
- Client organization and branch
- Site name/code
- Address and map coordinates only if operationally necessary
- Site contact and supervisor
- Operating hours
- Site-specific shift patterns
- Safety/induction requirements
- Access rules
- Emergency procedure reference
- Active/inactive state

Restrict site contact and safety information to users who need it. A client may manage permitted site details, but YCS approval is required before a site becomes available for worker deployment.

Do not introduce continuous worker GPS tracking. If a future feature uses location for a specific check-in purpose, it requires explicit product approval, transparency, data minimization, legal review and a non-location fallback where feasible.

---

## 10. Shift and roster management

### 10.1 MVP roster

Support basic shift templates:
- Shift name/code
- Start and end time
- Timezone
- Break duration
- Applicable days
- Site
- Required headcount
- Supervisor
- Active dates

Support assigning workers to shifts and viewing daily/weekly rosters.

### 10.2 Validation

- Handle overnight shifts correctly.
- Store actual timestamps in UTC and retain site timezone.
- Detect overlapping assignments and shifts.
- Warn when required rest periods or working-hour limits may be exceeded; rules must be configured only after qualified compliance review.
- Check required headcount against assigned active workers.
- Preserve historical rosters when shifts change.
- Notify affected workers and supervisors of approved changes.

### 10.3 Future enhancements

Rotating rosters, shift bidding, advanced availability, automated optimization and demand forecasting are future scope. No algorithm may assign shifts in a way that bypasses legal limits or human approval.

---

## 11. Attendance and timesheet integration

The Attendance module (Document 12) owns attendance events and approved timesheets. Staffing supplies assignment, site, shift and supervisor context.

### 11.1 Staffing views

Staffing users may view, according to permission:
- Attendance status for deployed workers
- Missing attendance entries
- Supervisor confirmation status
- Timesheet approval status
- Exception flags
- Assignment-level attendance summary

They must not directly edit authoritative attendance records unless a specific permission and approved correction workflow exists.

### 11.2 Client supervisor confirmation

A client supervisor may confirm hours worked or flag a discrepancy for assigned workers/site. This is an input to the Attendance/Timesheet workflow, not an automatic payroll instruction.

### 11.3 Timesheet approval

Suggested flow:
1. Attendance events collected by the Attendance module.
2. Worker or supervisor reviews exceptions.
3. Client confirmation recorded where contract requires.
4. Authorized YCS manager reviews.
5. Approved timesheet is made available to Payroll/Finance.
6. Corrections create versioned adjustment records.

Never calculate or release payroll directly from an unapproved staffing roster.

---

## 12. Replacement, absence and assignment closure

### 12.1 Replacement request

A replacement request may be raised by the client, staffing coordinator, HR or authorized supervisor.

Fields:
- Assignment ID
- Requestor
- Reason category
- Urgency
- Requested replacement date
- Operational impact
- Supporting notes
- Approval status

Reasons may include resignation/withdrawal, attendance issue, role mismatch, project change, contract change or other approved reason. Avoid storing allegations or sensitive details in broad-access notes.

### 12.2 Replacement workflow

- Record the request.
- Notify assigned Staffing Manager.
- Review contractual and HR implications.
- Determine whether the current assignment is on hold, ending or continuing during sourcing.
- Create a linked recruitment requirement if replacement is approved.
- Select and onboard replacement through normal workflows.
- Close or update the previous assignment only through authorized process.
- Preserve continuity and history.

### 12.3 Assignment end

End-of-assignment workflow may include:
- Confirm end reason and effective date.
- Notify HR, Payroll, Finance, client and worker as permitted.
- Collect client property/access credentials through approved checklist.
- Confirm final timesheet/attendance.
- Route final payroll and billing inputs to owning modules.
- Record site access removal confirmation.
- Close assignment while preserving records.

Staffing must not perform an employment termination decision on behalf of an employer unless the signed operating model and authorized process explicitly permit the relevant action. Legal/HR review is required.

---

## 13. Client operational service management

MVP should support a basic operational activity log linked to staffing request, assignment, client and site.

Examples:
- Deployment confirmation
- Site induction completed
- Shift change request
- Attendance discrepancy
- Equipment issue
- Replacement request
- Client feedback
- Safety concern escalation

Each item includes category, priority, description, owner, status, due date, related records, attachments (private), created/updated timestamps and resolution notes.

Do not use this log as a substitute for a formal grievance, incident, safeguarding or workplace safety process. Route such cases to the designated HR/support/legal process with restricted access.

---

## 14. Data model

Use UUIDs, UTC timestamps, foreign keys, versioned migrations and shared naming conventions (coordinate with Document 20).

### 14.1 Proposed tables

**`staffing_requests`**
- `id`, `client_org_id`, `client_branch_id`, `request_ref`, `title`, `role_id`/role label, `industry_id`, `headcount_requested`, `skills_json` or normalized requirement links, experience range, engagement type, site ID, shift requirements, work mode, start/end dates, commercial review reference, contract reference, status, priority, owner, submitted/approved timestamps, timestamps.

**`staffing_request_status_events`**
- `id`, `staffing_request_id`, old/new status, reason, actor, timestamp.

**`staffing_request_requirements`**
- `id`, request ID, requirement type, structured value/reference, required flag, notes, timestamps.

**`staffing_sites`**
- `id`, client organization, branch, site code/name, restricted address/contact, timezone, operating details, safety/induction reference, status, creator, timestamps.

**`staffing_site_access_requirements`**
- `id`, site ID, requirement key, description, mandatory flag, evidence type, active flag.

**`staffing_assignments`**
- `id`, staffing request, employee ID, optional application ID, client organization, site, role, supervisor, start/planned end/actual end, shift reference, engagement model reference, status, billable classification, commercial rate reference, creator/updater, timestamps.

**`staffing_assignment_status_events`**
- `id`, assignment ID, old/new status, reason, actor, timestamp.

**`staffing_assignment_changes`**
- `id`, assignment ID, change type, previous/new values (restricted JSON snapshot), reason, requested by, approved by, effective date, status, timestamps.

**`staffing_onboarding_checklists`**
- `id`, assignment ID, template/version, status, created by, timestamps.

**`staffing_onboarding_items`**
- `id`, checklist ID, item key, label, required flag, status, responsible party, due date, completed by/at, evidence reference, waiver reason/approver, timestamps.

**`staffing_shift_templates`**
- `id`, site ID, name/code, start/end local time, timezone, break minutes, applicable days, required headcount, active dates, status.

**`staffing_roster_assignments`**
- `id`, shift template, assignment ID, shift start/end UTC, timezone, roster status, created by, timestamps.

**`staffing_replacement_requests`**
- `id`, assignment ID, requestor, reason category, restricted details, urgency, requested date, status, owner, timestamps.

**`staffing_operational_issues`**
- `id`, client organization, site, assignment, category, priority, description, owner, status, due date, resolution note, restricted attachment reference, timestamps.

**`staffing_client_confirmations`**
- `id`, assignment/roster reference, confirming client user, confirmation type, period, result, note, timestamp.

**`staffing_integration_events`**
- `id`, source domain, source record ID, event type, payload reference, processing status, retry count, last error code, timestamps.

### 14.2 Relationships and constraints

- A staffing request belongs to one client organization.
- A site belongs to one client organization/branch.
- An assignment references one approved staffing request and one employee record.
- An assignment’s client organization must match the request’s client organization.
- Application/candidate references are traceability links, not duplicate profile data.
- Enforce valid date ranges and controlled status values.
- Prevent overlapping active assignments/rosters where policy requires.
- Add indexes for client, site, request status, assignment status, employee, supervisor and date ranges.
- Protect restricted commercial rates and personal contact details.
- Avoid broad JSON blobs for core relational fields.

---

## 15. API design

Use `/api/v1`. Validate all input, authorize on the server, paginate lists and audit sensitive operations.

| Method | Endpoint | Purpose |
|---|---|---|
| GET/POST | `/api/v1/staffing/requests` | List/create staffing requests |
| GET/PATCH | `/api/v1/staffing/requests/:id` | Read/update permitted fields |
| POST | `/api/v1/staffing/requests/:id/submit` | Submit request |
| POST | `/api/v1/staffing/requests/:id/approve` | Approve with authorization |
| POST | `/api/v1/staffing/requests/:id/pause` | Pause |
| POST | `/api/v1/staffing/requests/:id/close` | Close with reason |
| GET/POST | `/api/v1/staffing/sites` | List/create authorized sites |
| GET/PATCH | `/api/v1/staffing/sites/:id` | Read/update site |
| GET/POST | `/api/v1/staffing/assignments` | List/create assignments |
| GET/PATCH | `/api/v1/staffing/assignments/:id` | Read/update permitted assignment fields |
| POST | `/api/v1/staffing/assignments/:id/approve-deployment` | Approve deployment |
| POST | `/api/v1/staffing/assignments/:id/transfer` | Request/approve transfer |
| POST | `/api/v1/staffing/assignments/:id/extend` | Request extension |
| POST | `/api/v1/staffing/assignments/:id/complete` | Complete assignment |
| GET/POST | `/api/v1/staffing/assignments/:id/onboarding` | Read/create checklist |
| PATCH | `/api/v1/staffing/onboarding-items/:id` | Update checklist item |
| GET/POST | `/api/v1/staffing/shift-templates` | List/create shift templates |
| GET/POST | `/api/v1/staffing/rosters` | View/create roster assignments |
| POST | `/api/v1/staffing/assignments/:id/replacement-requests` | Create replacement request |
| GET/PATCH | `/api/v1/staffing/operational-issues/:id` | Read/update operational issue |
| POST | `/api/v1/staffing/assignments/:id/client-confirmations` | Record client confirmation |
| GET | `/api/v1/staffing/reports/overview` | Authorized staffing metrics |

Do not trust client-supplied employee/client/site IDs. Validate all relationships and permissions. Use idempotency for event-driven handoffs. Document contracts in Document 21.

---

## 16. Notifications

Trigger events for:
- Staffing request submitted/approved/rejected/paused.
- Information or contract review required.
- Worker selected for staffing handoff.
- Onboarding checklist pending/completed/blocked.
- Deployment approved or delayed.
- Assignment start/end approaching.
- Shift or site change approved.
- Replacement request submitted/updated.
- Client confirmation pending.
- Operational issue assigned/escalated.
- Assignment completed.

Channels: in-app and transactional email initially; WhatsApp only through approved Business API templates and valid consent. Do not include sensitive HR, payroll, identity or contract details in messages. Use authenticated links. Respect notification preferences except mandatory security/operational notices. Avoid duplicate reminders.

---

## 17. UI and dashboard requirements

Use the YCS Royal Luxury design system (Document 02), responsive and accessible.

### 17.1 Staffing dashboard
- Approved open staffing requests
- Requested vs fulfilled headcount
- Onboarding in progress/blocked
- Ready for deployment
- Active deployed workforce
- Assignments ending soon
- Replacement requests
- Pending client confirmations
- Operational issues by priority

Metrics must be calculated from source records and permission-filtered.

### 17.2 Staffing request workspace
- Request summary and client context
- Requirements/headcount
- Commercial/contract approval status (restricted fields)
- Sourcing and fulfillment progress
- Linked applications/selected candidates
- Request status timeline
- Approval actions based on role

### 17.3 Assignment detail
- Worker identity summary (minimum necessary)
- Client/site/role/supervisor
- Start/end dates and shift
- Onboarding readiness
- Deployment status/timeline
- Attendance/timesheet summary from owning module
- Change/replacement history
- Operational notes and actions

### 17.4 Site and roster pages
- Client/branch/site list
- Site readiness and induction requirements
- Shift templates
- Daily/weekly roster
- Conflict warnings
- Accessible list alternative to calendar/grid

### 17.5 Worker view
- Own active assignment
- Worksite and supervisor contact
- Approved shift/roster
- Assignment instructions
- Required onboarding tasks
- Support/escalation contact

Do not expose client commercial rates, other workers’ personal details or internal YCS notes.

### 17.6 Client view
- Own approved staffing requests
- Own deployed workforce within authorized sites
- Permitted assignment status
- Roster and attendance confirmation tasks
- Replacement/operational request submission

Client views must never expose another client’s records or YCS internal commercial margin.

---

## 18. Security, privacy and compliance

- Enforce server-side RBAC and organization/site scoping on every request.
- Apply RLS as defense in depth.
- Keep service-role keys server-side.
- Restrict employee documents, identity details, bank/tax data and commercial rates to authorized domains/roles.
- Store private files in private buckets with short-lived signed URLs.
- Validate file type, size and content.
- Audit profile/document access, exports, deployment approval, assignment changes and privileged overrides.
- Do not log passwords, OTPs, tokens, bank details, full identity numbers or document contents.
- Apply data minimization, purpose limitation, retention and deletion policies.
- Do not introduce hidden or continuous worker tracking.
- Provide clear notices for any attendance/location feature.
- Review Indian labor, wage, working-hours, overtime, social-security, contract-labor, workplace safety, privacy, tax and state-specific requirements with qualified legal/accounting professionals.
- Do not treat a software status as proof of statutory compliance.
- International staffing remains disabled until country-specific licensing, immigration, employment and data-transfer requirements are reviewed and approved.

This blueprint is not legal advice.

---

## 19. Analytics and reporting

MVP reports:
- Staffing requests by status, client, site and role.
- Requested, approved, selected, onboarded, deployed and remaining headcount.
- Time from request approval to first deployment.
- Onboarding completion and blocked reasons.
- Active assignments and assignments ending soon.
- Site/shift headcount coverage.
- Replacement request volume and resolution time.
- Attendance/timesheet exception summary from the Attendance domain.
- Assignment completion and extension counts.

Use documented metric definitions. Do not compare teams or clients without context such as role complexity, location, volume and contract model. Restrict client reports to that client’s own data.

---

## 20. Reliability and performance

- Paginate requests, assignments, sites and operational issue lists.
- Index client/site/status/date/employee references.
- Use background jobs for notifications and cross-domain synchronization.
- Use transactional outbox or equivalent reliable event handling for employee onboarding and assignment handoffs.
- Make retries bounded and idempotent.
- Show pending/failed integration status to authorized staff.
- Never assume an HR employee record, payroll input or invoice was created until the owning module confirms it.
- Preserve history when assignment dates, shifts or sites change.
- Monitor failed handoffs, notification failures, stale onboarding checklists and overdue operational issues.

---

## 21. Testing and acceptance criteria

### 21.1 Unit tests
- Staffing request state transitions.
- Approval gate validation.
- Headcount calculations from linked records.
- Assignment date and overlap validation.
- Onboarding readiness calculation.
- Shift timezone and overnight shift handling.
- Deployment eligibility.
- Client/site/employee relationship validation.
- Role and organization scope helpers.

### 21.2 Integration tests
- Create request for an authorized client.
- Prevent unauthorized client request creation.
- Approve only after required review gates.
- Create assignment from valid employee/request.
- Reject assignment when client/request relationship mismatches.
- Prevent deployment while mandatory onboarding is incomplete.
- Record site/shift transfer and preserve history.
- Confirm attendance through Attendance integration without duplicating attendance data.
- Send approved timesheet reference to Payroll only through the owning workflow.
- Create replacement request and link it to recruitment workflow.
- Ensure client user sees only own organization/site records.
- Ensure worker sees only own assignment.

### 21.3 Security tests
- Cross-client IDOR attempts.
- Worker access to another worker’s assignment.
- Client access to internal commercial margin.
- Recruiter access to restricted payroll/HR fields.
- Unauthorized document downloads.
- RLS policy verification.
- Sensitive data leakage through logs, exports or API payloads.
- Unauthorized deployment approval.
- Audit log tampering attempts.

### 21.4 End-to-end acceptance
1. Employer submits a staffing requirement.
2. Authorized YCS staff reviews commercial and contract prerequisites.
3. Staffing Manager approves the request.
4. Recruitment workflow selects a candidate.
5. HR completes employee onboarding and creates the employee record.
6. Staffing Coordinator creates an assignment linked to the approved request and employee.
7. System blocks deployment while a mandatory checklist item remains incomplete.
8. Authorized approver confirms readiness and approves deployment.
9. Worker sees only their assignment and shift instructions.
10. Client supervisor sees only assigned site workers and can submit permitted confirmations.
11. Attendance module remains source of truth for attendance and timesheets.
12. Assignment transfer/extension preserves history and routes relevant approvals.
13. Assignment closure triggers appropriate HR/Payroll/Finance handoffs without duplicate records.

---

## 22. Implementation phases

### Phase 1 — Core MVP
- Staffing request create/review/approval
- Client/site references
- Basic workforce planning and headcount tracking
- Recruitment-to-HR handoff references
- Onboarding checklist
- Assignment create/update and deployment approval
- Basic shift templates and rosters
- Attendance/timesheet read-only integration
- Replacement request and assignment closure
- Basic operational issue log
- RBAC, audit, notifications and dashboard

### Phase 2 — Operational improvements
- Client portal staffing workspace
- More detailed roster management
- Client supervisor confirmations
- Assignment transfer/extension workflows
- Operational SLA tracking
- Advanced reports and exports
- Calendar and approved external integrations

### Phase 3 — Advanced workforce operations
- Multi-site workforce planning
- Demand forecasting
- Shift optimization with human approval
- Advanced client service workflows
- API integrations with approved HRMS/ERP systems
- Mobile/PWA worker self-service enhancements

Do not add GPS tracking, biometrics or automated employment decisions as routine “upgrades”; each requires separate necessity, proportionality, security and legal review.

---

## 23. Definition of done

The module is ready for controlled beta when:
- Staffing request approval gates work.
- Every assignment links to an approved request and valid employee record.
- Employment responsibility and contract references are captured where applicable.
- Onboarding readiness blocks deployment when mandatory items are incomplete.
- Assignment changes preserve history and require appropriate approvals.
- Client and site access are correctly scoped.
- Attendance and Payroll source-of-truth boundaries are respected.
- Sensitive HR, identity and commercial data are protected.
- Critical RLS/IDOR tests pass.
- Notifications and cross-domain handoffs are reliable and idempotent.
- Reports reconcile to underlying records.
- Privacy, legal and operational review is completed for the launch scope.
- Backup, monitoring and owner release approval are in place.

---

## 24. Instructions for Claude Code

### Claude Code execution prompt

> Implement Document 11 — Staffing & Workforce Management — in the existing YCS repository.
>
> **Before coding:**
> 1. Inspect the repository structure, dependencies, migrations, design system and existing domain services.
> 2. Read the YCS master blueprint and Documents 05–10, especially Employer, Candidate, Jobs & Applications, Interview, HR/Attendance/Payroll, Finance, Legal, API and Security specifications.
> 3. Identify existing organization, branch, candidate, application, employee, attendance, payroll, contract and notification entities.
> 4. Reuse existing source-of-truth records. Do not create duplicate client organizations, candidate profiles, employee records, attendance events, payroll records or invoices.
> 5. Report repository findings, schema conflicts and an implementation plan before changing files.
>
> **Architecture and business rules:**
> - Follow the existing Next.js App Router, React, TypeScript, Tailwind and Supabase conventions.
> - Keep Staffing as a domain module in the modular monolith.
> - Enforce server-side authorization and RLS defense in depth.
> - Staffing owns staffing requests, assignments, deployment and site/roster context.
> - HR owns employee master records; Attendance owns attendance/timesheets; Payroll owns pay calculations; Finance owns invoices/accounting.
> - Do not assume YCS is employer of record. Capture approved responsibility allocation and contract references.
> - Do not activate deployment before required approval and onboarding readiness.
> - Keep GPS tracking, biometrics, automated employment decisions and international staffing out of MVP.
> - Use idempotent cross-domain events and preserve audit history.
> - Protect personal, identity, HR, payroll and commercial data.
>
> **Implementation stages:**
> 1. Domain types, status transitions and validation schemas.
> 2. Database migrations, constraints, indexes and RLS.
> 3. Staffing request services and API routes.
> 4. Client/site references and staffing request workspace.
> 5. Onboarding checklist and HR handoff.
> 6. Assignment/deployment workflow.
> 7. Shift templates and basic rosters.
> 8. Attendance/Payroll read-only and event-based integration.
> 9. Replacement, transfer, extension and closure workflows.
> 10. Notifications, audit, dashboard, tests and documentation.
>
> **Testing:** add unit, integration and E2E tests for all acceptance scenarios. Explicitly test cross-client IDOR, worker data isolation, commercial-rate protection, recruiter/payroll separation, unauthorized deployment and duplicate handoffs. Test date/timezone/overnight shifts and history preservation.
>
> **Delivery:** implement only the approved MVP scope; avoid unrelated refactoring. Run lint, typecheck, tests and production build, and report exact results. Document migrations, environment variables, setup, limitations and external dependencies. Do not invent provider capabilities or legal conclusions. Do not deploy, incur paid costs or modify production data without explicit approval.

---

## 25. Dependencies on other YCS documents

Coordinate this module with:

- Document 05 — Authentication, Registration & Verification
- Document 06 — Roles, Permissions & Account Management
- Document 07 — Candidate Portal & Profile
- Document 08 — Jobs, Applications & Recruitment
- Document 09 — Employer & Corporate Portals
- Document 10 — Interview & Candidate Matching
- Document 12 — HR, Attendance & Payroll
- Document 15 — Support, CRM & Lead Management
- Document 16 — Payments, Billing & Accounting
- Document 17 — Legal, Documents & Compliance
- Document 18 — Notifications & External Integrations
- Document 19 — Admin, Super Admin & Governance
- Document 20 — Database Schema & ER Diagram
- Document 21 — API Contracts & OpenAPI
- Document 22 — Security, Privacy & Trust
- Document 23 — Analytics, Search & Reporting
- Document 25 — Testing, QA & Acceptance
- Document 26 — Backup, Monitoring & Incident Response

When documents conflict, preserve domain ownership, data security and the signed business/contract model. Record and resolve the conflict in the master blueprint before implementation.

---

## 26. Legal and operational note

This document is a product and engineering specification, not legal advice. Staffing arrangements, employer-of-record responsibilities, wages, working hours, overtime, social-security contributions, contract-labor requirements, workplace safety, privacy, tax and state-specific obligations must be reviewed against the actual YCS operating model by qualified legal and accounting professionals before launch. International deployment must remain disabled until country-specific licensing, immigration, employment, tax and data-protection requirements have been independently reviewed and approved.
