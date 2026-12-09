# 08 — Jobs, Applications & Recruitment
## Youthasia Consultancy Services (YCS)

**Document type:** Product and engineering specification  
**Status:** Implementation blueprint  
**Primary market:** West Bengal, India  
**Initial languages:** English, Bengali, Hindi  
**Initial currency:** INR  
**Architecture:** Next.js + React + TypeScript, Supabase PostgreSQL/Auth/Storage, modular monolith, API-first

---

## 1. Purpose and scope

This document defines the YCS job-management, job-publication, application-processing, and recruitment-workflow module. It covers the lifecycle from an employer's vacancy request or an authorized YCS recruitment requirement through job approval, publication, candidate applications, recruiter review, interviews, selection, offer, placement, and closure.

The module must serve three connected user groups:

1. **Candidates** — discover approved vacancies, save jobs, apply, and track their own applications.
2. **Employers** — submit authorized vacancy requirements, review permitted candidate information, and participate in recruitment decisions.
3. **YCS recruitment staff and administrators** — verify vacancy authorization, publish jobs, source candidates, manage applications, coordinate interviews, and maintain auditable recruitment records.

The module must integrate with Candidate Portal, Employer Portal, CRM, Staffing, HR, Notifications, Documents, Legal, Analytics, and Admin modules. Each domain must retain a clear source of truth.

### 1.1 MVP outcomes

Authorized users must be able to:

- Create, edit, preview, submit, approve, publish, pause, close, and archive job records according to permissions.
- Require verification and approval before public job publication.
- Support employer-submitted and YCS-created vacancies with recorded authorization.
- Publish job detail pages and structured job information.
- Allow eligible candidates to apply using a selected CV and required application information.
- Prevent duplicate applications according to configured rules.
- Manage applications through defined recruitment stages.
- Search, filter, shortlist, and assign candidates.
- Record recruiter notes and employer feedback with appropriate access restrictions.
- Schedule and manage interview rounds.
- Record offers, selection outcomes, joining status, and placement handoff.
- Notify candidates and authorized staff about relevant events.
- Maintain audit history and recruitment reports.

### 1.2 Explicit exclusions and safeguards

- No job may be published without approval and authorization evidence.
- No fabricated vacancy, employer, salary, location, or hiring status may be shown.
- No automated system or AI may make the final hiring decision.
- No opaque candidate ranking or discriminatory filtering.
- No guarantee of employment, salary, interview, or placement.
- No employer may access the entire candidate database by default.
- International recruitment must remain disabled until country-specific regulatory and operational readiness is approved.
- Legal, employment, wage, privacy, and recruitment policies require qualified professional review.

---

## 2. Recruitment operating model

YCS supports both candidate self-application and recruiter-led sourcing. These must converge into one consistent recruitment record model.

### 2.1 Vacancy sources

A job may originate from:

- An employer's approved vacancy request.
- A corporate client's staffing or recruitment requirement.
- An internal YCS recruitment requirement, where YCS has documented authority.
- An approved recruitment partner referral, where the partner is authorized for that vacancy.

Every vacancy must have a source, accountable owner, and authorization record. A recruiter must not create a public vacancy by presenting an unverified employer requirement as confirmed.

### 2.2 Recruitment workflow

Recommended end-to-end workflow:

1. Employer enquiry or internal requirement created.
2. Employer and organization verification checked.
3. Vacancy details submitted.
4. YCS reviews scope, terms, authorization, and job content.
5. Contract or service authorization confirmed where required.
6. Vacancy approved for publication or internal sourcing.
7. Job published or recruiter sourcing begins.
8. Candidate applications and sourced profiles collected.
9. Eligibility and role-related screening.
10. Candidate shortlist prepared.
11. Employer review, where contractually permitted.
12. Interview rounds scheduled and completed.
13. Feedback and decision recorded.
14. Offer or selection process coordinated.
15. Candidate acceptance and joining confirmation, where applicable.
16. Placement or staffing handoff.
17. Follow-up and closure.

A job can be internal-only and not publicly visible. Public publication is a separate approval decision from permission to source candidates.

### 2.3 Service models

The system should support service-model metadata such as:

- Permanent placement.
- Temporary staffing.
- Contract staffing.
- Executive search.
- IT and technical recruitment.
- General workforce recruitment.
- HR outsourcing / managed workforce.

The system must not assume YCS is the legal employer or employer of record in every staffing arrangement. Contract records must define the responsible employer, payroll party, supervision, statutory obligations, and client responsibilities. The recruitment module should reference those agreements rather than inventing legal relationships.

---

## 3. Job taxonomy and classification

Use controlled lists with Admin-managed extension capability.

### 3.1 Employment type

Initial values:

- Permanent.
- Temporary.
- Contract.
- Full-time.
- Part-time.
- Freelance.
- Internship.
- Seasonal.

A job may have a primary employment type and optional secondary classification. Do not create contradictory combinations; define validation rules.

### 3.2 Experience level

- Fresher.
- Entry-level.
- Junior.
- Mid-level.
- Senior.
- Manager.
- Director.
- Executive / C-suite.

Support numeric experience ranges where the employer provides them, such as minimum and maximum years. Numeric ranges must not replace a clear human-readable level.

### 3.3 Work mode

- On-site.
- Remote.
- Hybrid.
- Field-based.

Remote eligibility and geographic restrictions must be explicit. Do not label a job “remote” if regular on-site attendance is required.

### 3.4 Candidate classification

Where relevant, jobs may be classified as:

- Skilled.
- Semi-skilled.
- Unskilled / general workforce.
- Professional.
- Technical.
- Non-technical.
- Executive.

