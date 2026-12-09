# 10 — Interview & Candidate Matching

**Project:** Youthasia Consultancy Services (YCS)  
**Document:** Interview workflow, structured evaluation, candidate matching and recruiter search  
**Status:** Implementation blueprint  
**Initial market:** West Bengal, India; progressive expansion across India  
**Initial languages:** English, Bengali and Hindi

## 1. Purpose and scope

This document specifies the YCS Interview & Candidate Matching module for the modular-monolith, API-first business platform. It coordinates interviews, records structured feedback, helps authorized recruiters discover and shortlist candidates, and hands selected applicants to the existing placement/staffing workflows.

### MVP outcomes
- Create interviews only from valid existing job applications.
- Configure multiple interview rounds and interview types.
- Schedule interviews with date, time, IANA timezone, participants and location/meeting details.
- Invite candidates; confirm, decline, request rescheduling and cancel.
- Support manual meeting links and locations without external integrations.
- Record structured interviewer feedback and scorecards.
- Search candidates using job-relevant filters.
- Generate explainable, rules-based candidate/job recommendations.
- Maintain saved-search-ready and vacancy-scoped shortlist workflows.
- Compare candidates using relevant, authorized information.
- Enforce consent-aware, vacancy-scoped employer sharing.
- Hand off decisions to Jobs & Applications and Placement/Staffing without duplicating source records.

### Not in MVP
No automated hiring/rejection, opaque AI ranking, facial/voice/emotion inference, AI-only decisions, video-conferencing platform, automatic background checks, or unrestricted candidate marketplace. Recording/transcription and external AI processing require separate approval, consent and privacy/security review.

## 2. Domain boundaries and source of truth

| Domain | Owns | Does not own |
|---|---|---|
| Candidate | Identity, profile, skills, education, experience, documents, preferences and privacy | Interview schedule or application status |
| Jobs & Applications | Vacancies, employer authorization, applications and application lifecycle | Interview feedback details |
| Interview | Interview events, rounds, participants, schedules, attendance and feedback | Candidate/job master data |
| Matching | Search, match explanations, saved searches and recommendation snapshots | Master candidate/job data or hiring decisions |
| Placement/Staffing | Confirmed placement, deployment and workforce handoff | Original application/interview records |

Every interview references an existing `application_id`. The application is authoritative for `job_id` and `candidate_id`; validate any denormalized references server-side. Matching produces recommendations only. It must never directly change application status, reject an applicant, create a placement or send an offer.

## 3. Roles and authorization

| Role | Capabilities |
|---|---|
| Candidate | View own interview details; confirm, decline or request a change where enabled |
| Assigned YCS Recruiter | Schedule interviews for assigned applications; search authorized candidate pool; shortlist and record internal feedback |
| Recruitment Manager | Assign recruiters, review shortlists, oversee interviews and resolve conflicts |
| Authorized Employer User | View candidates explicitly shared for its verified organization’s vacancy; participate in assigned interviews and submit employer feedback |
| Interviewer | View assigned interview details and submit feedback for assigned round |
| Admin | Operational management within granted permissions |
| Super Admin | Governance and exceptional access; sensitive access must be justified and audited |

Enforce authorization server-side and with database RLS as defense in depth. UI visibility is not security. Candidates see only their own records. Employers see only candidates explicitly shared for their organization and vacancy. Interviewers see only information needed for assigned interviews. Recruiter access is limited by assignment/team/department scope. Sensitive documents require separate permission checks and access audit. Break-glass access requires a reason and high-priority audit event. Internal notes are never employer- or candidate-visible by default.

## 4. Interview workflow

### 4.1 Interview types
Phone screening, video, in-person, technical, HR, managerial, panel, client, assessment discussion, final interview and configurable “Other”.

