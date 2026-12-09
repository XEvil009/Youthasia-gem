# 23 — Analytics, Search & Reporting
## Youthasia Consultancy Services (YCS)

**Document type:** Product, data, analytics, search, and reporting specification  
**Target:** Claude Code and YCS product/engineering team  
**Architecture baseline:** Next.js + TypeScript, Supabase PostgreSQL, modular monolith, API-first  
**Initial market:** West Bengal, India; progressive expansion across India

---

## 1. Purpose and scope

This document defines the analytics, search, dashboard, and reporting capabilities for the YCS public website and internal business platform.

The platform must help authorized users understand business performance and operate recruitment, staffing, HR, payroll, training, partner, support, and finance workflows. It must also provide useful search across approved records without exposing information outside a user's permission scope.

### Primary objectives

1. Provide role-specific dashboards with accurate, timely operational indicators.
2. Measure public website and recruitment funnel performance with privacy-conscious analytics.
3. Enable authorized staff to search and filter business records efficiently.
4. Generate reliable operational, financial, workforce, and management reports.
5. Support export with strict authorization, data minimization, and audit.
6. Establish consistent metric definitions so different dashboards do not calculate the same KPI differently.
7. Keep analytics separate from authoritative transactional records.

### Scope

MVP:
- Role-specific dashboards.
- Core recruitment, job, application, staffing, employee, training, partner, support, and finance metrics.
- Basic global search over authorized records.
- Domain-specific search and filters.
- Date range and common status filters.
- Basic charts, tables, and CSV export where permitted.
- Report generation with access controls.
- Audit of sensitive exports.

Future:
- Advanced saved reports and custom dashboards.
- Scheduled reports.
- Advanced cohort/funnel analysis.
- Forecasting and anomaly detection.
- Data warehouse/BI integration.
- Natural-language analytics with strict authorization and validation.

Out of scope for MVP:
- Unrestricted SQL/report builder for ordinary users.
- Cross-customer benchmarking using identifiable data.
- AI-generated business decisions.
- Predictive hiring or candidate ranking as an automated final decision.

---

## 2. Analytics principles

### 2.1 Accuracy and traceability

- Every KPI must have a written definition.
- Each metric must identify its source tables, filters, time basis, and refresh method.
- Show the reporting period and last-updated timestamp.
- Distinguish zero from missing, unavailable, and not applicable.
- Never fabricate metrics, testimonials, placement counts, client counts, or success rates.
- Reconcile financial reports against authoritative ledger/payment records.

### 2.2 Permission-aware analytics

- A dashboard must not reveal data the user cannot access in the underlying module.
- Apply authorization before aggregation, not only after returning results.
- Organization-scoped users see only permitted organization data.
- Recruiters see assigned or otherwise authorized recruitment data.
- Employees see only their own permitted records.
- Payroll and finance metrics require dedicated permissions.
- Exports must use the same access scope as on-screen reports.

### 2.3 Privacy by design

- Do not send CV contents, phone numbers, email addresses, identity numbers, payroll details, or document contents to general website analytics.
- Avoid collecting unnecessary device or location details.
- Use consent controls for non-essential tracking where required.
- Aggregate or pseudonymize data for trend reporting when individual identity is not needed.
- Restrict small-group reporting where it could expose an individual's sensitive information.
- Define retention for raw events and aggregated reporting data.

### 2.4 Performance

- Use server-side pagination and bounded result sizes.
- Avoid expensive aggregation on every page request.
- Use indexes and pre-aggregated snapshots where justified.
- Keep analytics workloads from degrading core recruitment and payroll workflows.
- Add caching only when authorization and freshness requirements are preserved.

---

## 3. User roles and dashboard experiences

Dashboards are configurable by permission and role, not by hard-coded assumptions alone.

### 3.1 Super Admin / Business Owner

Show:
- Total active candidates and candidate registrations over time.
- Active, pending, published, paused, and closed jobs.
- Application volume and stage distribution.
- Recruitment pipeline and placement outcomes.
- Active employer/client organizations.
- Staffing workforce deployed and active assignments.
- Training enrolments and completion.
- Partner referrals and approved commissions.
- Revenue, outstanding invoices, collections, and refunds, subject to finance permission.
- Support ticket volume and unresolved priority tickets.
- Operational alerts and recent approvals.
- Data freshness and system health indicators from approved monitoring integrations.

