# 12 — HR, Attendance & Payroll

**Project:** Youthasia Consultancy Services (YCS)  
**Document:** Internal HR operations, employee records, attendance, leave, timesheets and payroll  
**Status:** Implementation blueprint  
**Initial market:** West Bengal, India; progressive expansion across India  
**Initial currency:** INR  
**Initial rollout:** Basic functional MVP, with advanced HR/payroll capabilities phased in after operational and compliance review

---

## 1. Purpose and scope

This document specifies the YCS HR, Attendance & Payroll module. It supports YCS’s internal workforce and, where the signed service model and permissions allow, workers deployed to client sites. It maintains employee records, onboarding, organization assignments, attendance, leave, timesheets, payroll inputs, payroll review and payslip/payment status.

The module must distinguish between:
- YCS’s own employees.
- Workers employed by a client or another entity.
- Workers for whom YCS is contractually responsible for payroll administration.
- Workers whose payroll is managed by an external provider.

Do not assume YCS is the legal employer or payroll owner for every worker in the Staffing module.

### 1.1 MVP outcomes

- Employee directory and basic employee profiles.
- Employee onboarding and offboarding checklists.
- Department, designation, manager and reporting relationships.
- Basic internal staff attendance (manual present/absent and monthly overview).
- Basic attendance for authorized workforce assignments where contractually applicable.
- Leave request, review and approval workflow.
- Basic shift and timesheet records or integration with Staffing.
- Configurable salary structure references and payroll input collection.
- Payroll period creation, review, approval and payment-status tracking.
- Payslip record and secure download for authorized employees.
- HR announcements and employee self-service basics.
- Role-based access, audit history and basic reports.

### 1.2 Out of scope for MVP

- Fully autonomous payroll or statutory compliance calculations.
- Biometric attendance or continuous GPS tracking.
- Complex performance-management suite.
- Automated disciplinary or termination decisions.
- Advanced benefits/insurance administration.
- International payroll and multi-country tax calculations.
- Unreviewed legal interpretations or statutory filing automation.
- Bank transfers without approved payment-provider integration and explicit authorization.

---

## 2. Employment and payroll responsibility model

For every employee/worker record, the system must distinguish the legal employer from the organization administering HR or payroll.

Capture, where applicable:
- Legal employer entity.
- Contracting organization.
- HR record owner.
- Payroll administrator.
- Worksite/client organization.
- Employment/engagement type.
- Effective employment dates.
- Applicable policy and payroll jurisdiction.
- Contract/appointment letter reference.
- Responsibility for attendance approval, leave approval and payroll approval.
- Responsibility for statutory deductions, contributions, tax withholding and payslip issuance.

Use a reviewed responsibility configuration rather than deriving legal responsibility from a label such as “staffing” or “outsourced”.

### 2.1 Worker categories

Support configurable categories:
- YCS employee.
- Client employee (only if YCS has an authorized HR administration role).
- Contract worker.
- Temporary worker.
- Part-time worker.
- Intern/trainee.
- Consultant/freelancer, subject to proper classification.
- Other approved category.

Worker classification and employment status require qualified legal review. The software must not automatically decide whether an individual is an employee or independent contractor.

### 2.2 Payroll ownership modes

- YCS-managed payroll.
- Client-managed payroll (YCS may view limited approved status only).
- External payroll provider.
- Payroll not applicable.

Only the authorized payroll owner may create, calculate, approve or mark payroll as paid. The system should record who performed each action and under which organization’s authority.

---

## 3. Domain boundaries and source of truth

| Domain | Owns | HR module relationship |
|---|---|---|
| Authentication | Login identity, credentials and sessions | HR links employee profile to user account |
| Organization | Departments, designations, reporting structure and internal organization | HR references organization records |
| Staffing | Client staffing requests, assignments, deployment, site and roster context | HR references assignments; does not own them |
| Candidate | Candidate profile before employment onboarding | HR creates/links employee record after authorized handoff |
| HR | Employee master data, employment lifecycle, leave and HR documents | Source of truth for employee records |
| Attendance | Attendance events, corrections, timesheets and approvals | HR module may own the attendance subdomain or use a dedicated bounded service/table group; keep one authoritative owner |
| Payroll | Pay structures, payroll runs, payslips, deductions and payment status | Source of truth for payroll records |
| Finance | Accounting ledger, expense, client invoice and reconciliation | Payroll sends approved accounting entries through controlled integration |
| Legal/Documents | Contracts, policy versions and legal document templates | HR references secured documents |

**Important implementation decision:** Documents 11 and 12 must agree on ownership. Staffing may display attendance/timesheet summaries, but the authoritative attendance and timesheet records must live in one module only. For this blueprint, Attendance is treated as a subdomain within Document 12, with Staffing consuming its approved outputs.

Do not duplicate candidate or employee identity records. Link them through a controlled onboarding conversion/handoff.

---

## 4. Roles and permissions