### 4.2 Configurable rounds
A vacancy may define any number/order of rounds, e.g. recruiter screening → technical → hiring manager → client/panel → final discussion. Each round supports name, sequence, purpose, interview type, duration, required/optional participants, scorecard template, candidate confirmation requirement, employer feedback requirement, mandatory flag, optional scheduling window and active status. Do not assume every vacancy uses the same process.

### 4.3 Status state machine
Statuses: `draft`, `pending_confirmation`, `scheduled`, `confirmed`, `in_progress`, `completed`, `feedback_pending`, `feedback_submitted`, `reschedule_requested`, `cancelled`, `no_show_candidate`, `no_show_interviewer`, `on_hold`.

Suggested transitions:
- Draft → Pending Confirmation or Scheduled
- Pending Confirmation → Confirmed, Reschedule Requested or Cancelled
- Scheduled → Confirmed, Reschedule Requested, Cancelled or In Progress
- Confirmed → In Progress, Reschedule Requested, Cancelled or No-show
- In Progress → Completed
- Completed → Feedback Pending
- Feedback Pending → Feedback Submitted
- Feedback Submitted → next round, selection review or application workflow decision

Store status history with actor, timestamp, reason and old/new values. Only permitted transitions are allowed. Authorized manager corrections require a reason and audit record.

## 5. Scheduling and calendar

### Required fields
Application ID, round ID, interview type, mode (online/phone/in-person), start/end timestamps, IANA timezone (e.g. `Asia/Kolkata`), location or meeting details, participants, confirmation requirement, candidate-facing instructions, internal instructions and creator/updater.

Store timestamps in UTC and retain the IANA timezone for display/calendar generation. Never assume browser timezone. Show timezone explicitly to all participants.

### Validation
- End must be after start; duration must meet configured limits.
- Prevent accidental duplicate interviews for the same application/round.
- Warn about interviewer conflicts; manager override requires reason.
- Validate vacancy/application state and recruiter authorization.
- In-person requires location. Phone requires joining/contact instructions.
- Online requires a meeting URL or explicit “link will be shared separately” state.
- Past scheduling is blocked except through an authorized correction workflow.
- Check calendar availability only when an authorized integration supports it.

### Candidate invitation
Include authorized job/employer disclosure, round/type, date/time/timezone, duration, location/meeting instructions, preparation instructions and support contact. Candidate actions require authentication or short-lived, single-purpose secure links. Never put personal data or long-lived tokens in URLs.

Candidate decline/reschedule creates a workflow event and notifies the recruiter; it does not delete the interview.

### Reschedule/cancel
Reschedule records requestor/reason, preserves prior schedule, validates new time/conflicts, updates only after authorization, notifies affected participants and syncs provider calendars where configured. Cancellation requires a reason and preserves the record/history. Suggested reasons: candidate unavailable, interviewer unavailable, vacancy paused/closed, employer request, candidate withdrew, duplicate booking, operational issue, other.

## 6. External calendar and video providers

Manual meeting details must always work. Optional providers may include Google Calendar/Meet, Microsoft Outlook/Teams and Zoom. Use official APIs/OAuth only; verify current API capabilities, scopes, terms, pricing and limits before implementation.

- Disable provider actions until credentials and authorized account connection exist.
- Request minimum OAuth scopes; keep tokens encrypted and server-side.
- Never expose refresh tokens to the browser.
- Store provider event IDs and sync status.
- Handle expired/revoked tokens, rate limits and API errors.
- Manual fallback remains available.
- Do not claim an event was created until provider confirmation.
- Use idempotency/stable internal references to prevent duplicate events.
- Disconnecting a provider must not delete internal interview records.

Optionally generate `.ics` files for confirmed interviews. Ensure timezone correctness and omit confidential candidate information from calendar descriptions.

## 7. Interview feedback and scorecards

Feedback is specific to an interview round and assigned evaluator. Configurable, job-related criteria may include role-specific skills, relevant experience, role-related problem-solving, communication required for the role, technical/functional knowledge and assessment results.