Use job-related requirements and avoid labels that demean or discriminate against candidates.

### 3.5 Industry and job category

- Use a shared industry taxonomy across CMS, Employer, CRM, Candidate, and Analytics modules.
- Allow authorized Admin users to create custom industry/category values.
- Store stable IDs, not only display labels.
- Preserve localized labels for English, Bengali, and Hindi.
- Avoid duplicate categories caused by spelling variants.

### 3.6 Salary and compensation

Support:
- Annual CTC.
- Monthly salary.
- Hourly rate.
- Daily wage.
- Project-based compensation.
- Negotiable / not disclosed.

Fields may include minimum, maximum, currency, pay period, and whether the value is gross, net, or CTC. For India MVP, currency defaults to INR.

Rules:
- Minimum must not exceed maximum.
- Salary visibility must be explicitly approved for public display.
- Do not infer a salary from another job.
- Clearly distinguish employer-provided compensation from candidate expectations.
- Do not describe a salary as guaranteed unless the authorized offer or contract supports that statement.
- Wage and overtime rules require qualified compliance review.

---

## 4. Job record specification

### 4.1 Core job fields

| Field | Required | Description |
|---|---|---|
| Job title | Yes | Clear role title |
| Employer / organization | Yes | Verified organization reference |
| Industry | Yes | Shared industry taxonomy |
| Job category | Recommended | Functional category |
| Job description | Yes | Accurate role overview |
| Responsibilities | Yes | Duties and deliverables |
| Required skills | Recommended | Job-related skills |
| Preferred skills | Optional | Clearly marked as preferred |
| Qualification | Conditional | Only where role-related |
| Experience level | Yes | Controlled value |
| Experience range | Optional | Min/max years |
| Employment type | Yes | Controlled value |
| Work mode | Yes | On-site/remote/hybrid/field |
| Location | Yes unless truly location-independent | City/state/country |
| Salary | Optional | Structured range and visibility |
| Vacancies | Yes | Positive integer |
| Application deadline | Yes | Time-zone aware |
| Benefits | Optional | Only confirmed benefits |
| Required documents | Conditional | Minimal and job-related |
| Application questions | Optional | Approved dynamic fields |
| Recruiter owner | Yes | Internal accountable user |
| Publication status | Yes | Controlled lifecycle state |
| Source / authorization | Yes | Traceable origin and permission |

### 4.2 Additional fields

- Public job reference / job code.
- Internal requisition number.
- Hiring department.
- Reporting line, if provided.
- Work schedule or shift.
- Travel requirement.
- Probation details, only when confirmed and approved.
- Contract duration, where applicable.
- Number of interview rounds, if known.
- Application method.
- Job contact / responsible YCS team.
- SEO title and description.
- Public slug.
- Created by / updated by.
- Approval timestamps and approvers.
- Publication and expiry timestamps.
- Closure reason.

### 4.3 Job description editor

Provide structured sections rather than a single unbounded text field:

1. About the role.
2. Key responsibilities.
3. Required qualifications.
4. Required skills.
5. Preferred skills.
6. Experience.
7. Location and work mode.
8. Employment type and duration.
9. Compensation and benefits.
10. Application instructions.
11. Equal-opportunity / accommodation information where approved.

Render sanitized content. Do not allow arbitrary scripts, unsafe HTML, or untrusted embeds.

### 4.4 Dynamic application questions

MVP may support a small set of approved question types:
- Short text.
- Long text.
- Single choice.
- Multiple choice.
- Yes/no.
- Date.
- Numeric value.

Controls:
- Admin-defined limits and allowed types.
- Required/optional flag.
- Clear candidate-facing explanation.
- No collection of unnecessary sensitive data.
- Store question schema version with each application.
- Do not silently change a submitted application's original question/answer context.

---

## 5. Job lifecycle and approval gates

### 5.1 Job statuses

Use the following explicit lifecycle:

| Status | Meaning | Publicly visible |
|---|---|---|
| `draft` | Being prepared | No |
| `pending_review` | Submitted for YCS review | No |
| `changes_requested` | Returned for correction | No |
| `approved` | Approved but not yet published | No |
| `published` | Publicly available and accepting applications | Yes |
| `paused` | Temporarily not accepting applications | No or clearly marked, per policy |
| `expired` | Deadline passed | No longer accepts applications |
| `closed` | Hiring process closed | No longer accepts applications |
| `rejected` | Not approved | No |
| `archived` | Retained for records, removed from active workflows | No |

Status transitions must be validated server-side. Do not allow a client to patch a status field directly without checking the actor's permission and transition rules.

### 5.2 Approval requirements

Before publication, verify:

- Employer identity and organization status.
- Employer's authority to request the vacancy.
- Relevant service agreement or documented authorization.
- Job description and compensation information are internally consistent.
- Location and employment type are clear.
- Required qualifications are job-related.
- No prohibited or discriminatory language.
- Application deadline and vacancy count are valid.
- Public contact details and employer branding are authorized.
- Required legal or compliance review is complete where relevant.

The approval record should include:
- Reviewer.
- Decision.
- Timestamp.
- Comments / requested changes.
- Approval-policy version.
- Evidence or linked authorization record.
- Publication permission scope.

### 5.3 Publication controls

- Only approved jobs can be published.
- Publication must record the publishing actor and timestamp.
- Editing material fields after approval may return the job to `pending_review`.
- Minor typo corrections may use a configurable low-risk path, with audit.
- Expired or closed jobs must stop accepting applications.
- Search engines must not continue receiving active-job structured data for expired vacancies.
- Reopening a closed job requires a new approval decision.