| Role | Typical permissions |
|---|---|
| Super Admin | Governance and exceptional access; all sensitive access audited |
| HR Manager | Employee lifecycle, onboarding, leave and HR administration |
| HR Officer | Assigned employee records and permitted HR workflows |
| Attendance Manager | Attendance policies, correction review and attendance reports |
| Attendance Officer | Daily attendance entry and exception handling within scope |
| Payroll Manager | Salary configuration, payroll preparation/review/approval according to separation of duties |
| Payroll Officer | Payroll inputs and calculations within assigned scope |
| Department Manager | Team attendance/leave approvals and limited team directory |
| Staffing Manager | Assignment context and approved attendance/timesheet summary |
| Client Supervisor | Only assigned-site confirmations where the contract permits |
| Employee/Worker | Own profile fields, attendance, leave, payslips and permitted documents |
| Auditor | Read-only scoped access to approved audit/reporting data |

### 4.1 Separation of duties

- Payroll preparer should not be the sole final approver for the same payroll run where staffing permits.
- HR users should not automatically see bank account details or full tax identifiers.
- Department managers see only their team’s permitted information.
- Client supervisors cannot see YCS employee records outside their assigned workforce/site scope.
- Employees cannot alter approved attendance or payroll records.
- Super Admin access to highly sensitive payroll/identity data must be exceptional, justified and audited.
- Staff/admin accounts are invite-only.

Enforce server-side RBAC and RLS as defense in depth. UI restrictions alone are insufficient.

---

## 5. Employee lifecycle

### 5.1 Employee creation and onboarding

Employee creation should originate from an authorized HR workflow, normally after selection/offer acceptance in Jobs & Applications or an approved internal hiring process.

Onboarding stages:
1. Authorized selection/engagement handoff received.
2. HR verifies required information and classification.
3. Employee record created or matched to an existing record.
4. Employee account invitation issued where applicable.
5. Appointment/engagement documents completed by responsible party.
6. Department, designation, manager and work location assigned.
7. Required policy acknowledgements recorded.
8. Payroll profile setup completed by authorized payroll staff if YCS manages payroll.
9. Attendance/leave eligibility configured.
10. Required training and induction recorded.
11. Employee status changed to active after authorized checks.

Prevent duplicate employee records using controlled matching and authorized merge workflows. Do not merge records solely on name similarity.

### 5.2 Employee statuses

- `preboarding`
- `active`
- `on_leave`
- `suspended_pending_review`
- `notice_period`
- `inactive`
- `separated`
- `archived`

Status transitions require permission, effective date and reason. Do not treat a status change as a legal employment decision. “Suspended” or “separated” actions must be tied to approved HR/legal processes.

### 5.3 Employee profile fields

Core:
- Employee ID/code.
- Linked user account.
- Legal employer reference.
- Department and designation.
- Reporting manager.
- Employment category and status.
- Joining/effective date and end date.
- Work location.
- Contact details needed for HR.
- Emergency contact only where justified and access-restricted.
- Employment agreement reference.
- Profile photo optional and not used for automated assessment.

Sensitive fields such as government identifiers, bank details, tax identifiers, health information or protected-category data must be collected only when necessary, with purpose, legal review, restricted access and retention controls. Do not place such fields in general employee profile responses.

---

## 6. Organization, department and designation

Use the Organization module (Document 19/20) as the source for YCS departments and organizational units where available.

MVP:
- Department list.
- Designation/job-title list.
- Employee-to-department assignment.
- Reporting manager.
- Effective dates for transfers.
- Basic org directory.
- Department-wise headcount.

Future:
- Multi-level organizational hierarchy.
- Cost centers.
- Matrix reporting.
- Position budgeting.
- Multi-entity organization structures.

Maintain assignment history. A department transfer must not overwrite prior history.

---

## 7. Attendance management

### 7.1 MVP attendance modes

For initial internal YCS staff attendance:
- Manual attendance entry by authorized Admin/Attendance Officer.
- Present/Absent status.
- Date-wise overview.
- Monthly attendance report.
- Correction request and approval history.

For workers deployed to client sites, support only approved attendance capture modes defined by the contract and policy. Client supervisor confirmation may be an input, not automatically an approved attendance record.

### 7.2 Attendance statuses

Configurable values:
- `present`
- `absent`
- `half_day`
- `on_leave`
- `holiday`
- `weekly_off`
- `late`
- `early_departure`
- `work_from_home`
- `field_duty`
- `pending_review`
- `not_recorded`

Avoid conflicting status combinations. For example, “on leave” and “present” on the same scheduled period should require a correction workflow rather than silent overwrite.

### 7.3 Attendance record fields

- Employee ID.
- Work date and applicable timezone.
- Attendance status.
- Scheduled shift reference.
- Check-in/check-out timestamps, if enabled.
- Source (`manual`, `employee_submission`, `supervisor_confirmation`, `approved_integration`).
- Worksite/assignment reference where applicable.
- Notes with restricted visibility.
- Created by/updated by.
- Approval state and audit history.