Do not score protected or irrelevant personal characteristics, including appearance, accent, family status, religion, caste, ethnicity, disability, gender or other protected/sensitive traits. Age or other sensitive factors may only be considered where a qualified legal review confirms a lawful job-related requirement.

### Anchored rating scale
| Score | Meaning |
|---:|---|
| 1 | Required evidence not demonstrated |
| 2 | Limited evidence; substantial development needed |
| 3 | Meets stated requirement |
| 4 | Strong evidence beyond requirement |
| 5 | Exceptional, directly relevant evidence |

“Not assessed” is a distinct null/enum state, not zero. Evidence notes should accompany scores and may be mandatory for extreme ratings.

Recommendation options: Strongly recommend, Recommend, Hold/further evidence needed, Do not recommend for this role. These are opinions, not automatic decisions. Authorized recruiter/manager and employer decision-maker (as contractually applicable) retain decision authority.

Controls:
- Draft feedback editable by its author until submission.
- Submitted feedback locked; corrections require an amendment record and reason.
- Employer feedback and YCS internal feedback remain separate.
- Candidate-visible feedback, if offered, is a separately approved summary.
- Record evaluator and submission time.
- Show individual views and disagreement; do not conceal disagreement in a single average.
- Do not calculate a final hiring decision from scores.

## 8. Candidate search and recruiter discovery

Search is restricted to the recruiter’s authorized YCS scope and candidate visibility/consent settings. MVP searchable fields may include skills, experience range, industry experience, employment type preference, work mode, preferred location/relocation preference, job-relevant qualification, languages, candidate-provided availability/notice period, profile completion and authorized application history.

Do not index private documents or sensitive attributes into general search.

### Filters and sorting
Filters: include/exclude skills, experience range, location, work mode, employment type, industry, qualification, languages, availability and authorized candidate/application status. Sort by vacancy relevance, recently updated profile, experience, candidate-provided availability or name. Do not label candidates “most likely to succeed”.

### Saved searches
Store name, criteria, owner/team, optional vacancy, visibility and timestamps. Every execution rechecks current candidate visibility and authorization; a saved search is not a permanent access grant.

### Shortlists
Scope each shortlist to a vacancy or approved talent-pool workflow. Store candidate, optional application, stage, owner, internal note, reason, creator and timestamps. Enforce unique `(shortlist_id, candidate_id)`. Suggested stages: Potential Match, Recruiter Review, Contact Candidate, Consent Requested, Consent Confirmed, Shared with Employer, Employer Review, Interview, Selected, Not Progressing, Withdrawn. These labels do not replace application status. Removing a shortlist item does not delete a candidate/application.

### Candidate comparison
Compare a small configurable number (suggested maximum 4–5) against the same vacancy. Show only authorized job-relevant criteria: required skills/evidence, relevant experience, qualification requirements, work-mode/location compatibility, availability if provided, candidate preferences and missing information. “Not provided” is not the same as “does not meet requirement”.

## 9. Explainable matching

Matching is decision support only. It must show evaluated requirements, evidence, missing information and why a candidate appears. Recruiters can inspect and override recommendations with a reason. Criteria must be job-related, documented and configurable. A rules-based baseline must work without AI.

Illustrative weights (configurable, not universal truth):

| Criterion | Example weight |
|---|---:|
| Required skills | 35% |
| Preferred skills | 15% |
| Relevant experience | 20% |
| Job-relevant qualification | 10% |
| Location/work-mode compatibility | 10% |
| Employment preference/availability | 10% |

Normalize applicable weights when a criterion does not apply and disclose that behavior. Example explanations: “matches 4 of 5 required skills”, “experience range overlaps”, “preferred work mode matches”, “qualification information not provided”, “location compatibility needs confirmation”.

A numeric score, if used, must be labeled as a configurable rules-based relevance indicator—not probability of job success. Show criteria/weights and avoid false precision.