---

## 6. Public job portal

### 6.1 Job listing page

Provide:
- Search by title, keyword, employer, or skill.
- Filters for location, industry, category, employment type, work mode, experience, salary (if public), and date.
- Sort by relevance, newest, and deadline where appropriate.
- Pagination or cursor-based loading.
- Clear result count based on actual query results.
- Empty, loading, and error states.
- Mobile-friendly filter drawer.

Do not expose internal requisition IDs, recruiter notes, private employer contacts, or unpublished jobs.

### 6.2 Job cards

Recommended content:
- Job title.
- Verified employer display name or approved confidential-employer label.
- Location.
- Employment type.
- Work mode.
- Experience level.
- Salary range, only if approved for publication.
- Published date.
- Deadline / closing date.
- Save action.
- View details / Apply CTA.

Use consistent cards aligned with the YCS Royal Blue, Gold, and Ivory design system. Avoid fake urgency indicators or fabricated applicant counts.

### 6.3 Job detail page

Suggested section order:
1. Job title and employer.
2. Location, employment type, work mode, and experience.
3. Compensation, if disclosed.
4. Application deadline and vacancy status.
5. Role overview.
6. Responsibilities.
7. Required qualifications and skills.
8. Preferred qualifications.
9. Benefits, if confirmed.
10. Application requirements.
11. Employer / YCS information permitted for publication.
12. Apply action.
13. Related approved jobs.

### 6.4 Search engine requirements

- Stable, human-readable job slugs.
- Canonical URL.
- Unique title and description.
- Open Graph metadata.
- Structured `JobPosting` data only for genuine, current vacancies.
- Include accurate hiring organization, location, employment type, date posted, valid-through date, and salary only where supported.
- Remove or update active-job structured data when a job expires or closes.
- Do not promise search ranking or rich-result display.
- Prevent draft, private, and restricted jobs from being indexed.

---

## 7. Candidate application workflow

### 7.1 Eligibility to apply

Before accepting an application, verify:
- Candidate is authenticated and account is permitted to apply.
- Job is published and accepting applications.
- Deadline has not passed.
- Candidate is not already actively applied, unless a permitted reapplication policy exists.
- Required fields and documents are supplied.
- Candidate has reviewed relevant privacy and sharing information.
- Any job-specific eligibility question is handled lawfully and consistently.

Do not reject based solely on an unverified profile-completion percentage.

### 7.2 Application steps

Recommended candidate flow:

1. Candidate selects Apply.
2. Show job summary and application deadline.
3. Candidate selects a CV version or uploads a permitted CV.
4. Show required job-specific questions.
5. Candidate reviews contact details and permitted profile information.
6. Explain which information will be shared with YCS and the employer.
7. Candidate confirms submission.
8. Server validates and creates the application transactionally.
9. Candidate receives confirmation and application reference.
10. Application appears in the Candidate Portal.

Allow save-as-draft only if the application module supports it consistently. If draft applications are not supported, do not display a misleading save-draft action.

### 7.3 Duplicate application prevention

Define a unique business rule, typically one active application per candidate per job. Enforce it at the database/service layer, not only in the UI.

If reapplication is allowed:
- Define eligible prior statuses.
- Record the new application attempt or version.
- Preserve the old application history.
- Prevent concurrent duplicate submissions with a database constraint or transaction.

### 7.4 Application snapshot

At submission time, retain an auditable snapshot or immutable references for:
- Job version / key job terms.
- Selected CV version.
- Submitted answers.
- Candidate profile fields shared at submission.
- Consent / privacy notice version.
- Submission timestamp.
- Source channel.

Later profile edits must not silently rewrite historical application content.

### 7.5 Application confirmation

Display:
- Application reference.
- Job title and employer.
- Submission timestamp.
- Confirmation that the application was received.
- Next-step guidance without promising a response date unless YCS has an approved service standard.
- Link to application details.

---

## 8. Application lifecycle

### 8.1 Candidate-facing statuses

Use a controlled status model:

| Status | Candidate-facing meaning |
|---|---|
| `applied` | Application received |
| `under_review` | Application is being reviewed |
| `shortlisted` | Candidate has been shortlisted |
| `interview_scheduled` | Interview has been arranged |
| `selected` | Candidate has been selected, subject to stated next steps |
| `rejected` | Candidate will not proceed for this vacancy |
| `withdrawn` | Candidate or authorized process withdrew the application |

Internal sub-states may be more detailed, but must map consistently to candidate-facing states.

### 8.2 Internal application states

Optional internal stages:
- `new`
- `screening`
- `screening_passed`
- `screening_failed`
- `recruiter_shortlist`
- `sent_to_employer`
- `employer_review`
- `interview_round_1`
- `interview_round_2`
- `final_review`
- `offer_in_preparation`
- `offer_sent`
- `offer_accepted`
- `offer_declined`
- `joining_pending`
- `joined`
- `placement_confirmed`
- `closed`

Do not expose every internal state to candidates. Maintain an explicit mapping and a safe public message for each candidate-visible transition.

### 8.3 Status transition controls

- Only authorized recruiters or designated approvers can change internal status.
- Candidate may request withdrawal through the permitted workflow.
- Candidate cannot self-mark as shortlisted, selected, or joined.
- Employer actions must be scoped to their organization and authorized vacancy.
- Important transitions require a reason or structured outcome.
- Record actor, timestamp, previous state, new state, and relevant reason.
- Prevent invalid backward or skipped transitions unless an authorized correction path is used.
- Corrections must be auditable rather than silently overwriting history.

### 8.4 Rejection and feedback