For MVP manual attendance, do not require GPS or biometric information.

### 7.4 Attendance correction

Employee or manager may submit a correction request with:
- Date/period.
- Requested correction.
- Reason.
- Supporting evidence only if necessary.

An authorized reviewer approves/rejects. Store original record, requested value, decision, actor, timestamp and reason. Do not overwrite approved history without an auditable correction event.

### 7.5 Attendance policy configuration

Policies may define workdays, weekly off, holiday calendar, shift rules, grace periods and approval requirements. Statutory working-hour, overtime and rest-period rules must be configured only after qualified legal review. Do not hardcode one policy for every state, client or worker category.

---

## 8. Shift and roster integration

Staffing owns client-site shift templates and roster assignment context (Document 11). HR/Attendance consumes the approved roster reference and owns attendance events.

For internal YCS employees, HR may configure simple office shifts:
- Shift name.
- Start/end local time.
- Timezone.
- Applicable weekdays.
- Break duration.
- Effective dates.
- Assigned department/employee group.

Handle overnight shifts using UTC timestamps and the relevant IANA timezone. Avoid comparing local clock strings without date context.

Any roster change that affects attendance or payroll must be versioned and communicated to affected workers.

---

## 9. Leave management

### 9.1 Leave types

Configurable categories may include:
- Annual/earned leave.
- Casual leave.
- Sick leave.
- Unpaid leave.
- Compensatory off.
- Maternity/paternity or other statutory leave categories where applicable.
- Special leave.
- Other policy-defined leave.

Availability and entitlement must be determined by applicable law, employment terms and approved policy—not by a generic default.

### 9.2 Leave workflow

1. Employee submits leave request.
2. System checks configured balance/calendar rules (informational, not legal determination).
3. Manager/HR reviews.
4. Approve, reject or request information.
5. Attendance calendar is updated through a controlled event.
6. Employee receives notification.
7. Corrections/cancellations preserve history.

Request fields: leave type, start/end date, partial-day details, reason (optional or policy-required), attachment only when necessary, handover note if appropriate, status and reviewer.

### 9.3 Leave statuses

`draft`, `submitted`, `under_review`, `information_required`, `approved`, `rejected`, `cancel_requested`, `cancelled`.

Approved leave should not be silently edited. Changes require a new version or cancellation/re-submission workflow.

### 9.4 Leave privacy

Do not expose medical diagnoses or detailed health information to line managers. Where documentation is legally/policy-required, collect the minimum necessary and restrict it to authorized HR personnel. Do not require a diagnosis in a general leave request.

---

## 10. Timesheet management

Attendance records and timesheets are related but distinct:
- Attendance records presence/absence and time events.
- Timesheets record hours or work units submitted for a period/project/client.
- Payroll consumes approved, applicable time inputs only.

MVP:
- Weekly or monthly timesheet period.
- Employee/worker and assignment/project reference.
- Date, regular hours, overtime hours (if legally and contractually applicable), leave/absence reference and work description.
- Employee submission.
- Supervisor/client confirmation where required.
- YCS authorized review.
- Approved/rejected/returned status.
- Versioned correction.

Suggested statuses: `draft`, `submitted`, `client_review`, `ycs_review`, `approved`, `rejected`, `returned_for_correction`, `locked`.

Overtime calculations and eligibility must be based on reviewed policy and applicable law. Do not use a simple multiplication rule as a substitute for legal validation.

---

## 11. Payroll management

### 11.1 Payroll MVP boundary

MVP should support controlled payroll preparation and tracking, but production payroll calculations must not be enabled until salary rules, statutory deductions, tax settings, rounding, effective dates and sample outputs have been validated by qualified payroll/accounting professionals.

The application may initially support:
- Employee payroll profile references.
- Salary component configuration.
- Payroll period creation.
- Approved attendance/timesheet input import.
- Draft payroll calculation using reviewed configuration.
- Variance review and approval.
- Payslip generation.
- Payment status tracking.
- Payroll reports and audit history.

### 11.2 Salary structure

Configurable components:
- Basic pay.
- House rent allowance (HRA), where applicable.
- Other allowances.
- Bonus/incentive.
- Overtime component, where applicable and lawful.
- Reimbursements.
- Deductions.
- Employer contributions (where applicable).
- Tax withholding and statutory contributions as reviewed.

Each component needs:
- Code and display name.
- Earning/deduction/employer-contribution classification.
- Calculation method.
- Fixed/percentage/units basis.
- Effective start/end date.
- Tax/statutory treatment configuration reference.
- Rounding rule.
- Approval and version history.

Do not hardcode universal percentages or statutory thresholds in application code. Use dated, reviewed configuration and maintain a record of the authority/reviewer and effective date.

### 11.3 Payroll period