### Future AI assistance
AI may extract skills from CVs with consent and human review, map synonymous terms, summarize relevant experience and suggest search terms. Show source evidence where feasible; candidates can correct inaccurate information. Never infer protected characteristics, personality, health, emotion or socioeconomic status. Never auto-reject or make final hiring decisions. Record model/provider/version and processing metadata. Do not send CVs to external AI providers without approved data-processing terms, security, lawful basis and disclosures. Provide rules-only fallback and a feature disable switch.

## 10. Candidate consent and employer sharing

Before sharing a profile/CV:
1. Inform the candidate of purpose and recipient category.
2. Capture applicable consent/authorization or other legally reviewed basis.
3. Record consent text/version, timestamp, channel and scope.
4. Link permission to employer organization and vacancy.
5. Share minimum necessary data.
6. Support withdrawal where applicable and process it under approved policy/legal obligations.

Registration is not blanket permission to distribute a CV to all employers. Employer access must be vacancy-scoped and must not expose unrelated applications, private notes, other employer activity or all candidate documents.

Audit profile views, document downloads, actor, employer/vacancy context, timestamp, consent/share record and denial reason. Use short-lived signed URLs for private files; never publish permanent public CV URLs.

## 11. Selection and downstream handoff

1. Complete interview feedback.
2. Authorized recruiter reviews evidence.
3. Employer decision-maker provides decision where applicable.
4. Authorized user records outcome in Jobs & Applications.
5. Selected candidate enters the owning offer workflow.
6. After acceptance/required checks, hand off to Placement/Staffing.
7. Placement/Staffing creates its own linked placement/workforce record.

Handoff references: application, job, candidate, employer organization, decision actor/time, outcome, offer reference and placement request reference. Do not duplicate personal data; receiving domain fetches authorized source records. Use transactional outbox/reliable events and idempotency. Failed downstream work is retryable and visibly pending/failed; never show a successful placement before confirmation.

## 12. Proposed data model

Use UUID primary keys, UTC timestamps, foreign keys, versioned migrations and project-wide naming conventions (coordinate with Document 20).

### Core tables

**`interview_rounds`**: `id`, `job_id`, `name`, `sequence_no`, `interview_type`, `description`, `duration_minutes`, `is_required`, `candidate_confirmation_required`, `employer_feedback_required`, `scorecard_template_id`, `is_active`, `created_by`, timestamps.

**`interviews`**: `id`, `application_id`, `job_id` and `candidate_id` as validated references, `round_id`, `interview_type`, `mode`, `status`, `starts_at_utc`, `ends_at_utc`, `timezone`, `location_text`, `meeting_provider`, protected `meeting_url`, `meeting_reference`, candidate/internal instructions, creator/updater, timestamps, cancellation fields.

**`interview_participants`**: `id`, `interview_id`, nullable `user_id`, `participant_type`, display name, restricted email if needed, `attendance_status`, `is_required`, `invitation_status`, timestamps.

**`interview_status_events`**: `id`, `interview_id`, old/new status, reason, actor, created timestamp.

**`interview_schedule_events`**: `id`, `interview_id`, event type, old/new UTC start/end, timezone, reason, actor, timestamp.

**`scorecard_templates`**: `id`, name, description, optional `job_id`, creator, active flag, timestamps.

**`scorecard_criteria`**: `id`, template, criterion key, label, description, weight, required flag, sort order, active flag.

**`interview_feedback`**: `id`, interview, participant, author, feedback type (`YCS_INTERNAL`, `EMPLOYER`, `OTHER_AUTHORIZED`), recommendation, notes, status (`draft`, `submitted`, `amended`), submitted timestamp, timestamps.

**`interview_feedback_scores`**: `id`, feedback, criterion, nullable score, `not_assessed`, evidence note, timestamps.

**`interview_feedback_amendments`**: `id`, feedback, restricted previous/new snapshots, reason, author, timestamp.