- Use respectful, neutral candidate-facing messages.
- Do not reveal confidential employer feedback or internal notes.
- Store the minimum reason category needed for reporting.
- Avoid recording discriminatory, speculative, or irrelevant comments.
- Define retention and access rules for rejection records.
- Provide a support route for process-related questions without promising reconsideration.

---

## 9. Recruiter workspace

### 9.1 Recruitment dashboard

Display actual operational data:
- Vacancies assigned to the recruiter.
- Jobs pending review or action.
- New applications.
- Applications awaiting screening.
- Shortlists awaiting employer feedback.
- Interviews scheduled.
- Offers awaiting action.
- Placements requiring follow-up.

All counts must be permission-scoped and derived from actual records.

### 9.2 Job management

Recruiters with the appropriate permission can:
- Create internal job drafts.
- Edit assigned job drafts.
- Submit jobs for approval.
- View approval feedback.
- Track publication state.
- Pause or close jobs where authorized.
- View job performance metrics.

Recruiters cannot approve their own jobs unless a specifically authorized separation-of-duties policy permits it. The default should require another authorized reviewer.

### 9.3 Candidate/application pipeline

Provide:
- List and board views.
- Search by job, candidate reference, skill, stage, and date.
- Filters and saved views, if implemented.
- Candidate profile preview according to access rights.
- Shortlist / move stage.
- Assign recruiter or reviewer.
- Add private notes.
- Record screening outcome.
- Request employer review.
- Schedule interview.
- Record offer and placement outcome.

Bulk actions must show a confirmation summary and be permission-checked per record. Avoid destructive bulk updates.

### 9.4 Recruiter notes

Separate:
- Private YCS internal notes.
- Employer-visible feedback.
- Candidate-visible messages.

Every note must have:
- Author.
- Timestamp.
- Visibility scope.
- Related application.
- Optional structured category.

Never show private internal notes in candidate or employer APIs. Test this boundary explicitly.

---

## 10. Candidate sourcing and talent pool

The platform supports candidate self-application and recruiter-led sourcing.

### 10.1 Sourcing requirements

- Search only candidate profiles available under the candidate's visibility and consent settings.
- Respect access purpose and recruiter assignment.
- Record the source of each candidate-job association.
- Provide a way to record candidate interest and contact permission.
- Do not scrape external sites or import profiles without a lawful basis and approved workflow.
- Do not bypass a candidate's visibility or consent settings through an export.

### 10.2 Talent pool

MVP may include a basic internal talent pool:
- Candidate reference.
- Skills and experience summaries.
- Candidate visibility/consent state.
- Assigned recruiter.
- Last contact date.
- Relevant job associations.
- Follow-up reminder.

Advanced segmentation, automated campaigns, and AI matching are later enhancements. Any future matching must be explainable, job-related, monitored for bias, and subject to human review.

---

## 11. Candidate matching and screening

### 11.1 Search and filters

MVP matching should prioritize transparent filters:
- Skills.
- Experience range.
- Education / qualification where job-related.
- Location and work mode.
- Employment type.
- Availability.
- Candidate-stated preferences.
- Candidate visibility and consent.

Show why a candidate appears in a filtered result. Do not imply a match score is an objective measure of candidate quality.

### 11.2 Optional match assistance

A future assistive system may:
- Highlight overlap between job requirements and candidate-provided skills.
- Identify missing information for recruiter review.
- Suggest potentially relevant candidates for human consideration.

It must not:
- Make final hiring decisions.
- Automatically reject candidates.
- Infer protected or sensitive traits.
- Rank candidates using opaque or unvalidated criteria.
- Treat gaps in a profile as proof of lack of ability.
- Train on candidate documents without a valid, disclosed basis.

### 11.3 Structured screening

Create job-specific screening criteria with:
- Criterion name.
- Job-related description.
- Required / preferred designation.
- Reviewer rating or pass/needs-review outcome.
- Evidence / notes.
- Reviewer and timestamp.

Criteria must be defined consistently and reviewed for relevance and fairness. Do not use protected characteristics or unrelated personal traits.

---

## 12. Interview management

Interview scheduling is shared with the Interview module but must be linked to a job application.

### 12.1 Interview fields

- Application ID.
- Job ID.
- Interview round.
- Interview type: phone, video, or in-person.
- Scheduled start/end time with time zone.
- Location or approved meeting link.
- Interviewer(s).
- Candidate instructions.
- Status: proposed, scheduled, rescheduled, completed, cancelled, no-show.
- Reminder settings.
- Feedback and scorecard references.
- Created/updated actor and timestamps.

### 12.2 Scheduling workflow

1. Recruiter proposes a time.
2. Candidate and interviewer availability is checked where integration exists.
3. Authorized user confirms the schedule.
4. Candidate receives a notification.
5. Candidate may confirm, request a change, or contact support.
6. Rescheduling/cancellation is recorded.
7. Interview completion and feedback are entered by authorized users.

Do not display a meeting link to unauthorized users. Avoid creating calendar events until the scheduling operation is confirmed.

### 12.3 Interview feedback

Use structured, job-related feedback:
- Relevant skill/competency.
- Evidence-based observation.
- Rating scale with written definitions.
- Overall recommendation.
- Follow-up action.

Keep interviewer feedback internal unless an approved sharing policy says otherwise. Avoid comments about sensitive personal characteristics.

### 12.4 External meeting integrations

Possible future integrations:
- Google Meet.
- Zoom.
- Microsoft Teams.
- Calendar providers.

Use official APIs, user authorization, and provider terms. If an integration is not configured, support manual interview details without pretending an external meeting was created.

---