Fields:
- Payroll entity/legal employer.
- Period start/end.
- Pay date.
- Currency (INR initially).
- Employee population/filter.
- Status.
- Calculation version.
- Prepared by.
- Reviewed by.
- Approved by.
- Locked timestamp.

Statuses:
`draft`, `inputs_pending`, `calculation_ready`, `calculated`, `under_review`, `returned`, `approved`, `payment_processing`, `partially_paid`, `paid`, `locked`, `cancelled`.

### 11.4 Payroll calculation workflow

1. Create payroll period.
2. Confirm payroll entity and eligible employee population.
3. Import approved attendance/timesheet inputs.
4. Apply effective salary structures and approved policy configuration.
5. Calculate draft earnings/deductions.
6. Flag missing data, unusual variance and exceptions.
7. Payroll Officer reviews.
8. Payroll Manager/authorized approver approves.
9. Lock approved payroll snapshot.
10. Generate payslips.
11. Execute payment through separately approved process/provider or record externally completed payment.
12. Reconcile payment status and accounting handoff.
13. Preserve immutable payroll run history.

Any correction after approval requires a controlled adjustment/reversal or supplemental payroll run. Do not edit a paid payroll run in place.

### 11.5 Payroll controls

- Prevent duplicate payroll runs for the same employee/entity/period unless explicitly marked as adjustment.
- Validate salary structure effective dates.
- Use decimal-safe arithmetic; avoid floating-point currency calculations.
- Define currency precision and rounding per reviewed configuration.
- Require review for unusual gross/net changes.
- Separate preparation and approval where possible.
- Lock approved payroll snapshots.
- Record calculation inputs/version and output breakdown.
- Never infer payment success from a submitted API request; require provider confirmation or verified manual reconciliation.
- Do not store full payment card details.
- Protect bank details and payment references.

### 11.6 Payslips

Payslip should include only required information:
- Employer/payroll entity.
- Employee reference and name.
- Payroll period and pay date.
- Earnings breakdown.
- Deductions and contributions as applicable.
- Gross pay, net pay and currency.
- Payment status/reference where appropriate.
- Generation timestamp and version.

Payslips are private employee documents. Use authenticated access or short-lived signed URLs. Do not expose them through public storage or guessable paths.

---

## 12. Employee self-service

MVP employee dashboard:
- Profile summary and permitted profile update requests.
- Attendance calendar and monthly summary.
- Leave balance/request/history.
- Timesheet submission where enabled.
- Payslip list/download where YCS manages payroll.
- Employment/HR documents with permission.
- Announcements and policy acknowledgements.
- Assignment/worksite link where applicable.
- Support contact.

Sensitive profile changes (legal name, employment terms, bank/tax data) require HR/payroll verification and approval. Employees should not edit authoritative payroll or approved attendance records directly.

---

## 13. HR announcements and internal tasks

### 13.1 Announcements

Support:
- Announcement title/body.
- Audience (all staff, department, location or selected employees).
- Publish/expiry dates.
- Author and approver.
- Attachment reference.
- Read/acknowledgement status where required.
- Version/history.

Do not send confidential HR or payroll information in broad announcements.

### 13.2 Basic HR tasks

Create, assign and track tasks such as onboarding checklist, document follow-up, policy acknowledgement and exit checklist. Each task has owner, due date, status, priority and related employee/record. Keep task notes permission-scoped.

---

## 14. Offboarding and separation workflow

Offboarding may include:
- Authorized separation/contract-end reference.
- Effective date and approved reason category.
- Notice/handover checklist.
- Asset and access return.
- Final attendance/timesheet review.
- Payroll/settlement handoff.
- Benefits or statutory document handoff where applicable.
- Document access restriction.
- Account/session deactivation at the approved time.
- Exit interview optional and access-restricted.
- Record retention according to approved schedule.

The software must not make or recommend termination decisions. HR/legal authorities and the legally responsible employer make employment decisions. Preserve records subject to retention and legal hold requirements.

---

## 15. Data model

Use UUID primary keys, foreign keys, UTC timestamps, versioned migrations and shared conventions from Document 20. Coordinate table ownership before migrations.

### 15.1 Proposed tables

**`employees`**
- `id`, `employee_code`, `user_id`, `legal_employer_org_id`, `department_id`, `designation_id`, `manager_employee_id`, `worker_category`, `employment_status`, `joining_date`, `effective_end_date`, `work_location_id`, `profile_visibility`, creator/updater, timestamps.

**`employee_employment_records`**
- `id`, employee ID, employer entity, employment/engagement type, agreement reference, effective start/end, payroll ownership mode, HR owner, approved responsibility configuration, status, timestamps.

**`employee_contact_details`**
- `id`, employee ID, contact type, encrypted/restricted value, verification state, effective dates, timestamps.

**`employee_documents`**
- `id`, employee ID, document type, private storage reference, owner domain, access classification, verification status, expiry date, retention category, timestamps.