**`candidate_saved_searches`**: `id`, owner, optional team, name, criteria JSON, visibility, optional job, active flag, timestamps.

**`candidate_shortlists`**: `id`, optional job (null only for approved talent-pool lists), name, owner, team, visibility, timestamps.

**`candidate_shortlist_items`**: `id`, shortlist, candidate, optional application, stage, reason, restricted internal note, creator, timestamps; unique shortlist/candidate.

**`candidate_match_runs`**: `id`, job, requester, algorithm version, criteria configuration snapshot, status, created/completed timestamps.

**`candidate_match_results`**: `id`, match run, candidate, nullable relevance score, explanation JSON, missing-information JSON, review status, timestamp.

**`candidate_employer_shares`**: `id`, candidate, employer organization, job, optional application, consent/lawful-basis reference, scope JSON, sharer, shared/expiry/revocation timestamps.

**`interview_provider_events`**: `id`, interview, provider, provider event ID, sync status, last sync time, safe error code, timestamps.

### Integrity and indexing
- Foreign keys prevent orphan interviews.
- Validate job/candidate IDs against the application server-side.
- Check constraints for time ranges, scores and statuses.
- Unique constraints prevent duplicate active round bookings where appropriate.
- Index application/job/candidate IDs, UTC start, status, participant and shortlist ownership.
- JSON is for flexible configuration/snapshots, not core relational data.
- Define retention/deletion with the privacy policy.

## 13. API design

Use `/api/v1`, authenticated routes, server-side authorization, validation, rate limits and audit events.

| Method | Endpoint | Purpose |
|---|---|---|
| GET/POST | `/api/v1/applications/:applicationId/interviews` | List/create interviews |
| GET/PATCH | `/api/v1/interviews/:interviewId` | Read/update permitted fields |
| POST | `/api/v1/interviews/:id/confirm` | Confirm |
| POST | `/api/v1/interviews/:id/reschedule-requests` | Request reschedule |
| POST | `/api/v1/interviews/:id/reschedule` | Authorized reschedule |
| POST | `/api/v1/interviews/:id/cancel` | Cancel with reason |
| POST | `/api/v1/interviews/:id/start` | Mark in progress |
| POST | `/api/v1/interviews/:id/complete` | Complete |
| GET/POST | `/api/v1/interviews/:id/participants` | List/add participants |
| GET/POST | `/api/v1/interviews/:id/feedback` | List/create feedback |
| PATCH | `/api/v1/feedback/:feedbackId` | Update own draft |
| POST | `/api/v1/feedback/:feedbackId/submit` | Submit |
| POST | `/api/v1/feedback/:feedbackId/amendments` | Record amendment |
| POST | `/api/v1/candidate-search/query` | Search authorized candidates |
| POST | `/api/v1/jobs/:jobId/match-runs` | Start match run |
| GET | `/api/v1/match-runs/:runId` | Get run/results |
| GET | `/api/v1/jobs/:jobId/matches` | Latest authorized recommendations |
| GET/POST | `/api/v1/saved-searches` | List/create saved searches |
| PATCH/DELETE | `/api/v1/saved-searches/:id` | Update/archive |
| GET/POST | `/api/v1/shortlists` | List/create shortlists |
| POST | `/api/v1/shortlists/:id/items` | Add candidate |
| PATCH/DELETE | `/api/v1/shortlists/:id/items/:itemId` | Update/remove item |
| POST | `/api/v1/candidates/compare` | Compare authorized candidates |
| POST | `/api/v1/candidates/:candidateId/shares` | Share after consent checks |
| GET | `/api/v1/candidates/:candidateId/shares` | List authorized shares |
| POST | `/api/v1/candidate-shares/:shareId/revoke` | Revoke where applicable |
| GET | `/api/v1/employer/jobs/:jobId/shared-candidates` | Employer vacancy-scoped view |