## 13. Offer, selection, and placement handoff

### 13.1 Selection and offer

The module may record:
- Selected status.
- Offer preparation status.
- Offer sent date.
- Offer response.
- Accepted / declined outcome.
- Expected joining date.
- Relevant authorized document references.

An offer must be created or uploaded only by authorized personnel. Do not represent a verbal indication as a formal written offer.

### 13.2 Placement handoff

When the recruitment process reaches a confirmed placement:
- Create or link a placement record in the relevant Staffing / HR domain.
- Preserve job, candidate, employer, recruiter, and contract references.
- Record joining confirmation and agreed start date.
- Trigger onboarding only when the responsible business workflow is ready.
- Keep placement status separate from candidate application status.

### 13.3 Closure

A job may close because:
- Vacancy filled.
- Employer cancelled.
- Deadline passed.
- Requirement withdrawn.
- Service agreement ended.
- Admin decision.

Record a closure reason and actor. Candidate-facing messaging should be accurate and respectful.

---

## 14. Employer participation and access

Employer users may be allowed to:
- Submit vacancy requests.
- Review their own authorized vacancies.
- View candidate profiles explicitly shared for their vacancy.
- Provide interview availability and feedback.
- Record a permitted selection recommendation.
- View agreed recruitment progress.

Employer users must not:
- Publish directly without YCS approval.
- Browse all candidate profiles.
- View private YCS recruiter notes.
- View other employers' vacancies or candidates.
- Download documents outside the approved recruitment purpose.
- Change YCS verification, approval, or internal audit states.

Employer-facing access must be organization-scoped and vacancy-scoped. A candidate's information may be shared only under the documented privacy notice, consent or other applicable lawful basis, and YCS policy.

---

## 15. Notifications and communication events

Integrate with the Notifications module.

### 15.1 Event catalogue

Candidate events:
- Application submitted.
- Application status changed.
- Additional information requested.
- Interview proposed / confirmed / changed / cancelled.
- Offer status changed.
- Job closed or materially changed, where relevant.

Employer events:
- Vacancy request received.
- Vacancy changes requested.
- Job approved / published / paused / closed.
- Candidate shortlist submitted.
- Interview feedback requested.
- Candidate selection outcome recorded.

Internal events:
- New vacancy pending review.
- Job approval overdue.
- New application.
- Candidate assigned.
- Interview action required.
- Offer awaiting approval.
- Placement follow-up due.

### 15.2 Delivery controls

- In-app and transactional email first.
- SMS and WhatsApp only through configured providers and applicable consent.
- Use approved message templates.
- Respect opt-outs for optional messages.
- Do not send confidential notes or sensitive documents in message bodies.
- Use secure authenticated links to the portal.
- Log delivery outcome without storing unnecessary sensitive content.

---

## 16. Suggested data model

Use UUID primary keys, UTC timestamps, foreign keys, indexes, migrations, and deliberate delete behavior.

### 16.1 Core tables

**`jobs`**
- `id`
- `public_job_code` (unique)
- `slug` (unique where applicable)
- `employer_id`
- `industry_id`
- `category_id`
- `title`
- `description`
- `responsibilities`
- `requirements`
- `preferred_skills`
- `employment_type`
- `experience_level`
- `experience_min_years`
- `experience_max_years`
- `work_mode`
- `location_city`
- `location_state`
- `location_country_code`
- `salary_min`
- `salary_max`
- `salary_period`
- `salary_currency`
- `salary_visibility`
- `vacancy_count`
- `application_deadline`
- `published_at`
- `closed_at`
- `status`
- `source_type`
- `recruiter_owner_id`
- `created_by`
- `updated_by`
- timestamps

**`job_authorizations`**
- `id`
- `job_id`
- `employer_id` or internal source reference
- `authorization_type`
- `agreement_id` (nullable)
- `evidence_document_id` (nullable)
- `authorized_by`
- `authorized_at`
- `scope`
- `status`
- timestamps

**`job_approvals`**
- `id`
- `job_id`
- `reviewer_id`
- `decision`
- `comments`
- `policy_version`
- `created_at`

**`job_status_history`**
- `id`
- `job_id`
- `previous_status`
- `new_status`
- `reason`
- `actor_id`
- `created_at`

**`job_application_questions`**
- `id`
- `job_id`
- `question_key`
- `question_text`
- `question_type`
- `options`
- `is_required`
- `schema_version`
- `sort_order`
- timestamps

**`applications`**
- `id`
- `application_reference` (unique)
- `job_id`
- `candidate_id`
- `status`
- `internal_stage`
- `source_type`
- `assigned_recruiter_id`
- `submitted_at`
- `withdrawn_at`
- `closed_at`
- `created_at`
- `updated_at`

**`application_snapshots`**
- `id`
- `application_id`
- `job_snapshot`
- `candidate_shared_snapshot`
- `resume_id` or immutable resume reference
- `question_schema_version`
- `submitted_answers`
- `consent_reference`
- `created_at`

**`application_status_history`**
- `id`
- `application_id`
- `previous_status`
- `new_status`
- `reason_code`
- `candidate_message`
- `actor_id`
- `created_at`

**`application_notes`**
- `id`
- `application_id`
- `author_id`
- `visibility_scope`
- `category`
- `note`
- timestamps

**`application_assignments`**
- `id`
- `application_id`
- `user_id`
- `assignment_role`
- `assigned_by`
- `assigned_at`
- `ended_at`

**`interviews`**
- `id`
- `application_id`
- `round_number`
- `interview_type`
- `scheduled_start`
- `scheduled_end`
- `timezone`
- `location_or_meeting_reference`
- `status`
- `instructions`
- `created_by`
- timestamps