Sensitive financial or personal detail must remain hidden unless the user has the relevant permission.

### 3.2 Recruitment Manager / Recruiter

Show:
- Assigned vacancies and recruitment requests.
- Applications by stage.
- Candidates awaiting review.
- Shortlists awaiting employer response.
- Interviews scheduled and overdue feedback.
- Offer and placement pipeline.
- Upcoming deadlines.
- Recruiter workload and activity.
- Candidate source/channel summary where captured.

Do not expose another recruiter's restricted notes or unassigned records.

### 3.3 Employer / Corporate user

Show only the employer organization's permitted data:
- Active job postings and approval status.
- Applications received for authorized vacancies.
- Shortlisted candidates.
- Interviews and feedback tasks.
- Recruitment request progress.
- Service/contract status where permitted.
- Invoice and payment summary where permitted.
- Support tickets and recent communications.

Employer dashboards must not expose other employers' data or internal YCS recruiter notes.

### 3.4 Candidate

Show:
- Profile completion guidance.
- Active applications and current statuses.
- Upcoming interviews.
- Messages and notifications.
- Saved jobs.
- Training enrolments and results where enabled.
- Profile visibility and consent settings.
- Recent account/security activity where supported.

Do not display private recruiter scoring, internal notes, or other candidates' data.

### 3.5 HR / Workforce Manager

Show:
- Active employees and deployments.
- Attendance summary.
- Pending attendance corrections.
- Leave requests and approvals.
- Upcoming assignment end dates.
- Timesheet status.
- Onboarding and exit workflow status.
- Payroll period status only if authorized.

### 3.6 Payroll / Finance user

Show only permitted finance/payroll indicators:
- Payroll periods: draft, review, approved, locked, paid.
- Payroll exceptions awaiting review.
- Invoice totals and aging.
- Collections and outstanding balances.
- Refunds awaiting approval.
- Reconciliation exceptions.
- Expense and ledger summaries.

Detailed compensation and bank/payment data require separate permissions.

### 3.7 Training Manager

Show:
- Active programs and cohorts.
- Enrolment counts.
- Session schedule.
- Attendance and assessment completion.
- Results awaiting publication.
- Training fee/payment status where permitted.

### 3.8 Partner Manager

Show:
- Partner applications awaiting review.
- Active approved partners.
- Referrals by status.
- Conversion outcomes.
- Commission accrued/approved/settled, with finance separation where necessary.

### 3.9 Support Agent

Show:
- Assigned open tickets.
- Priority and SLA target if an approved SLA exists.
- Unassigned queue where permitted.
- First response and resolution metrics.
- Ticket category trends.

Do not expose private tickets outside assigned/team scope.

---

## 4. KPI catalogue and definitions

Metric definitions must be maintained in code or a documented metric registry. Definitions below are the initial canonical baseline; confirm exact business rules with YCS before production.

### 4.1 Website and acquisition

| KPI | Definition | Notes |
|---|---|---|
| Website sessions | Analytics-defined sessions in the selected period | Depends on consent and analytics configuration |
| Unique visitors | Distinct privacy-safe visitor identifiers | Not equivalent to people |
| Enquiry submissions | Valid submitted enquiry records | Exclude spam and test records |
| Candidate registrations | Candidate accounts created in period | Distinguish verified accounts |
| Employer enquiries | Valid employer/corporate enquiries | Exclude duplicate/test submissions |
| Registration conversion | Completed registrations divided by eligible registration starts | Define tracking denominator first |
| Job detail views | Views of published job detail pages | Exclude internal/admin traffic where feasible |

### 4.2 Recruitment