**`employee_onboarding_checklists`**
- `id`, employee ID, template/version, status, created by, timestamps.

**`employee_onboarding_items`**
- `id`, checklist ID, item key, required flag, status, responsible party, due/completed dates, evidence reference, timestamps.

**`employee_status_events`**
- `id`, employee ID, old/new status, reason, actor, effective date, timestamp.

**`employee_org_assignments`**
- `id`, employee ID, department, designation, manager, location, effective start/end, approved by, timestamps.

**`attendance_policies`**
- `id`, name, applicable organization/worker group, timezone, workday rules, holiday calendar reference, grace configuration, version, effective dates, approval metadata.

**`attendance_records`**
- `id`, employee ID, work date, timezone, status, shift reference, check-in/out UTC, source, assignment/site reference, approval state, creator/updater, timestamps.

**`attendance_correction_requests`**
- `id`, attendance record, requester, proposed values, reason, status, reviewer, decision reason, timestamps.

**`attendance_status_events`**
- `id`, attendance record, old/new status, actor, reason, timestamp.

**`leave_types`**
- `id`, name/code, policy reference, paid/unpaid classification, eligibility configuration, effective dates, active flag.

**`leave_balances`**
- `id`, employee, leave type, period, opening/accrued/used/adjusted balance, calculation version, timestamps.

**`leave_requests`**
- `id`, employee, leave type, start/end, partial-day data, restricted reason, status, reviewer, decision timestamps, timestamps.

**`leave_status_events`**
- `id`, leave request, old/new status, actor, reason, timestamp.

**`timesheet_periods`**
- `id`, employee, assignment/project reference, period start/end, status, submitted/approved timestamps, timestamps.

**`timesheet_entries`**
- `id`, period, work date, regular units/hours, overtime units/hours, work description, source attendance reference, timestamps.

**`timesheet_approvals`**
- `id`, period, reviewer, reviewer type, decision, reason, timestamp.

**`payroll_entities`**
- `id`, legal employer organization, name, jurisdiction, currency, active status, configuration version.

**`salary_structures`**
- `id`, employee or employee-group reference, payroll entity, effective dates, currency, status, approved by, version.

**`salary_components`**
- `id`, salary structure, component code, component type, calculation method, configured value, effective dates, tax/statutory treatment reference, version.

**`payroll_periods`**
- `id`, payroll entity, period start/end, pay date, currency, status, calculation version, preparer, reviewer, approver, locked timestamp.

**`payroll_runs`**
- `id`, payroll period, run type (`regular`, `adjustment`, `supplemental`, `reversal`), status, input snapshot reference, calculation version, totals, creator, timestamps.

**`payroll_run_items`**
- `id`, run, employee, salary structure version, gross, deductions, employer contributions, net, currency, exception state, protected breakdown reference.

**`payroll_approvals`**
- `id`, run, approver, decision, reason, timestamp.

**`payslips`**
- `id`, payroll run item, employee, private file reference, version, generated timestamp, access classification.

**`payroll_payments`**
- `id`, payroll run item/run, payment method reference, amount, currency, status, provider/external reference, paid timestamp, reconciliation reference.

**`hr_announcements`**
- `id`, title, body, audience configuration, publish/expiry, author, approver, status, timestamps.

**`hr_announcement_reads`**
- `id`, announcement, employee, read/acknowledged timestamp.

**`hr_tasks`**
- `id`, task type, title, description, owner, related employee, due date, status, priority, timestamps.

### 15.2 Data integrity

- Employee code unique within the relevant legal employer/entity.
- A user may link to an employee record according to approved account policy; avoid duplicate active links unless explicitly supported.
- Date ranges must be valid.
- Payroll item currency must match payroll entity/period.
- Payroll totals must reconcile to component breakdowns.
- Approved/locked payroll snapshots must be immutable.
- Attendance uniqueness should follow the configured shift/day model; do not blindly enforce one row per calendar date if multiple shifts are supported.
- Use decimal/numeric types for money.
- Store sensitive values encrypted or in a restricted vault/column strategy with separate permissions.
- Define deletion/retention rules and legal hold handling.

---

## 16. API design

Use `/api/v1`, shared validation schemas, server-side authorization, pagination, audit events and consistent error responses.