Validate bodies with shared Zod schemas or established project validation. Use consistent errors and pagination. Never trust client-supplied candidate/job/org IDs or role claims without server validation. Use idempotency for external events and downstream handoffs. Document in OpenAPI (Document 21).

## 14. Notifications

Events: invitation, confirmation/decline, reschedule request/decision, cancellation, upcoming reminder, completion, feedback reminder/submission, candidate sharing notice where required, and selection/offer status from the owning application workflow.

Channels: in-app and transactional email in MVP; WhatsApp only through approved Business API templates and valid consent; push in future PWA/mobile. Use English/Bengali/Hindi templates. Never include private documents or internal feedback in email/WhatsApp. Detailed views use secure authenticated links. Record delivery status/provider IDs; respect preferences except mandatory security notices. Make jobs idempotent and avoid repeated reminders. Suggested configurable reminders: 24 hours and optionally 1 hour before, subject to user preference and operational approval.

## 15. UI and page requirements

Use the YCS Royal Luxury design system in Document 02, responsive across mobile/tablet/desktop.

### Recruiter pages
1. **Interview Dashboard:** today/upcoming/past, pending confirmations, reschedule requests, feedback pending; filters by recruiter/employer/job/date/status.
2. **Interview Calendar:** day/week/month, explicit timezone, interviewer filters, conflict warnings and accessible list alternative.
3. **Interview Detail:** permission-scoped candidate/job summary, round, schedule, participants, meeting details, timeline, feedback status and permitted actions.
4. **Schedule Interview:** application/round, date/time/timezone, duration/type/mode, participants, location/meeting, instructions, conflict validation and invitation preview.
5. **Feedback Review:** individual scorecards, evidence, missing feedback, employer/YCS separation and permission-gated decision handoff.

### Candidate pages
Upcoming interviews, details/instructions, confirm/decline/reschedule, past history and support contact. Never expose internal scorecards or recruiter notes.

### Employer pages
Vacancy-specific shared candidates, interview schedule for assigned vacancy, assigned interviewer details and employer feedback form. Visibility follows contract and permission.

### Matching pages
Candidate search/filters, explained match results, authorized profile preview, shortlist workspace, comparison, saved searches and consent/share status.

UI requirements: skeletons, actionable empty/error states, confirmation for externally visible actions, unsaved-change warnings, accessible labels/keyboard/focus/screen-reader announcements, no color-only status, reduced-motion support, translated labels and locale-aware dates. No critical action may require hover.

## 16. Security, privacy and audit

- Supabase RLS is defense in depth; server-side authorization remains mandatory.
- Never expose service-role keys in browser code.
- Protect meeting URLs, documents, contact details and internal notes.
- Use short-lived signed URLs for private files.
- Validate file type/size/content according to platform file-security policy.
- Encrypt provider tokens and secrets.
- Rate-limit search, invitations, confirmation links and feedback submission.
- Prevent IDOR by checking ownership and scope on every request.
- Protect against XSS/CSRF as applicable.
- Audit sensitive access, sharing, export, amendments and overrides.
- Never log passwords, OTPs, tokens, private meeting credentials or full CV contents.
- Define retention, deletion, correction and consent withdrawal with qualified review.
- Minimize sensitive data collection and periodically review staff/employer permissions.

Audit events include `interview.created`, `.scheduled`, `.rescheduled`, `.cancelled`, `.confirmed`, `.feedback_submitted`, `.feedback_amended`, `candidate.search_performed`, `.profile_viewed`, `.document_downloaded`, `.added_to_shortlist`, `.shared_with_employer`, `.share_revoked`, `matching.run_created`, `.result_overridden`, and `interview.admin_override`. Ordinary users cannot alter append-only audit records.

## 17. Analytics

MVP reports: interviews by date/recruiter/employer/vacancy; upcoming/completed; confirmation rate; reschedule/cancellation/no-show counts; feedback completion time; round progression; shortlist-to-interview and interview-to-selection progression; time from application to first interview.