| KPI | Definition |
|---|---|
| Active jobs | Jobs with Published status and within publication validity |
| Pending job approvals | Jobs awaiting an authorized approval decision |
| Applications received | Non-test applications submitted in selected period |
| Applications by stage | Current application count grouped by canonical status |
| Shortlist rate | Applications entering shortlisted stage divided by eligible applications in cohort |
| Interview rate | Applications with at least one scheduled interview divided by eligible applications |
| Offer rate | Applications receiving an offer divided by eligible applications |
| Placement count | Placement records reaching the approved completed/started state |
| Time to shortlist | Median time from application submission to first shortlist transition |
| Time to fill | Median time from vacancy approval/open date to defined filled date |
| Job fill rate | Filled approved vacancies divided by total approved vacancies in the cohort |

Important:
- Define whether an application can re-enter a stage.
- Use status history for transition metrics.
- Decide whether withdrawn, rejected, duplicate, or invalid applications are excluded from each denominator.
- Use cohort-based calculations when comparing conversion rates.

### 4.3 Staffing and workforce

| KPI | Definition |
|---|---|
| Active deployments | Assignments in active state on the selected date |
| Deployed headcount | Distinct employees with active deployment on the selected date |
| Attendance rate | Present eligible attendance units divided by scheduled eligible attendance units |
| Absence count | Approved/recorded absent units in period |
| Timesheet submission rate | Submitted eligible timesheets divided by expected timesheets |
| Assignment completion | Assignments completed in selected period |
| Upcoming assignment endings | Active assignments ending within selected horizon |

Attendance calculations must define treatment of holidays, approved leave, weekly off, partial days, and missing punches. Do not silently treat missing records as absence.

### 4.4 HR and payroll

| KPI | Definition |
|---|---|
| Active employees | Employees with active employment status on selected date |
| New joiners | Employees whose effective start date falls in period |
| Exits | Employees whose effective end date falls in period |
| Leave pending | Leave requests awaiting decision |
| Payroll periods pending | Periods not yet finalized |
| Payroll gross total | Sum of approved gross payroll items for period |
| Payroll net total | Sum of approved net payroll items for period |
| Payroll exceptions | Items flagged for review |

Payroll metrics must be hidden without explicit payroll permission. Aggregated totals may still be sensitive in small teams.

### 4.5 Training

- Active programs and cohorts.
- Enrolments by program/cohort.
- Attendance rate using eligible scheduled sessions.
- Assessment completion rate.
- Pass/completion rate using the approved assessment rule.
- Fee collection and outstanding amounts where finance permission exists.

### 4.6 Partner

- Approved active partners.
- Referrals submitted.
- Referrals accepted/qualified/converted.
- Conversion rate using a documented cohort denominator.
- Commission accrued, approved, paid, and reversed.

### 4.7 Support

- Open tickets by priority and status.
- Unassigned tickets.
- First response time.
- Resolution time.
- Reopened ticket count.
- Customer satisfaction only when collected through a defined feedback workflow.

Do not publish or promise SLA performance until an SLA has been approved and measured.

### 4.8 Finance

- Invoice value issued.
- Amount collected.
- Outstanding balance.
- Overdue balance by aging bucket.
- Refund value and count.
- Expenses by approved category.
- Revenue recognized according to the accounting policy approved by YCS.
- Ledger balance and reconciliation differences.

Do not equate invoice issuance, payment collection, and accounting revenue recognition. The finance/accounting policy determines the correct treatment.

---

## 5. Date, timezone, and currency rules

### Date and time
- Store timestamps in UTC where practical.
- Store date-only business values as database `date`.
- Render timestamps in the user's configured timezone.
- Initial default business timezone: `Asia/Kolkata`.
- Keep the timezone used for scheduled interviews, shifts, and training sessions.
- Date filters must state whether boundaries are inclusive and use a consistent half-open interval where possible: `start <= timestamp < end`.
- Avoid browser-local date arithmetic for authoritative report boundaries.

### Currency
- Initial reporting currency: INR.
- Store currency code with every monetary record.
- Do not sum different currencies without a documented conversion rule.
- If multi-currency is introduced, retain original amount, original currency, conversion rate, rate timestamp/source, and reporting amount.
- Use decimal-safe database and application arithmetic.

### Reporting period presets
- Today.
- Yesterday.
- Last 7 days.
- Last 30 days.
- This month.
- Previous month.
- This quarter.
- Previous quarter.
- Custom range.