| Method | Endpoint | Purpose |
|---|---|---|
| GET/POST | `/api/v1/hr/employees` | List/create authorized employee records |
| GET/PATCH | `/api/v1/hr/employees/:id` | Read/update permitted employee fields |
| POST | `/api/v1/hr/employees/:id/onboarding` | Start onboarding |
| POST | `/api/v1/hr/employees/:id/activate` | Activate after checks |
| GET | `/api/v1/hr/employees/:id/history` | View authorized employment/org history |
| POST | `/api/v1/hr/employees/:id/org-assignments` | Create department/designation assignment |
| GET/POST | `/api/v1/attendance/records` | List/create permitted attendance records |
| POST | `/api/v1/attendance/records/:id/correction-requests` | Request correction |
| POST | `/api/v1/attendance/corrections/:id/approve` | Approve correction |
| GET | `/api/v1/attendance/reports/monthly` | Monthly attendance report |
| GET/POST | `/api/v1/hr/leave-requests` | List/create leave requests |
| POST | `/api/v1/hr/leave-requests/:id/approve` | Approve leave |
| POST | `/api/v1/hr/leave-requests/:id/reject` | Reject leave |
| POST | `/api/v1/hr/leave-requests/:id/cancel` | Request/carry out cancellation |
| GET/POST | `/api/v1/timesheets` | List/create timesheets |
| POST | `/api/v1/timesheets/:id/submit` | Submit timesheet |
| POST | `/api/v1/timesheets/:id/approve` | Approve timesheet |
| GET/POST | `/api/v1/payroll/periods` | List/create payroll periods |
| POST | `/api/v1/payroll/periods/:id/calculate` | Calculate draft payroll |
| GET | `/api/v1/payroll/runs/:id` | Read authorized payroll run |
| POST | `/api/v1/payroll/runs/:id/submit-review` | Submit for review |
| POST | `/api/v1/payroll/runs/:id/approve` | Approve payroll |
| POST | `/api/v1/payroll/runs/:id/lock` | Lock approved run |
| POST | `/api/v1/payroll/runs/:id/record-payment` | Record verified payment |
| GET | `/api/v1/payroll/payslips` | Employee’s authorized payslip list |
| GET | `/api/v1/payroll/payslips/:id/download` | Secure payslip download |
| GET/POST | `/api/v1/hr/announcements` | List/create announcements |
| GET/POST | `/api/v1/hr/tasks` | List/create HR tasks |

Do not expose payroll calculation endpoints to ordinary employees. Validate organization, legal employer, employee and period relationships server-side. Use idempotency for payment callbacks and payroll integration events. Document the final API in Document 21.

---

## 17. Notifications

Events:
- Employee invitation/onboarding task.
- Employee profile correction request.
- Attendance missing/exception/correction decision.
- Leave submitted/approved/rejected/cancelled.
- Timesheet submitted/returned/approved.
- Payroll period status for authorized payroll staff.
- Payslip available.
- Payment status changed.
- Policy acknowledgement required.
- Offboarding checklist assignment.

Channels: in-app and transactional email initially. WhatsApp only via approved Business API templates and valid consent. Never send bank details, full tax/identity numbers, salary breakdowns or sensitive HR notes in email/WhatsApp. Link to authenticated private pages. Apply recipient scoping and deduplication.

---

## 18. UI and page requirements

Use the YCS Royal Luxury design system (Document 02), responsive and accessible.

### 18.1 HR dashboard
- Active employees.
- Onboarding tasks due/blocked.
- Pending leave approvals.
- Attendance overview.
- Employee status changes awaiting review.
- Offboarding tasks.
- Department-wise headcount.

### 18.2 Employee directory and profile
- Search/filter by employee code, department, designation and status.
- Permission-scoped profile tabs: Overview, Employment, Organization, Attendance, Leave, Documents, Payroll (restricted), History.
- Do not return restricted fields in API responses just because the UI hides them.

### 18.3 Attendance workspace
- Daily register.
- Monthly calendar/list.
- Present/absent overview.
- Missing attendance and exceptions.
- Correction requests.
- Manual entry form with audit note.
- Export restricted by role.

### 18.4 Leave workspace
- Employee leave calendar.
- Request form.
- Balance summary with explanatory policy note.
- Manager approval queue.
- Leave history and audit timeline.

### 18.5 Payroll workspace
- Payroll period list and status.
- Input validation and exception queue.
- Draft calculation summary.
- Employee-level breakdown for authorized payroll roles.
- Variance review.
- Approval and lock actions.
- Payment reconciliation status.
- Payslip generation/download status.

### 18.6 Employee self-service
- Personal dashboard.
- Attendance and leave.
- Timesheet if applicable.
- Private payslips.
- HR documents.
- Announcements/tasks.
- Support contact.

Use clear empty/error/loading states, accessible labels, keyboard navigation, focus management, screen-reader announcements and reduced-motion support. Do not communicate approval or payroll status by color alone. Provide English/Bengali/Hindi labels and locale-aware dates/numbers.

---

## 19. Security, privacy and compliance

- Server-side RBAC and RLS defense in depth.
- No service-role keys in browser code.
- Strong isolation between legal employers/clients where applicable.
- Separate permissions for identity, bank, tax, health, payroll and disciplinary data.
- Private file storage and short-lived signed URLs.
- Encryption in transit and at rest; consider application-level encryption for high-risk fields.
- Audit access, exports, changes, approvals, payroll runs, payslip downloads and privileged overrides.
- Do not log passwords, OTPs, tokens, bank account numbers, full government IDs or private document contents.
- Restrict exports and record export purpose/actor.
- Define data retention, deletion, correction and legal hold procedures.
- Collect only necessary personal information and document purpose/access.
- Do not use employee health or protected-category data for performance scoring.
- No hidden biometric or continuous location tracking in MVP.
- Payroll, wage, leave, overtime, statutory contributions, tax withholding, employment classification and record-retention rules require qualified Indian legal/accounting/payroll review.
- Requirements may differ by state, establishment, employee category, contract and applicable law; do not hardcode a single rule for all.
- International payroll remains disabled until country-specific review.