Use consistent documented definitions and permission-scoped data. Do not publish candidate/employer-level metrics externally without approval and aggregation safeguards. Do not treat selection rates as recruiter quality without role, volume and employer context.

## 18. Performance and reliability

Paginate lists; index common filters/joins; do not load full CVs in search results; debounce search; cache only non-sensitive permission-safe data; re-check authorization on cache reads. Run matching in background when scale requires it. Track queued/running/completed/failed/cancelled states. Retry transient provider errors with bounded backoff. Use idempotent notification/provider jobs. Manual scheduling remains available if integrations fail. Monitor API/search latency, failed notifications, provider sync and background job errors.

## 19. Testing and acceptance

### Unit tests
State transitions, timezone conversion, scheduling validation, scorecard validation, feedback submission/amendment, matching weights/normalization, missing-data behavior, consent eligibility and authorization helpers.

### Integration tests
Create interview from valid application; reject unauthorized/invalid application; schedule/confirm/reschedule/cancel; preserve history; assigned interviewer feedback succeeds and unassigned fails; search is scope-limited; saved search rechecks access; shortlist operations; comparison hides restricted fields; sharing requires valid consent/basis; employer cannot access unrelated candidates; provider failure falls back to manual details; handoff is idempotent.

### Security tests
Cross-employer/tenant IDOR, candidate access to another candidate’s interview, employer candidate enumeration, unauthorized document download, internal note leakage, RLS verification, expired/replayed action links, rate limits, XSS and sensitive log leakage.

### End-to-end acceptance
1. Recruiter schedules a first-round interview from an authorized application.
2. Candidate receives and confirms invitation.
3. Recruiter reschedules; old schedule remains in history and participants are notified.
4. Assigned interviewer submits scorecard; unassigned user is denied.
5. Recruiter searches with job-related filters and sees match explanations.
6. Saved search rechecks current permissions and visibility.
7. Recruiter shortlists candidate and records required sharing authorization.
8. Employer sees only the candidate shared for its vacancy.
9. Employer submits feedback without access to YCS internal notes.
10. Authorized decision-maker records outcome in Jobs & Applications.
11. Placement/Staffing receives validated handoff without duplicate candidate/application records.

## 20. Implementation phases

**Phase 1 — Core MVP:** interview rounds/records, manual scheduling/timezones, participants, invitations/confirmation, reschedule/cancel history, manual meeting details, feedback/scorecards, recruiter search/core filters, vacancy-scoped shortlist, basic rules-based explanations, consent-aware employer sharing, RBAC/audit, in-app/email notifications and basic dashboard.

**Phase 2 — Workflow improvements:** calendar/video integrations, saved searches, comparison, advanced scorecard templates, availability/conflict assistance, employer workspace, advanced analytics/exports and improved indexing/background matching.

**Phase 3 — Governed intelligence:** AI skill extraction/synonym mapping, evidence-linked summaries, matching evaluation and optional assessment integrations. Each feature requires privacy, security, bias and legal review. AI remains assistive and human-supervised.

## 21. Environment configuration

Example server-side variables (align with actual provider setup):

```env
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
MICROSOFT_CLIENT_ID=
MICROSOFT_CLIENT_SECRET=
ZOOM_CLIENT_ID=
ZOOM_CLIENT_SECRET=

RESEND_API_KEY=
NEXT_PUBLIC_APP_URL=
SUPABASE_URL=
SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
```

Never commit `.env` files. Only intentionally public values may use `NEXT_PUBLIC_`. Keep service-role keys and OAuth secrets server-side. Use separate dev/staging/production credentials. Validate configuration at startup. If optional provider credentials are absent, disable provider actions and retain manual scheduling.

## 22. Definition of done