The selected date basis (created date, effective date, paid date, interview date, etc.) must be visible for relevant reports.

---

## 6. Search architecture

### 6.1 Search domains

MVP global search may include only records authorized for the current user:
- Candidates.
- Jobs.
- Applications.
- Employers/organizations.
- Employees (restricted).
- Partners.
- Training programs.
- Support tickets (restricted).
- Invoices (finance permission).
- CMS pages/blog posts (Admin/editor permission).

Each domain must have a dedicated search service and authorization policy. Do not implement a single unrestricted query across all tables.

### 6.2 Search result behavior

Each result should include:
- Record type.
- Safe display title.
- Short permitted summary.
- Relevant status badge/text.
- Context such as job title, organization, or date where authorized.
- Destination route.
- Highlighted matching text only after safe escaping.

Never return private notes, full CV content, identity documents, salary details, or hidden fields in generic global search results.

### 6.3 Search input handling

- Trim and normalize input.
- Enforce minimum/maximum length.
- Escape wildcard characters where required.
- Debounce client requests.
- Rate-limit search endpoints.
- Paginate results.
- Allowlist sort and filter fields.
- Avoid leaking whether a restricted record exists.
- Use generic not-found responses where existence disclosure is a risk.

### 6.4 Search methods

MVP:
- PostgreSQL indexes and full-text search for approved text fields.
- `ILIKE` only for small, bounded lookup cases with appropriate indexes and safe query construction.
- Exact lookup for IDs, reference numbers, and verified contact fields only with permission.

Future:
- PostgreSQL trigram indexes for typo-tolerant search.
- Dedicated search service only when measured scale/quality requires it.
- Multilingual stemming/tokenization based on supported language needs.
- Semantic search only with privacy, access-control, and evaluation review.

### 6.5 Multilingual search

Initial UI languages:
- English.
- Bengali.
- Hindi.

Requirements:
- Search must support Unicode correctly.
- Normalize text consistently.
- Preserve original user-entered names and titles.
- Do not assume transliteration is equivalent to translation.
- Consider common transliteration aliases as a later feature.
- Ensure search result highlighting does not corrupt Bengali or Devanagari grapheme clusters.
- Human-review language-specific tokenization before production.

---

## 7. Search filters by domain

### Candidates
- Name or candidate reference.
- Skills and experience.
- Preferred location.
- Work mode.
- Employment type.
- Education/qualification where appropriate.
- Availability.
- Profile visibility and consent eligibility.
- Recruiter assignment and talent-pool membership.

Restrict sensitive fields and prevent discriminatory filtering. Any legally or ethically sensitive criterion requires professional review and a documented business necessity.

### Jobs
- Keyword.
- Industry/category.
- Location.
- Work mode.
- Employment type.
- Experience band.
- Publication status.
- Date posted/deadline.
- Salary range only when salary data is approved for display.

### Applications
- Job.
- Candidate reference.
- Current status.
- Recruiter/owner.
- Submitted date.
- Interview/offer state.
- Employer organization, if permitted.

### Employers
- Organization name/reference.
- Verification status.
- Industry.
- Location.
- Account owner.
- Active/inactive status.

### Employees
- Employee ID/name.
- Department/designation.
- Branch/site.
- Employment status.
- Assignment status.

Only HR-authorized users may access employee search. Search results must not expose payroll or sensitive HR details.

### Invoices and payments
- Invoice/reference number.
- Customer.
- Issue/due/paid date.
- Status.
- Currency.
- Amount range, subject to finance permission.

### Support tickets
- Ticket number.
- Category.
- Priority.
- Status.
- Assigned agent.
- Created/updated date.

Search must respect ticket visibility and internal-note permissions.

---

## 8. Reporting catalogue

### 8.1 MVP operational reports

1. Candidate registration and verification report.
2. Candidate profile completion report.
3. Job publication and approval report.
4. Applications by job and status.
5. Recruitment pipeline and stage history.
6. Interview schedule and feedback pending report.
7. Offer and placement report.
8. Employer enquiry and organization verification report.
9. Staffing assignment/deployment report.
10. Attendance and timesheet summary.
11. Employee joiner and exit report.
12. Leave request status report.
13. Payroll period status and approved totals (restricted).
14. Training enrolment, attendance, and completion report.
15. Partner referral and commission status report.
16. Support ticket queue and resolution report.
17. Invoice, payment, refund, and outstanding report (restricted).
18. CMS content publication report.
19. Admin approvals and audit activity report (restricted).