**`interview_participants`**
- `id`
- `interview_id`
- `user_id` or external participant reference
- `participant_role`
- `response_status`

**`interview_feedback`**
- `id`
- `interview_id`
- `reviewer_id`
- `criteria`
- `overall_recommendation`
- `private_notes`
- `submitted_at`

**`job_saved`** is owned by Candidate Portal as defined in document 07. Do not create a duplicate saved-job table here.

**`offers`**
- `id`
- `application_id`
- `status`
- `offer_document_id`
- `issued_at`
- `response_at`
- `expected_joining_date`
- `created_by`
- timestamps

**`placements`**
- Prefer a reference to the Staffing domain's placement record.
- Do not duplicate employee or payroll records in the recruitment schema.

### 16.2 Relationships

- One employer can have many jobs.
- One job can have many authorizations, approvals, status-history records, and application questions.
- One candidate can have many applications.
- One job can have many applications.
- One application can have many status-history records, notes, assignments, interviews, and offers over time.
- A confirmed placement links to Staffing/HR through a stable reference.
- All private records must have explicit ownership and authorization rules.

### 16.3 Constraints and indexes

At minimum:
- Unique public job code.
- Unique job slug where public.
- Index jobs by status, publication date, deadline, location, employer, and category.
- Index applications by job, candidate, status, recruiter, and submission date.
- Enforce duplicate-application business rules at database/service level.
- Validate positive vacancy count.
- Validate salary minimum/maximum.
- Validate experience minimum/maximum.
- Validate interview start precedes end.
- Use transactions for application submission and status transitions.
- Do not cascade-delete applications when a job is archived.

---

## 17. Authorization and Row Level Security

### 17.1 Candidate

A candidate may:
- Read published jobs.
- Save and unsave jobs they can view.
- Create an application for themselves if eligible.
- Read their own application and candidate-visible status history.
- Request withdrawal under the configured policy.
- View only interview and offer information shared with them.
- Never edit internal recruitment stages or recruiter notes.

### 17.2 Employer

An employer may:
- Read and manage its own vacancy requests.
- Read jobs associated with its organization within permitted states.
- Read candidate information explicitly shared for an authorized vacancy.
- Submit permitted feedback and scheduling responses.
- Never read another employer's records or YCS-only notes.

### 17.3 Recruiter

A recruiter may:
- Read assigned jobs and applications.
- Manage stages and notes within assigned scope.
- Access candidate information only where visibility, purpose, and authorization permit.
- Schedule interviews and request employer feedback.
- Not approve their own job by default.

### 17.4 Admin / Super Admin

- Admin can perform configured approval, moderation, assignment, and operational actions.
- Super Admin can manage high-level configuration and exceptional controls.
- Sensitive actions require audit records and, where configured, a second approval.
- No role should receive unrestricted access merely because a UI route is hidden from others.

### 17.5 RLS and server checks

- Enable RLS on all relevant tables.
- Apply organization and assignment scoping.
- Derive candidate identity from the authenticated session.
- Keep service-role credentials server-only.
- Test storage and database authorization separately.
- Test anonymous, candidate, employer, recruiter, Admin, and Super Admin access.
- Treat RLS as one layer; perform server-side authorization for every sensitive action.

---

## 18. API outline

Use `/api/v1` and the project's shared validation/error conventions.

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/jobs` | List published jobs |
| `GET` | `/jobs/:slug` | Public job detail |
| `POST` | `/employer/job-requests` | Submit vacancy request |
| `GET` | `/employer/job-requests` | List own organization requests |
| `PATCH` | `/employer/job-requests/:id` | Update permitted request fields |
| `POST` | `/recruitment/jobs` | Create authorized internal draft |
| `PATCH` | `/recruitment/jobs/:id` | Update permitted job fields |
| `POST` | `/recruitment/jobs/:id/submit-review` | Submit for approval |
| `POST` | `/admin/jobs/:id/approve` | Approve job |
| `POST` | `/admin/jobs/:id/request-changes` | Request changes |
| `POST` | `/admin/jobs/:id/reject` | Reject job |
| `POST` | `/recruitment/jobs/:id/publish` | Publish approved job |
| `POST` | `/recruitment/jobs/:id/pause` | Pause job |
| `POST` | `/recruitment/jobs/:id/close` | Close job |
| `POST` | `/jobs/:id/applications` | Submit candidate application |
| `GET` | `/candidate/applications` | Candidate's own applications |
| `GET` | `/candidate/applications/:id` | Candidate-visible application detail |
| `POST` | `/candidate/applications/:id/withdraw` | Request withdrawal |
| `GET` | `/recruitment/jobs/:id/applications` | Recruiter application list |
| `PATCH` | `/recruitment/applications/:id/stage` | Authorized stage transition |
| `POST` | `/recruitment/applications/:id/notes` | Add scoped note |
| `POST` | `/recruitment/applications/:id/assign` | Assign recruiter |
| `POST` | `/recruitment/applications/:id/interviews` | Schedule interview |
| `PATCH` | `/recruitment/interviews/:id` | Update interview |
| `POST` | `/recruitment/interviews/:id/feedback` | Submit interview feedback |
| `POST` | `/recruitment/applications/:id/offers` | Create authorized offer record |

### 18.1 API rules

- Validate actor, role, organization, assignment, and state transition.
- Use transactions for application submission and important transitions.
- Use idempotency keys for application submission and other duplicate-sensitive operations.
- Apply pagination, sorting allowlists, and query limits.
- Rate-limit public search and application submission.
- Return stable error codes and request IDs.
- Never return internal notes, private storage keys, or unauthorized candidate fields.
- Document routes in OpenAPI.

---

## 19. Frontend structure

Suggested feature-oriented structure:

```text
src/
  app/
    (public)/
      jobs/
        page.tsx
        [slug]/page.tsx
    (candidate)/
      candidate/
        jobs/
        applications/
    (employer)/
      employer/
        job-requests/
    (staff)/
      recruitment/
        jobs/
        pipeline/
        applications/
        interviews/
  features/
    jobs/
      components/
      schemas/
      services/
      hooks/
      types/
    applications/
      components/
      schemas/
      services/
      hooks/
      types/
    recruitment/
      components/
      services/
      permissions/
  lib/
    auth/
    db/
    validation/
    audit/
    notifications/