This document is not legal, tax or payroll advice.

---

## 20. Analytics and reports

MVP:
- Employee headcount by department/status.
- New joiners and separations by period.
- Onboarding completion.
- Attendance summary and exceptions.
- Leave utilization/approval summary.
- Timesheet submission and approval.
- Payroll run status and reconciliation.
- Payroll cost summary for authorized users only.
- Pending HR tasks and overdue actions.

Define metric formulas and effective-date logic. Restrict salary and payroll reports to authorized roles. Avoid exposing individual salary data in general management dashboards.

---

## 21. Reliability and performance

- Paginate employee, attendance, leave and payroll lists.
- Index employee/entity/date/status/period references.
- Use background jobs for payslip generation and notifications.
- Use transactional processing for payroll run creation/locking.
- Make payment webhooks idempotent and verify signatures.
- Use immutable calculation snapshots and versioned salary configurations.
- Do not rerun or overwrite approved payroll silently.
- Record integration failures and retry safely.
- Monitor payroll calculation errors, payment reconciliation differences, failed payslip generation and attendance sync failures.
- Backup payroll and employee data with appropriate encryption, retention and restore tests.

---

## 22. Testing and acceptance criteria

### 22.1 Unit tests
- Employee status transitions and effective dates.
- Department/reporting assignment history.
- Attendance status validation and duplicate handling.
- Overnight shift/timezone logic.
- Attendance correction workflow.
- Leave eligibility/balance calculations against test policy configuration.
- Timesheet period and approval transitions.
- Salary component calculation using approved test fixtures.
- Currency precision and rounding.
- Payroll totals reconciliation.
- Payroll locking and adjustment rules.
- Payslip authorization.

### 22.2 Integration tests
- Convert an authorized selected candidate to an employee without duplicate profile.
- Restrict employee creation to HR permissions.
- Record manual attendance and correction approval.
- Submit/approve leave and update attendance through a controlled event.
- Submit and approve timesheet.
- Create payroll period with the correct legal employer.
- Reject payroll calculation when required inputs/configuration are missing.
- Calculate draft payroll from approved inputs only.
- Enforce preparation/review/approval separation where configured.
- Lock approved payroll and reject in-place edits.
- Record payment only after verified provider confirmation or authorized reconciliation.
- Allow employee to view only own payslip.
- Ensure manager cannot access restricted bank/tax/health data.
- Ensure Staffing sees only approved attendance/timesheet summaries.

### 22.3 Security tests
- Cross-organization employee access.
- Employee-to-employee IDOR.
- Manager access outside team scope.
- Payroll role escalation.
- Unauthorized payslip/document download.
- Sensitive field leakage through API/search/export/logs.
- RLS policy verification.
- Forged/replayed payment webhook.
- Payroll approval by unauthorized preparer.
- Audit record tampering.

### 22.4 End-to-end acceptance
1. HR receives an authorized recruitment handoff and creates an employee record.
2. Employee completes permitted onboarding tasks.
3. HR activates the employee after required checks.
4. Attendance Officer records daily present/absent status.
5. Employee requests an attendance correction; reviewer approves and history is preserved.
6. Employee submits leave; manager/HR reviews and attendance calendar updates.
7. Employee submits timesheet; authorized reviewer approves it.
8. Payroll Officer creates a draft payroll period using approved configuration and inputs.
9. System flags missing/abnormal data.
10. Authorized reviewer and approver complete the payroll workflow.
11. Approved payroll is locked and payslips are generated privately.
12. Payment is marked only after verified payment or reconciliation.
13. Employee can access only their own payslip and HR documents.
14. Staffing receives approved assignment/attendance summary without duplicate source records.

---

## 23. Implementation phases

### Phase 1 — Core MVP
- Employee directory and profile.
- HR onboarding and basic status history.
- Department/designation/manager references.
- Manual attendance and monthly report.
- Basic leave request/approval.
- Basic timesheet workflow or approved integration.
- Payroll profile and reviewed salary-component configuration.
- Payroll period, draft calculation, approval/lock and payment tracking only after validation.
- Private payslips.
- Employee self-service basics.
- HR announcements/tasks.
- RBAC, audit, notifications and basic reports.

### Phase 2 — Operational maturity
- Advanced attendance exceptions and shift integration.
- More detailed leave policy configuration.
- Payroll variance analytics.
- Approved payment-provider integration.
- Finance ledger/reconciliation integration.
- Advanced onboarding/offboarding.
- Department and workforce analytics.
- Employee document expiry reminders.