### 8.2 Report specification

Every report must define:
- Report ID and title.
- Business purpose.
- Authorized roles/permissions.
- Source tables or views.
- Metric and field definitions.
- Date basis and timezone.
- Filters and defaults.
- Grouping and sorting.
- Pagination behavior.
- Export format and row limit.
- Data freshness.
- PII classification.
- Audit requirement.
- Owner and review date.

### 8.3 Report UI

Common UI elements:
- Page title and short purpose.
- Date range selector.
- Permission-aware filters.
- Summary KPI row.
- Chart or trend visualization where useful.
- Detailed table.
- Last updated timestamp.
- Clear empty/error/loading states.
- Export action only when authorized.

Do not overload a report page with unrelated charts. Prioritize the business question and allow drill-down only when the user has access to the underlying records.

---

## 9. Dashboard and chart design

Use charts to communicate a defined question, not as decoration.

Recommended chart types:
- Line: trend over time.
- Bar: compare categories or teams.
- Stacked bar: stage distribution over time where denominators are clear.
- Funnel: recruitment or enquiry conversion with explicit cohort rules.
- Donut: limited status composition; avoid too many slices.
- Table: exact records and operational follow-up.
- KPI cards: a small number of high-value summary indicators.

### Chart requirements
- Accessible text alternative or accompanying data table.
- Clear title, units, date period, and legend.
- No misleading truncated axes.
- Consistent colors for statuses across modules.
- Do not use color as the only signal.
- Support keyboard and screen-reader access.
- Provide loading, empty, and error states.
- Avoid animation that obscures data or causes accessibility issues.

### Brand presentation
Use the YCS Royal Blue `#101D3A`, Royal Gold `#D4AF37`, and Heritage Ivory `#F5F0E6` design system. Maintain contrast and readability. Chart colors must remain semantically consistent and accessible.

---

## 10. Data architecture and metric layer

### 10.1 Source of truth

Transactional tables remain authoritative:
- Applications and application status history for recruitment.
- Approved job/vacancy records for job counts.
- Placement records for placement outcomes.
- Attendance/timesheet records for workforce reporting.
- Approved payroll records for payroll metrics.
- Invoices, payments, refunds, and ledger entries for finance.
- Ticket records and event history for support.

Do not treat analytics events as the source of truth for financial or legal business state.

### 10.2 Metric registry

Create a central metric definition layer. Each metric should specify:
- Stable key, e.g. `recruitment.applications_received`.
- Display label and localized labels.
- Description.
- Query/service function.
- Required permission.
- Date basis.
- Unit/currency.
- Aggregation behavior.
- Refresh strategy.
- Data-quality caveats.

Do not duplicate KPI SQL independently across several dashboards.

### 10.3 Reporting views and snapshots

Start with:
- Secure server-side query services.
- Carefully designed SQL views for reusable logic.
- Materialized views or snapshot tables only when measured query cost justifies them.

Potential snapshot tables:
- `analytics_daily_business_metrics`
- `analytics_daily_recruitment_metrics`
- `analytics_daily_workforce_metrics`
- `analytics_daily_finance_metrics`

These are conceptual names; inspect the actual database naming convention before creating them.

Snapshot requirements:
- Record metric date and timezone.
- Record generation timestamp and job version.
- Define whether late-arriving changes trigger recalculation.
- Prevent duplicate snapshots.
- Make backfill and reconciliation possible.
- Apply data scope and privacy controls.

### 10.4 Event instrumentation

Use a controlled event taxonomy for product analytics. Example events:
- `public_job_viewed`
- `candidate_registration_started`
- `candidate_registration_completed`
- `candidate_application_submitted`
- `employer_enquiry_submitted`
- `job_posting_requested`
- `interview_scheduled`
- `training_enrollment_completed`

Events must not contain unnecessary PII. Use internal identifiers only where justified and protected. Separate public website analytics from internal audit events.