```

Use existing project structure and avoid duplicating shared Candidate, Employer, and Admin components.

### 19.1 Key components

- `JobSearchBar`
- `JobFilters`
- `JobCard`
- `JobDetailHeader`
- `JobDescriptionSections`
- `ApplyToJobButton`
- `ApplicationForm`
- `ApplicationConfirmation`
- `ApplicationTimeline`
- `JobStatusBadge`
- `JobEditor`
- `JobApprovalPanel`
- `RecruitmentPipeline`
- `ApplicationTable`
- `CandidateSummaryPanel`
- `RecruiterAssignmentControl`
- `InterviewScheduler`
- `InterviewFeedbackForm`
- `OfferStatusPanel`

All components must use server-authorized data and established design-system primitives.

---

## 20. Audit, privacy, and data governance

Record:
- Job creation and material edits.
- Authorization submission and approval.
- Publication, pause, reopening, closure, and rejection.
- Application submission and withdrawal.
- Application status transitions.
- Candidate profile/document access for recruitment purposes.
- Employer access to shared candidate data.
- Recruiter assignment changes.
- Interview schedule changes and feedback submission.
- Offer and placement state changes.
- Bulk operations and exports.

Audit records should include actor, action, target, timestamp, request/correlation ID, and safe metadata. Do not log full CV contents, passwords, OTPs, tokens, or unnecessary sensitive information.

Retention periods must be defined by YCS policy and qualified legal review. Archiving a job must not automatically erase required application or contractual records.

---

## 21. Analytics and reporting

### 21.1 Job performance

- Job views.
- Search impressions, where measured.
- Save count.
- Application count.
- Application conversion rate.
- Time since publication.
- Deadline and closure status.

### 21.2 Recruitment pipeline

- Applications by stage.
- Screening turnaround.
- Shortlist volume.
- Interview scheduled/completed.
- Offer accepted/declined.
- Joining and placement outcomes.
- Recruiter workload.
- Vacancy aging.

### 21.3 Reporting rules

- Use real records only.
- Define each metric and denominator.
- Respect role and organization scope.
- Avoid exposing candidate personal data in aggregate reports.
- Do not present correlation as causation.
- Do not compare recruiters using unadjusted metrics without context.
- Export functions require permission and audit.

---

## 22. Performance and reliability

- Paginate job listings and recruiter application tables.
- Index high-volume filter and join columns.
- Avoid loading full CVs or document content into list views.
- Use lazy loading for non-critical content.
- Cache public published-job data carefully and invalidate on material status changes.
- Do not cache private candidate/application data in shared public caches.
- Use database transactions for critical writes.
- Use background jobs for email, reminders, indexing, and non-blocking tasks where infrastructure supports them.
- Provide retry-safe notification delivery.
- Monitor slow queries and failed state transitions.

---

## 23. Testing strategy

### 23.1 Unit tests

- Job field validation.
- Job status transition rules.
- Approval requirement checks.
- Salary and experience range validation.
- Application eligibility.
- Duplicate application prevention.
- Application snapshot generation.
- Candidate-facing status mapping.
- Recruiter assignment authorization.
- Interview time validation.
- Public job visibility rules.

### 23.2 Integration tests

- Employer cannot publish a job without YCS approval.
- Unverified or unauthorized employer cannot submit a publishable vacancy.
- Recruiter cannot approve own job under default policy.
- Only published jobs appear in public listing.
- Expired and closed jobs reject new applications.
- Candidate cannot apply twice where duplicate policy forbids it.
- Candidate cannot read another candidate's application.
- Employer cannot access unauthorized candidate records.
- Recruiter cannot read unassigned records outside permission scope.
- Private recruiter notes never appear in candidate/employer responses.
- Application snapshot remains stable after profile edits.
- Interview notifications are emitted only after confirmed scheduling.
- Application stage changes create history and audit records.

### 23.3 End-to-end tests

1. Employer submits a vacancy request.
2. YCS reviewer requests changes.
3. Employer updates the request.
4. Authorized reviewer approves the job.
5. Authorized staff publishes it.
6. Candidate finds the published job using search and filters.
7. Candidate saves and unsaves the job.
8. Candidate applies with a selected CV and answers.
9. Candidate sees the application confirmation and history.
10. Recruiter screens and shortlists the application.
11. Authorized employer reviews shared candidate details.
12. Recruiter schedules an interview.
13. Candidate receives and views the interview details.
14. Interview feedback is recorded with correct visibility.
15. Authorized user records selection/offer outcome.
16. Placement is handed off to the Staffing domain.
17. Job is closed and removed from active job search.
18. Cross-role authorization tests pass.

### 23.4 Acceptance criteria

MVP acceptance requires:
- Job creation, review, approval, publication, pause, expiry, and closure work.
- Public job pages show only approved, published jobs.
- Job details are accurate, responsive, and accessible.
- Candidate application submission is transactional and duplicate-safe.
- Historical application content is preserved.
- Candidate-facing statuses map correctly to internal stages.
- Recruiter pipeline supports assignment, screening, notes, and shortlist.
- Employer access is limited to authorized organization/vacancy scope.
- Interview scheduling and feedback work with correct privacy boundaries.
- Offer/placement handoff uses references to the appropriate domain.
- All critical transitions are auditable.
- RLS and server authorization tests pass.
- No fabricated jobs, salaries, employers, applicant counts, or outcomes appear.
- Core candidate, employer, recruiter, and Admin workflows pass UAT.

---

## 24. Implementation sequence

**Phase 1 — Job foundation**
- Taxonomy and shared enums.
- Job schema and migrations.
- Job draft editor.
- Job authorization records.
- Job status history.
- Server-side transition service.

**Phase 2 — Approval and publication**
- Approval queue.
- Reviewer actions.
- Publication controls.
- Public job listing and detail pages.
- SEO metadata and structured data.
- Expiry/closure handling.

**Phase 3 — Candidate applications**
- Application schema and duplicate protection.
- Application form and selected CV integration.
- Application snapshots.
- Candidate confirmation and history.
- Candidate withdrawal workflow.

**Phase 4 — Recruiter pipeline**
- Recruiter dashboard.
- Application list/board.
- Assignment, screening, shortlist.
- Scoped notes and employer review.
- Audit and notification events.

**Phase 5 — Interviews and outcomes**
- Interview scheduling.
- Candidate notifications.
- Feedback and scorecards.
- Offer records.
- Staffing placement handoff.

**Phase 6 — Analytics and hardening**
- Job and pipeline metrics.
- RLS and authorization test suite.
- Performance testing.
- Accessibility and multilingual QA.
- Security review and UAT.

Do not move to public launch while approval controls, private candidate-data access, or application integrity remain incomplete.

---

## 25. Environment and integration dependencies

Potential server-side configuration names (adapt to the actual project):

```env
APP_BASE_URL=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
RESEND_API_KEY=
PRIVATE_CANDIDATE_BUCKET=
JOB_APPLICATION_UPLOAD_MAX_SIZE_BYTES=5242880
```

Potential later integrations:
- Calendar provider.
- Google Meet / Zoom / Teams.
- Approved email/SMS/WhatsApp provider.
- Search indexing service.
- Document scanning provider.

Do not create or expose real credentials in source code. Keep service-role and provider secrets server-only. Use separate development, staging, and production configuration. Verify current provider capabilities, pricing, terms, and regional availability before activation.

---

## 26. Claude Code implementation prompt

> Implement the YCS Jobs, Applications & Recruitment module according to `08-jobs-applications-and-recruitment.md` and the project's master blueprint.
>
> First inspect the repository, framework version, route groups, authentication, database schema, migrations, RLS policies, Candidate Portal, Employer Portal, Notifications, Staffing, and shared UI components. Do not duplicate existing entities or replace working architecture.
>
> Before coding, report:
> 1. Relevant existing modules and conventions.
> 2. Existing job/application/interview tables and their current source of truth.
> 3. Missing dependencies and schema conflicts.
> 4. Proposed migrations, APIs, UI routes, and test plan.
>
> Implement in controlled increments:
> 1. Job taxonomy, job records, authorization records, approvals, status history.
> 2. Server-side job lifecycle and approval rules.
> 3. Public approved-job listing and detail pages.
> 4. Candidate application submission, duplicate protection, and immutable submission snapshot.
> 5. Recruiter application pipeline, assignments, scoped notes, and status transitions.
> 6. Interview scheduling, feedback, offer tracking, and Staffing handoff.
>
> Mandatory requirements:
> - Use TypeScript and established project conventions.
> - Require recorded authorization and YCS approval before publication.
> - Keep public job visibility limited to approved, published, non-expired jobs.
> - Validate all status transitions on the server.
> - Keep applications as the single source of truth; do not duplicate them in Candidate Portal.
> - Enforce candidate, employer, recruiter, Admin, and Super Admin access boundaries.
> - Prevent duplicate applications at the database/service layer.
> - Preserve application snapshots and status history.
> - Keep recruiter notes and confidential feedback private.
> - Do not expose candidate CVs or documents without purpose-based authorization.
> - Do not implement automated hiring decisions or opaque candidate rankings.
> - Use accurate job data only; do not seed production with fabricated employers or vacancies.
> - Integrate notifications through the existing module; do not fake provider delivery.
> - Add audit events for approvals, publication, application transitions, interviews, offers, and exports.
> - Support English, Bengali, and Hindi using the existing i18n architecture.
> - Keep international recruitment disabled unless separately approved.
>
> Add unit, integration, RLS, and end-to-end tests for the acceptance criteria. Run lint, type-check, tests, and production build. Fix issues introduced by this implementation.
>
> Do not silently enable paid providers or integrations. If a required dependency is not configured, create a safe disabled state and document the setup requirement.
>
> At completion, report changed files, migrations, policies, API routes, test commands and actual results, unresolved issues, and manual setup steps. Do not claim that a test or integration passed unless it was executed and verified.

---

## 27. Definition of done

The module is complete when YCS can manage an authorized vacancy from draft to closure, candidates can apply and track their own applications, recruiters can process applications through a controlled pipeline, employers can participate only within their authorized scope, and interview/offer/placement handoffs preserve accurate records.

A polished job board without approval gates, application integrity, privacy enforcement, role-scoped access, and auditable recruitment transitions is **not** an acceptable implementation.