Ready for controlled beta only when:
- Phase 1 flows work end-to-end and every interview references a valid application.
- Domain ownership/source-of-truth boundaries are respected.
- Timezone display is correct; status/schedule history is auditable.
- Assigned interviewers can submit feedback and unauthorized users cannot.
- Candidate search is permission-scoped and match explanations are clear.
- No automatic hiring/rejection exists.
- Employer sharing is vacancy-scoped and consent-aware.
- Private documents/internal notes are inaccessible to unauthorized users.
- Critical RLS/IDOR tests pass.
- Notifications use approved templates and exclude sensitive data.
- Provider integrations have manual fallbacks.
- Core tests, mobile and accessibility checks pass.
- Qualified privacy/legal review is complete for intended launch scope.
- Production secrets, monitoring and restore-tested backups are configured.
- YCS owner approves release.

## 23. Claude Code execution prompt

> Implement Document 10 — Interview & Candidate Matching — in the existing YCS repository.
>
> **Before coding:** inspect repository structure, scripts, dependencies, migrations and design system. Read the YCS master blueprint and Documents 05–09, plus shared database/API/security documents. Identify existing Candidate, Jobs & Applications, Employer, Auth/RBAC, Notifications and Audit modules. Reuse their entities; do not create duplicate user, candidate, job, employer or application tables. Report findings, conflicts and a concise plan before modifying files.
>
> **Architecture:** follow existing Next.js App Router, React, TypeScript, Tailwind and Supabase conventions. Keep a modular-monolith domain boundary. Use server-side authorization, validated inputs, migrations, constraints, indexes and RLS. Candidate, Jobs & Applications, Interview, Matching and Placement/Staffing retain separate ownership. Application is the authoritative candidate/job link. Matching is explainable and rules-based for MVP; never automate hiring, rejection or offers. Manual scheduling must work without provider credentials. Keep internal notes and private documents inaccessible to unauthorized users. Reuse the existing notification and audit services. Keep secrets and OAuth tokens server-side.
>
> **Implement in stages:** (1) types/status enums/schemas; (2) migrations, constraints, indexes and RLS; (3) services/API; (4) dashboard, calendar/list, detail and scheduling UI; (5) candidate confirmation/reschedule/cancel; (6) feedback and scorecards; (7) search and shortlist; (8) explainable matching; (9) consent-aware employer sharing; (10) notifications, audit, tests and docs.
>
> **Tests:** add unit, integration and E2E tests for the acceptance scenarios. Explicitly test IDOR, cross-employer access, internal-note leakage, document access, RLS, timezone conversion, reschedule history, duplicate requests and idempotent handoffs. Do not mark a feature complete without authorization/data-integrity tests.
>
> **Delivery:** implement MVP in reviewable increments without unrelated refactoring. Run lint, typecheck, tests and production build; report exact results. Document migrations, environment variables, setup and limitations. Do not invent provider credentials/API behavior/legal requirements. Use safe manual fallback for external dependencies. Do not deploy, incur paid costs or change production data without explicit approval.

## 24. Dependencies on other documents

Coordinate with Document 05 (Auth), 06 (RBAC), 07 (Candidate Portal), 08 (Jobs/Applications), 09 (Employer Portal), 11 (Staffing), 14 (Partners), 15 (Support/CRM), 18 (Notifications/Integrations), 19 (Admin/Governance), 20 (Database/ERD), 21 (API/OpenAPI), 22 (Security/Privacy), 23 (Analytics), 25 (Testing) and 26 (Backup/Monitoring).

If documents conflict, preserve domain ownership and security principles, then reconcile the master blueprint before implementation.

## 25. Legal and operational note

This is a product/engineering specification, not legal advice. Candidate consent, recruitment practices, employer data access, retention, employment decisions, interview assessments and AI-assisted processing must be reviewed against applicable Indian law and YCS’s actual business model by qualified legal/privacy professionals before launch. International use requires separate country-specific review and must remain disabled until YCS confirms readiness.