---

## 11. Suggested data model additions

Coordinate these with the canonical database blueprint. Do not create duplicates if equivalent tables already exist.

### `analytics_events`
- `id`
- `event_name`
- `occurred_at`
- `actor_user_id` nullable
- `anonymous_id` nullable and privacy-reviewed
- `session_ref` nullable
- `source`
- `locale`
- `properties` JSONB with allowlisted non-sensitive keys
- `consent_state` or consent reference where relevant
- `created_at`

### `analytics_daily_snapshots`
- `id`
- `metric_key`
- `metric_date`
- `timezone`
- `scope_type`
- `scope_id` nullable
- `dimension_key` nullable
- `dimension_value` nullable
- `metric_value_numeric`
- `metric_value_text` nullable
- `currency_code` nullable
- `generated_at`
- `definition_version`

### `saved_reports` (future or controlled MVP)
- `id`
- `owner_user_id`
- `organization_id` nullable
- `report_key`
- `name`
- `filters` JSONB validated against report schema
- `visibility`
- `created_at`
- `updated_at`

### `report_exports`
- `id`
- `requested_by`
- `report_key`
- `scope_reference`
- `filters_summary`
- `format`
- `status`
- `row_count` nullable
- `storage_object_key` nullable
- `expires_at`
- `created_at`
- `completed_at` nullable

### `search_history` (optional)
- `id`
- `user_id`
- `search_domain`
- `query_hash` or minimized query representation
- `created_at`

Avoid storing raw search queries if they may contain sensitive candidate or employee details. Search history must be optional and retention-limited.

---

## 12. API design

Use the established `/api/v1` API conventions and OpenAPI contract. Suggested endpoints:

### Dashboard
- `GET /api/v1/dashboard/summary`
- `GET /api/v1/dashboard/recruitment`
- `GET /api/v1/dashboard/workforce`
- `GET /api/v1/dashboard/training`
- `GET /api/v1/dashboard/finance`
- `GET /api/v1/dashboard/support`

The server derives the user's scope from the authenticated session. Do not trust a client-supplied role or unrestricted organization ID.

### Search
- `GET /api/v1/search?q=...&domains=...`
- `GET /api/v1/search/candidates`
- `GET /api/v1/search/jobs`
- `GET /api/v1/search/applications`
- `GET /api/v1/search/employers`

Sensitive domain endpoints require domain-specific permission. Use cursor or page-based pagination consistently.

### Reports
- `GET /api/v1/reports`
- `GET /api/v1/reports/{reportKey}`
- `POST /api/v1/reports/{reportKey}/exports`
- `GET /api/v1/report-exports/{exportId}`
- `GET /api/v1/report-exports/{exportId}/download`

Download endpoint must re-check requester authorization and export expiry. Do not expose permanent storage URLs.

### API response conventions

```json
{
  "data": {
    "items": [],
    "summary": {}
  },
  "meta": {
    "period": {
      "start": "2026-01-01",
      "endExclusive": "2026-02-01",
      "timezone": "Asia/Kolkata",
      "dateBasis": "created_at"
    },
    "generatedAt": "2026-02-01T04:30:00Z",
    "nextCursor": null
  }
}
```

Use the project's standard error envelope and request ID. Do not expose SQL or internal query details.

---

## 13. Export security and data governance

### 13.1 Supported formats

MVP:
- CSV for tabular data.
- PDF only for selected formatted reports where generation is justified.

Future:
- XLSX and scheduled report delivery.
- BI connectors through controlled service accounts.

### 13.2 Export controls

- Require explicit export permission.
- Reapply row-level and field-level access controls.
- Enforce row limits and date-range limits.
- Warn before large or sensitive exports.
- Record requester, report, filters, scope, format, timestamp, row count, and result.
- Use private storage and short expiry.
- Re-authorize download.
- Delete expired export files through a controlled cleanup process.
- Apply stronger approval for bulk candidate, employee, payroll, or finance exports.

### 13.3 CSV safety