### Phase 3 — Advanced capabilities
- Multi-entity and multi-jurisdiction payroll architecture.
- Approved external payroll/HRMS integrations.
- Benefits administration.
- Advanced performance and learning workflows.
- PWA/mobile self-service.
- Country-specific payroll modules after legal and accounting review.

---

## 24. Definition of done

The module is ready for controlled beta when:
- Employee records have clear ownership and no duplicate master data.
- Employment/payroll responsibility is explicitly recorded.
- Attendance, leave and timesheet workflows are auditable.
- Approved attendance/timesheet data is the only source for relevant payroll inputs.
- Payroll calculations use reviewed, versioned configuration and pass reconciliation tests.
- Payroll approval and locking are enforced.
- Payslips and sensitive employee data are private and access-scoped.
- Critical RLS/IDOR and payment verification tests pass.
- Staffing/Finance integrations preserve source-of-truth boundaries.
- Legal/payroll professionals review the launch configuration.
- Backups, monitoring and incident procedures are ready.
- YCS owner approves release.

---

## 25. Instructions for Claude Code

### Claude Code execution prompt

> Implement Document 12 — HR, Attendance & Payroll — in the existing YCS repository.
>
> **Before coding:**
> 1. Inspect repository structure, dependencies, migrations, design system, auth/RBAC and existing domain services.
> 2. Read the YCS master blueprint and Documents 05–11, 16–22, 25 and 26.
> 3. Identify existing employee, candidate, organization, staffing assignment, attendance, timesheet, payroll, finance and legal-document records.
> 4. Resolve the ownership boundary between Staffing and HR/Attendance before creating migrations. Attendance/timesheet data must have one authoritative owner.
> 5. Reuse existing entities and avoid duplicate candidate, employee, organization, assignment, attendance, invoice or ledger records.
> 6. Report findings, conflicts and implementation plan before modifying files.
>
> **Architecture and controls:**
> - Follow existing Next.js App Router, React, TypeScript, Tailwind and Supabase conventions.
> - Keep HR, Attendance and Payroll as clearly separated domain services within the modular monolith.
> - HR owns employee master records; Attendance owns attendance/correction/timesheet records; Payroll owns salary structures, payroll runs and payslips; Finance owns accounting ledger.
> - Do not assume YCS is employer of record or payroll owner for every worker.
> - Use server-side authorization and RLS defense in depth.
> - Protect bank, tax, identity, health, salary and private document fields.
> - Use decimal-safe money arithmetic and immutable payroll calculation snapshots.
> - Do not hardcode statutory percentages, wage thresholds or tax rules. Use reviewed, versioned configuration and test fixtures.
> - Do not mark payroll paid without verified provider confirmation or authorized reconciliation.
> - No biometric/GPS tracking or automated employment decisions in MVP.
>
> **Implementation stages:**
> 1. Confirm domain boundaries and shared types.
> 2. Employee schema, onboarding and status history.
> 3. Attendance policies, manual attendance and correction workflow.
> 4. Leave request and approval workflow.
> 5. Timesheet submission and approval.
> 6. Salary configuration and payroll-period workflow.
> 7. Draft calculation, variance checks, approval and locking.
> 8. Private payslips and payment-status reconciliation.
> 9. Employee self-service, announcements and HR tasks.
> 10. Notifications, audit, reports and tests.
>
> **Testing:** add unit, integration and E2E tests. Test cross-organization IDOR, sensitive field leakage, employee payslip isolation, payroll approval separation, calculation precision, rounding, immutable locked runs, payment webhook verification, duplicate event handling and Staffing/Finance handoffs.
>
> **Delivery:** implement the approved MVP only. Run lint, typecheck, tests and production build; report exact results. Document migrations, configuration, setup, limitations and required professional payroll/legal review. Do not deploy, incur paid costs or modify production data without explicit approval.

---

## 26. Dependencies on other YCS documents

Coordinate with:
- Document 05 — Authentication, Registration & Verification
- Document 06 — Roles, Permissions & Account Management
- Document 07 — Candidate Portal & Profile
- Document 08 — Jobs, Applications & Recruitment
- Document 09 — Employer & Corporate Portals
- Document 11 — Staffing & Workforce Management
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

Resolve any conflict in the master blueprint before implementation. In particular, preserve a single source of truth for employee, attendance, timesheet, payroll and accounting records.

---

## 27. Legal, tax and payroll review note

This is a product and engineering specification, not legal, tax or payroll advice. Before production payroll is enabled, qualified Indian payroll/accounting and legal professionals must review the actual employer entities, worker classifications, applicable state and central requirements, wage rules, working hours, leave, overtime, statutory contributions, tax withholding, payslip format, record retention and payment processes. Requirements vary by facts and may change over time. Keep international payroll disabled until country-specific review and approval are complete.