Prevent spreadsheet formula injection:
- Treat user-controlled values beginning with formula-triggering characters as untrusted.
- Escape or neutralize values according to the chosen CSV library and target spreadsheet behavior.
- Quote fields correctly.
- Test values beginning with `=`, `+`, `-`, and `@`.
- Do not assume CSV quoting alone prevents formula execution.

### 13.4 Email delivery

Do not attach sensitive exports to ordinary email by default. Send a notification linking to an authenticated, expiring download workflow where appropriate. Verify recipient and permission before enabling scheduled delivery.

---

## 14. Search and analytics privacy controls

- Enforce the same authorization as the source module.
- Avoid search snippets containing private fields.
- Do not index private documents or CV text in a global index without a separately approved access-control design.
- Exclude secrets, identity numbers, bank details, and payment credentials.
- Avoid analytics tracking on sensitive form fields.
- Do not use third-party analytics on authenticated sensitive pages unless reviewed and configured appropriately.
- Honor applicable consent and opt-out choices.
- Define raw event retention and aggregate retention separately.
- Restrict analytics event access to authorized technical/analytics roles.
- Ensure exports and dashboard drill-down do not bypass privacy rules.

---

## 15. AI-assisted analytics — future only

AI may later help explain trends or summarize reports, but it must not become an unrestricted data access path.

Requirements:
- The user must already have permission to access the underlying data.
- The query planner must map natural-language questions to approved metrics and dimensions.
- No arbitrary model-generated SQL execution.
- Validate every metric and filter against a schema/allowlist.
- Apply row-level and field-level permissions before aggregation.
- Do not send sensitive personal data to external AI providers without explicit approval, legal/privacy review, and appropriate provider terms.
- Show metric definitions, period, and data freshness with generated explanations.
- Clearly label estimates and uncertainty.
- Never use AI analytics to make final hiring, firing, payroll, credit, or other consequential decisions.
- Provide a deterministic non-AI report path.

---

## 16. Accessibility and responsive behavior

- Dashboards must work on mobile, tablet, and desktop.
- Use responsive cards and horizontally scrollable tables only where appropriate.
- Provide accessible labels and keyboard navigation.
- Charts need text summaries or data tables.
- Filters must have visible labels and understandable defaults.
- Preserve filter state when navigating within a report where practical.
- Support English, Bengali, and Hindi labels.
- Avoid relying only on icons, color, or hover states.
- Ensure number/date formatting is locale-aware without changing underlying values.

---

## 17. Testing and data quality

### Functional tests
- Each role sees the correct dashboard modules.
- Unauthorized roles cannot call restricted report endpoints.
- Search respects organization and record ownership.
- Filters and date boundaries return expected results.
- Pagination does not duplicate or omit records.
- Exports match on-screen scope and totals.
- Expired export links are denied.
- CSV formula-injection cases are neutralized.

### Metric tests
- KPI definitions match approved fixtures.
- Status transitions are counted correctly.
- Reopened/re-entered stages follow documented rules.
- Excluded test, spam, duplicate, and withdrawn records follow each metric definition.
- Financial totals reconcile to authoritative records.
- Timezone boundaries are correct around midnight and month changes.
- Late-arriving or corrected records trigger snapshot recalculation where configured.

### Security tests
- Candidate cannot search another candidate's private record.
- Employer cannot search another employer's records.
- Recruiter cannot access unauthorized candidate records.
- Employee cannot see another employee's payroll information.
- Support agent cannot access restricted tickets.
- Non-finance users cannot retrieve finance reports.
- Changing query parameters cannot broaden scope.
- Export download rechecks permission and expiry.

### Performance tests
- Search endpoints have bounded response size.
- Common filters use indexes.
- Dashboard endpoints meet agreed latency targets under expected load.
- Expensive reports run asynchronously when needed.
- Analytics does not block transactional workflows.

Do not invent performance SLAs. Set targets after expected traffic, infrastructure, and measurement baselines are known.

---

## 18. Implementation phases

### Phase 0 — Metric and permission inventory
- Inspect existing database and modules.
- Agree canonical KPI definitions with business owners.
- Map each dashboard/report to required permissions.
- Identify sensitive fields and data classifications.
- Confirm date basis and timezone behavior.

### Phase 1 — MVP dashboards
- Build shared dashboard layout and KPI cards.
- Implement role-aware summary services.
- Add recruitment, candidate, employer, workforce, and support summaries.
- Add finance/payroll summaries only after permission and metric review.
- Include empty, loading, error, and freshness states.

### Phase 2 — Search
- Implement domain-specific search services.
- Add permission-aware filters and pagination.
- Add PostgreSQL indexes/full-text search as justified.
- Add multilingual UI labels and Unicode-safe behavior.
- Add cross-role negative authorization tests.

### Phase 3 — Reports and exports
- Implement report registry and report metadata.
- Add core operational reports.
- Add authorized CSV exports.
- Add export audit and expiry cleanup.
- Reconcile financial reports.

### Phase 4 — Optimization and advanced analytics
- Add materialized views/snapshots only after profiling.
- Add scheduled reports and saved views.
- Add BI integration or advanced search only when justified.
- Evaluate AI-assisted analytics through a separate security/privacy review.

---

## 19. Claude Code execution prompt

> Implement the YCS Analytics, Search & Reporting module using this document and the canonical YCS project blueprints.
>
> **Begin with a read-only repository and data-model audit.** Inspect the existing schema, role/permission model, API conventions, dashboard components, analytics dependencies, and current report/search functionality. Do not create duplicate tables, alter production data, or apply migrations during the audit.
>
> Produce:
> 1. Existing dashboard and report inventory.
> 2. Existing search implementation and index inventory.
> 3. Canonical source-of-truth mapping for each proposed KPI.
> 4. Role/permission matrix for dashboard, search, drill-down, and export.
> 5. Data privacy and PII exposure assessment.
> 6. Query performance risks and required indexes.
> 7. Proposed incremental implementation plan.
>
> Wait for explicit approval before modifying code or applying migrations.
>
> Implement the MVP in small phases:
> - Central metric registry and shared date/time utilities.
> - Server-side role-aware dashboard services.
> - Domain-specific permission-aware search.
> - Core operational reports.
> - Secure CSV export with audit, expiry, and formula-injection protection.
>
> Derive user and organization scope from the authenticated server context. Never trust a client-supplied role, permission, or organization scope. Do not expose private candidate, employee, payroll, finance, or support fields in global search.
>
> Keep transactional tables as the source of truth. Use SQL views or snapshots only where appropriate and document refresh/recalculation rules. Use indexes based on query plans, not speculative indexing.
>
> Add unit, integration, RLS/authorization-negative, metric reconciliation, timezone-boundary, pagination, and export tests. Verify that financial reports reconcile with approved finance records.
>
> Do not fabricate business metrics, claim unimplemented analytics features, or introduce AI-generated SQL. Do not send personal or sensitive data to external analytics/AI providers without explicit approval and privacy review.
>
> At completion, report changed files, APIs, metric definitions, permissions, migrations, tests actually executed, known limitations, and production blockers.

---

## 20. Launch acceptance checklist

- [ ] Dashboard widgets are permission-aware.
- [ ] KPI definitions are documented and approved.
- [ ] Every metric identifies its source of truth and date basis.
- [ ] Timezone and date-range boundaries are tested.
- [ ] Candidate/employer/employee/partner data isolation is verified.
- [ ] Search results contain only permitted fields.
- [ ] Search endpoints are validated, rate-limited, and paginated.
- [ ] Core operational reports reconcile with source records.
- [ ] Finance reports reconcile with approved ledger/payment records.
- [ ] Payroll reports are restricted to authorized roles.
- [ ] CSV exports are audited, bounded, and formula-injection-safe.
- [ ] Export downloads are private, expiring, and re-authorized.
- [ ] Sensitive values are excluded from general analytics events.
- [ ] Consent and retention behavior is reviewed.
- [ ] Empty, loading, error, and stale-data states are clear.
- [ ] Mobile and accessibility checks pass.
- [ ] Query performance has been measured under representative load.
- [ ] No fabricated statistics or unverified public claims are present.
- [ ] Owner approval is recorded before production release.

**End of Document 23 — Analytics, Search & Reporting**

This specification defines intended capabilities. A feature is considered delivered only when implementation, permissions, tests, and operational behavior have been verified.
