# 13 — Training Management

**Project:** Youthasia Consultancy Services (YCS)  
**Document:** Training operations, programs, batches, trainers, learner enrollment, attendance, assessment and fees  
**Status:** Implementation blueprint  
**Initial market:** West Bengal, India; progressive expansion across India  
**Initial currency:** INR  
**Rollout:** Basic training-management MVP first; advanced LMS capabilities later

---

## 1. Purpose and scope

The YCS Training Management module manages training programs that YCS directly operates or is authorized to administer with a training institution or partner. It supports program setup, trainer assignment, batch scheduling, learner registration, enrollment approval, attendance, assessments, fee/payment tracking, completion and certificates where authorized.

Training may support:
- Job seekers preparing for employment.
- Candidates referred by employers.
- Employees and deployed workforce requiring role-specific training.
- Corporate clients requesting workforce training.
- Partner institutions delivering approved programs.
- YCS internal staff development.

The module must distinguish a YCS-operated program from a partner-delivered or client-sponsored program. The organization responsible for delivery, learner support, fees, assessment, certificates, refunds and learner-data handling must be recorded in the program agreement/configuration.

### 1.1 MVP outcomes

- Training program catalogue and detail pages.
- Admin program creation, review and publication.
- Training categories, skills, prerequisites and delivery modes.
- Trainer/institution profiles and approval.
- Batch creation and scheduling.
- Learner registration and enrollment approval.
- Basic learner dashboard.
- Attendance entry and attendance reports.
- Basic assessment/exam records and results.
- Fee configuration and payment-status tracking.
- Completion workflow.
- Certificate issuance and verification where authorized.
- Notifications, support and basic reports.

### 1.2 Out of scope for MVP

- Full-featured enterprise LMS.
- Live video hosting or proprietary video conferencing.
- Automated proctoring or invasive learner surveillance.
- AI-based high-stakes grading or admissions decisions.
- Complex SCORM/xAPI content engine.
- Automated accreditation or government-recognition claims.
- International qualification equivalency.
- Unreviewed certificate claims or credential recognition.

---

## 2. Training service models

Each program must have an explicit delivery model:

1. **YCS-operated:** YCS is responsible for program administration and delivery under its approved operating model.
2. **Partner-delivered:** An approved training institution or trainer delivers the program; YCS’s responsibilities are limited by agreement.
3. **Corporate-sponsored:** An employer or corporate client funds or requests training for a defined learner group.
4. **Workforce training:** Training is linked to a staffing assignment, worksite or client requirement.
5. **Internal training:** YCS employees participate in internal training.
6. **Referral-only:** YCS refers learners to an external provider and must not imply it delivers or certifies the program.

Store the provider, responsible organization, delivery location, fee recipient, assessment owner and certificate issuer. Public-facing pages must accurately describe these responsibilities.

---

## 3. User roles and permissions

| Role | Scope |
|---|---|
| Super Admin | Governance, configuration and exceptional access; audited |
| Training Manager | Program, batch, trainer and operational management |
| Training Coordinator | Enrollment, scheduling, learner communication and attendance |
| Trainer/Instructor | Assigned batches, session materials, attendance and permitted assessment |
| Institution Manager | Only approved programs/batches belonging to their institution |
| Employer/Corporate Coordinator | Sponsored learner lists and permitted progress reports |
| Partner Manager | Partner verification and agreement status; limited training view |
| Finance/Accounts | Fees, invoices, refunds and reconciliation |
| Learner/Student | Own enrollment, schedule, materials, attendance, assessment and certificate |
| Auditor | Read-only, scoped records |

All roles are scoped by organization, program and batch. A trainer must not access learners or records outside assigned batches. An employer must not see private learner information unrelated to its sponsored cohort.

---

## 4. Training catalogue and program design

### 4.1 Program fields

Each program should support:
- Program ID/code.
- Program title.
- Short summary and full description.
- Category and subcategory.
- Skills/outcomes covered.
- Target audience.
- Eligibility/prerequisites.
- Level (introductory, basic, intermediate, advanced or configurable).
- Delivery mode.
- Duration and estimated learning hours.
- Language(s).
- Syllabus/modules.
- Trainer/provider.
- Location or online delivery details.
- Batch availability.
- Fee and payment terms.
- Cancellation/refund policy reference.
- Assessment method.
- Completion requirements.
- Certificate availability and issuer.
- Enrollment start/end dates.
- Program start/end dates.
- Capacity and waitlist setting.
- Visibility and publication status.
- Legal/marketing approval state.

Do not claim accreditation, government recognition, placement guarantee, certification authority or guaranteed employment unless verified and authorized. Display the actual certificate issuer and nature of credential.

### 4.2 Training categories

Provide configurable categories, for example:
- IT and Digital Skills.
- Technical and Industrial Skills.
- Communication and Workplace Skills.
- Office and Administration.
- Customer Service.
- Sales and Retail.
- Hospitality.
- Logistics and Supply Chain.
- Healthcare support training, subject to relevant professional requirements.
- Safety and Compliance.
- Interview and Career Readiness.
- Leadership and Management.
- Custom category.

Admin can create categories and subcategories. Categories are labels, not proof of qualification or regulatory approval.

### 4.3 Delivery modes

- Classroom / in-person.
- Live online.
- Hybrid.
- Self-paced materials (limited MVP).
- On-site corporate training.
- Workplace / field instruction.

For online sessions, store a meeting-provider reference and protected join URL. Do not expose private meeting links on public pages.

### 4.4 Program statuses

`draft`, `under_review`, `approved`, `published`, `enrollment_open`, `enrollment_closed`, `in_progress`, `completed`, `paused`, `cancelled`, `archived`.

Publication and enrollment availability should be separate controls. A program may be visible while enrollment is closed.

---

## 5. Trainer and institution management

### 5.1 Trainer profile

Fields:
- Trainer ID.
- Name and professional contact details.
- Profile summary.
- Skills and subject areas.
- Experience summary.
- Qualifications/credentials, where relevant.
- Languages.
- Assigned programs and batches.
- Availability.
- Verification/approval status.
- Agreement or engagement reference.
- Private supporting documents.

Collect only information needed to assess and administer the trainer relationship. Sensitive identity or financial data must be stored separately with restricted access.

### 5.2 Institution profile

Fields:
- Institution name and organization reference.
- Authorized contacts.
- Address and training locations.
- Program categories.
- Delivery modes.
- Trainer roster.
- Verification status.
- Agreement and validity dates.
- Payment/fee arrangement reference.
- Compliance documents, where applicable.
- Operational status.

Institution approval does not imply statutory recognition or accreditation. Any such claim requires independent verification and permission.

### 5.3 Trainer/institution workflow

1. Registration or invitation.
2. Profile completion.
3. Required document submission, if applicable.
4. YCS review and verification.
5. Agreement review and approval.
6. Program/batch assignment.
7. Periodic review and expiry reminders.
8. Suspension or closure with reason and audit history.

Only approved trainers/institutions can be assigned to published programs unless an explicitly authorized exception is recorded.

---

## 6. Batch and scheduling management

A program may have multiple batches. Each batch has independent dates, capacity, trainer, location and enrollment status.

### 6.1 Batch fields

- Batch code and program reference.
- Batch name.
- Start/end date.
- Session schedule.
- Timezone.
- Delivery mode.
- Location or protected online meeting reference.
- Capacity and minimum cohort size.
- Trainer(s).
- Institution/provider.
- Enrollment deadline.
- Batch status.
- Cancellation/reschedule reason and history.

### 6.2 Session scheduling

Support:
- Session date and start/end time.
- Timezone.
- Topic/module.
- Trainer.
- Location or meeting reference.
- Attendance requirement.
- Session status (scheduled, completed, cancelled, rescheduled).
- Learner-facing notes.

Use IANA timezones and store timestamps in UTC. Display dates/times in the learner’s applicable timezone. Handle daylight-saving changes for international users in future versions.

### 6.3 Capacity and waitlist

- Enforce batch capacity transactionally during enrollment approval.
- Do not rely on client-side availability checks.
- Optional waitlist with ordered entries and timestamp.
- When a seat becomes available, notify the next eligible learner.
- Waitlist promotion must re-check eligibility, deadline and capacity.
- Do not charge a learner automatically when promoted unless a separately authorized payment flow explicitly permits it.

---

## 7. Learner registration and enrollment

### 7.1 Learner sources

- Public website registration.
- Existing YCS candidate account.
- Employer-sponsored learner import/invitation.
- Partner institution referral.
- Internal YCS staff enrollment.
- Admin-assisted registration.

Reuse the existing account and candidate profile where appropriate. Do not create duplicate user identities for an existing candidate. Keep training-specific learner data in training records.

### 7.2 Enrollment fields

- Learner/user reference.
- Program and batch.
- Enrollment source.
- Sponsor organization, if any.
- Eligibility review status.
- Enrollment status.
- Fee arrangement.
- Consent/acknowledgement version.
- Registration timestamp.
- Reviewer and decision.
- Accessibility or learning-support request only when necessary and with restricted access.

### 7.3 Enrollment workflow

1. Learner views program details and requirements.
2. Learner signs in or creates an account.
3. Learner submits enrollment request.
4. System validates required fields, dates and capacity.
5. Coordinator reviews eligibility where required.
6. Fee/payment requirement is presented clearly.
7. Enrollment is confirmed only after required approval and payment condition are satisfied.
8. Learner receives schedule and onboarding information.
9. Learner accesses learner dashboard.

Enrollment statuses:
`draft`, `submitted`, `under_review`, `information_required`, `waitlisted`, `approved_pending_payment`, `confirmed`, `rejected`, `withdrawal_requested`, `withdrawn`, `completed`, `cancelled`.

The exact status transitions depend on the program’s fee and approval model.

### 7.4 Enrollment consent

Capture the applicable privacy notice and program terms version, timestamp and consent source. Separate optional marketing consent from required service-related acknowledgements. Provide a way to update communication preferences.

---

## 8. Learner dashboard

MVP dashboard:
- Active and past enrollments.
- Program/batch details.
- Session timetable.
- Trainer and approved contact channel.
- Attendance summary.
- Learning materials and announcements.
- Assessment schedule and published results.
- Fee/payment status.
- Completion status.
- Certificate download/verification link if issued.
- Support request link.

A learner must only access their own records. Sponsored learners may have limited employer-visible progress only where the program agreement, privacy notice and lawful basis permit it.

---

## 9. Attendance management

Training attendance is separate from employee/workforce attendance in Document 12. Do not reuse an employee attendance record as a training attendance record. A staff member attending a training program may have both records, each for its own purpose.

### 9.1 Attendance modes

MVP:
- Trainer/coordinator manual attendance.
- Session-wise attendance register.
- Present, absent, late, excused and partial attendance.
- Attendance correction request and audit history.
- Batch attendance report.

Future:
- Learner self check-in with verification.
- QR-based session check-in.
- Approved LMS attendance integration.

Avoid biometric or continuous GPS collection. QR codes, if introduced, require replay prevention and should not be treated as proof of identity by themselves.

### 9.2 Attendance record fields

- Enrollment ID.
- Batch/session ID.
- Learner ID.
- Attendance status.
- Recorded timestamp.
- Recorder and source.
- Optional restricted note.
- Correction state and approval history.

Enforce one authoritative attendance result per learner/session, with versioned corrections. A trainer may only record attendance for assigned sessions.

---

## 10. Learning materials and content

MVP materials:
- PDF, DOCX, PPTX, image and approved link attachments.
- Material title, description, module/session association.
- Publication date and audience.
- Version and uploader.
- Access classification.

Security:
- Validate file type, extension, size and MIME.
- Store files privately.
- Scan uploads where infrastructure supports it.
- Use short-lived signed links.
- Restrict access to enrolled learners and assigned trainers.
- Do not host copyrighted content without permission or an appropriate license.
- Record material updates and notify affected learners.

Advanced LMS features—video streaming, quizzes engine, SCORM/xAPI, progress tracking and course authoring—are future scope.

---

## 11. Assessment and examination

### 11.1 MVP assessment types

- Written test.
- Practical assessment.
- Assignment/project.
- Oral assessment/interview.
- Attendance/participation requirement.
- Trainer-reviewed competency checklist.

### 11.2 Assessment configuration

- Assessment name/type.
- Program/module/batch.
- Maximum score or competency scale.
- Passing criteria, if applicable.
- Scheduled date/time.
- Instructions and allowed materials.
- Assessor(s).
- Submission deadline.
- Result publication policy.
- Retake policy.
- Approval status.

Passing criteria must be set by the responsible training provider and disclosed before enrollment where material.

### 11.3 Results

Store:
- Learner/enrollment reference.
- Assessment reference.
- Score or rubric result.
- Result status.
- Assessor and reviewer.
- Feedback.
- Attempt number.
- Submitted/graded/published timestamps.

Do not use AI as the final authority for high-stakes grading, certification or learner eligibility. Any AI assistance must be disclosed, reviewable and subject to human oversight.

### 11.4 Result access

Learners see only their own published results. Trainers see only assigned cohorts. Employers see only agreed, minimum progress/completion information for sponsored learners. Do not expose private assessor notes unless intentionally published.

---

## 12. Fees, payments and refunds

Training fees must be coordinated with Document 16 — Payments, Billing & Accounting. Training stores program fee configuration and enrollment/payment references; Finance owns the authoritative accounting ledger and reconciliation.

### 12.1 Fee models

- Free program.
- Fixed one-time fee.
- Installment plan (future or only if explicitly supported).
- Corporate-sponsored fee.
- Partner-funded fee.
- Scholarship/approved discount.
- Custom quotation.

Fields:
- Currency (INR initially).
- Base fee.
- Tax configuration reference.
- Discount/scholarship reference.
- Due date.
- Payment terms.
- Refund/cancellation policy version.
- Fee recipient/payee organization.

Do not hardcode tax rates. Tax treatment and invoicing require qualified accounting review.

### 12.2 Payment workflow

1. Display complete fee and payment terms.
2. Create payment order through Finance/payment integration.
3. Redirect to approved provider checkout.
4. Verify payment server-side using provider signature/API.
5. Update enrollment payment state only after verified event.
6. Reconcile provider transaction with Finance ledger.
7. Generate invoice/receipt through Finance.
8. Notify learner.

Never mark an enrollment paid based only on a browser success redirect. Payment callbacks must be authenticated, idempotent and auditable. Do not store raw card data.

### 12.3 Refunds and cancellations

- Store the policy version accepted by the learner.
- Record refund request, reason, reviewer and decision.
- Finance owns refund execution and ledger entries.
- Update training enrollment status only from verified refund/cancellation events.
- Keep original transaction and refund references.
- Do not promise a refund outside the published, approved policy or applicable law.

---

## 13. Completion and certificate management

### 13.1 Completion criteria

A program may define:
- Required attendance threshold.
- Required assessment result.
- Required assignments/practical work.
- Fee/payment conditions, if applicable and lawful.
- Required modules or sessions.
- Trainer/provider approval.

The criteria must be visible to learners before or at enrollment. Do not silently change requirements for an active cohort.

### 13.2 Completion workflow

1. Batch delivery ends.
2. Attendance and assessment records are finalized.
3. Missing records and disputes are reviewed.
4. Authorized provider/training manager approves completion.
5. Enrollment is marked completed or not completed.
6. Certificate eligibility is checked.
7. Authorized issuer generates certificate.
8. Learner is notified and can access the private certificate.

### 13.3 Certificate fields

- Unique certificate number.
- Verification token or opaque public identifier.
- Learner display name.
- Program title and duration.
- Completion date.
- Issuing organization.
- Authorized signatory/reference.
- Credential type and scope.
- Verification status.
- Revocation/supersession status.
- Template/version.

Do not imply a certificate is a government qualification, accredited credential or professional license unless that status is verified and the issuer is authorized. The certificate must accurately identify who issued it.

### 13.4 Public verification

Provide a minimal verification page using a random, non-sequential token. Show only necessary fields such as issuer, program, learner display name (if permitted), issue date and current validity status. Do not reveal date of birth, contact details, assessment scores or private documents.

Support revocation/correction with reason and audit history. Never reuse a certificate number.

---

## 14. Corporate and workforce training

For employer-sponsored or staffing-linked training:
- Link program to corporate client or staffing request.
- Identify sponsor and delivery provider.
- Define learner nomination/import process.
- Define who pays.
- Define attendance approver.
- Define assessment and certificate issuer.
- Define employer-visible reporting.
- Define cancellation and replacement rules.
- Keep employer reports limited to agreed fields.

Staffing may show that a worker completed a required training program, but Training owns the detailed enrollment, attendance and assessment records. Only the minimum necessary completion status should be shared with Staffing.

---

## 15. Data model

Use UUID primary keys, foreign keys, UTC timestamps, versioned migrations and shared database conventions from Document 20.

### 15.1 Proposed tables

**`training_categories`**
- `id`, parent category, name, slug, description, sort order, active flag, timestamps.

**`training_programs`**
- `id`, program code, title, slug, summary, description, category, provider organization, delivery model, delivery mode, duration, language list, prerequisites, outcomes, fee configuration reference, certificate issuer, status, publication dates, created/updated by, timestamps.

**`training_program_versions`**
- `id`, program ID, version number, changed fields snapshot, approval state, approved by, effective date, timestamp.

**`training_modules`**
- `id`, program ID, title, description, order index, duration, required flag, timestamps.

**`training_materials`**
- `id`, program/module/session reference, title, description, private storage key or approved URL, MIME type, file size, version, access scope, uploader, timestamps.

**`training_trainers`**
- `id`, linked user/partner reference, profile summary, skills, languages, verification status, agreement reference, active status, timestamps.

**`training_institutions`**
- `id`, organization reference, profile, verification status, agreement reference, active status, timestamps.

**`training_batches`**
- `id`, program ID, batch code, start/end, timezone, capacity, minimum cohort, delivery mode, location, trainer/institution references, enrollment deadline, status, timestamps.

**`training_sessions`**
- `id`, batch ID, module ID, title, start/end UTC, timezone, location/meeting reference, trainer, status, timestamps.

**`training_enrollments`**
- `id`, learner user/profile reference, program ID, batch ID, sponsor organization, enrollment source, status, fee arrangement reference, consent version, reviewer, decision timestamps, timestamps.

**`training_enrollment_events`**
- `id`, enrollment ID, old/new status, actor, reason, timestamp.

**`training_waitlist_entries`**
- `id`, batch ID, learner, position/sequence, eligibility state, notified timestamp, status, timestamps.

**`training_attendance`**
- `id`, session ID, enrollment ID, learner ID, status, source, recorded by, correction state, timestamps.

**`training_attendance_events`**
- `id`, attendance ID, old/new status, actor, reason, timestamp.

**`training_assessments`**
- `id`, program/module/batch reference, title, type, rubric/configuration, max score, passing criteria reference, deadline, status, timestamps.

**`training_assessment_attempts`**
- `id`, assessment ID, enrollment ID, attempt number, submission reference, submitted timestamp, status.

**`training_assessment_results`**
- `id`, attempt ID, score/rubric result, feedback, assessor, reviewer, publication state, graded/published timestamps.

**`training_fee_configs`**
- `id`, program/batch reference, payee organization, currency, amount, tax configuration reference, due rules, policy version, effective dates.

**`training_payment_links`**
- `id`, enrollment ID, Finance payment/invoice reference, amount, currency, payment state, timestamps.

**`training_refund_requests`**
- `id`, enrollment ID, payment reference, amount, reason, status, reviewer, Finance refund reference, timestamps.

**`training_completions`**
- `id`, enrollment ID, completion state, criteria version, attendance result, assessment result, approved by, completion date, timestamps.

**`training_certificates`**
- `id`, enrollment ID, certificate number, verification token hash/reference, issuer, template version, issue date, status, revoked date/reason, timestamps.

**`training_announcements`**
- `id`, program/batch, title, body, audience, author, publish date, timestamps.

**`training_support_links`**
- `id`, enrollment/batch reference, support ticket reference, created by, timestamps.

### 15.2 Data integrity

- Program code and slug unique within the defined scope.
- Batch code unique within program or provider scope.
- Enrollment uniqueness rules must prevent accidental duplicate active enrollment in the same batch while allowing explicitly approved re-enrollment.
- Capacity checks must be transactional.
- Attendance unique by session/enrollment, with event-based corrections.
- Assessment attempt numbers unique per enrollment/assessment.
- Certificate number unique and immutable.
- Payment and refund references must link to Finance records.
- Store money using decimal/numeric types and explicit currency.
- Avoid storing redundant learner contact details when the linked account/profile is authoritative.
- Preserve program and policy versions for historical cohorts.

---

## 16. API design

Use `/api/v1`, shared validation schemas, server-side authorization, pagination, audit events and consistent error responses.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/v1/training/programs` | Public/authorized catalogue |
| POST | `/api/v1/training/programs` | Create draft program |
| GET/PATCH | `/api/v1/training/programs/:id` | Read/update authorized program |
| POST | `/api/v1/training/programs/:id/submit-review` | Submit for approval |
| POST | `/api/v1/training/programs/:id/publish` | Publish approved program |
| GET/POST | `/api/v1/training/programs/:id/batches` | List/create batches |
| GET/POST | `/api/v1/training/batches/:id/sessions` | List/create sessions |
| POST | `/api/v1/training/batches/:id/enrollments` | Submit enrollment |
| GET | `/api/v1/training/enrollments` | List scoped enrollments |
| POST | `/api/v1/training/enrollments/:id/approve` | Approve enrollment |
| POST | `/api/v1/training/enrollments/:id/withdraw` | Request/record withdrawal |
| POST | `/api/v1/training/batches/:id/waitlist` | Join waitlist |
| GET/POST | `/api/v1/training/sessions/:id/attendance` | Read/record session attendance |
| POST | `/api/v1/training/attendance/:id/corrections` | Request attendance correction |
| GET/POST | `/api/v1/training/assessments` | List/create assessments |
| POST | `/api/v1/training/assessments/:id/attempts` | Submit assessment attempt |
| POST | `/api/v1/training/attempts/:id/grade` | Record reviewed result |
| POST | `/api/v1/training/enrollments/:id/complete` | Approve completion |
| POST | `/api/v1/training/enrollments/:id/certificate` | Issue authorized certificate |
| GET | `/api/v1/training/certificates/:token/verify` | Minimal public verification |
| GET | `/api/v1/training/learner/dashboard` | Learner’s own training summary |
| GET | `/api/v1/training/reports/batches/:id` | Authorized batch report |

Payment creation, payment verification, invoice, receipt and refund endpoints belong to Document 16 Finance/Payments. Training should call the internal Finance service or use its documented API; it must not independently declare a payment successful.

---

## 17. Notifications and communications

Events:
- Enrollment submitted/approved/rejected.
- Payment pending/verified/failed (from Finance).
- Waitlist seat available.
- Batch schedule published/changed.
- Session reminder.
- Trainer or venue changed.
- Attendance exception/correction result.
- Assessment scheduled/submission reminder/result published.
- Program paused/cancelled.
- Completion approved.
- Certificate issued/revoked.
- Feedback requested.

Channels:
- In-app.
- Transactional email.
- WhatsApp only through approved Business API templates and valid consent.
- Push notifications in a later PWA/mobile phase.

Notifications must be deduplicated and audience-scoped. Do not send private assessment feedback or sensitive learner information to an employer unless authorized.

---

## 18. UI and page requirements

Use the YCS Royal Luxury design system from Document 02. Maintain responsive layouts, accessible forms, keyboard navigation, focus states and reduced-motion support.

### 18.1 Public training pages
- Training landing page.
- Searchable/filterable program catalogue.
- Program detail page.
- Program outcomes, syllabus, prerequisites and delivery mode.
- Trainer/provider information with approved public fields.
- Batch dates and enrollment status.
- Clear fees, terms and certificate issuer.
- Enrollment CTA.
- FAQ and support.

### 18.2 Admin training dashboard
- Program and batch counts.
- Enrollment pipeline.
- Pending program/trainer approvals.
- Upcoming sessions.
- Attendance completion.
- Assessment and certificate queues.
- Fee/payment status summary (from Finance).
- Operational alerts.

### 18.3 Program management
- Program editor with draft/preview/review/publish states.
- Module/syllabus manager.
- Provider/trainer assignment.
- Fee and policy reference.
- Version history.
- Public preview.

### 18.4 Batch and session workspace
- Calendar and list views.
- Capacity and waitlist.
- Trainer/session assignment.
- Reschedule/cancel workflow.
- Learner roster.
- Protected online meeting details.

### 18.5 Enrollment workspace
- Enrollment queue.
- Eligibility review.
- Sponsor and payment status.
- Consent record.
- Approve/reject/waitlist actions.
- Communication history.

### 18.6 Trainer workspace
- Assigned programs/batches.
- Session schedule.
- Learner roster.
- Attendance register.
- Materials.
- Assessment tasks and permitted results.

### 18.7 Learner dashboard
- Enrollments and timetable.
- Materials.
- Attendance.
- Assessments/results.
- Payment/invoice links.
- Completion/certificate.
- Support.

### 18.8 Reports
- Enrollment by program/batch.
- Capacity and waitlist.
- Attendance.
- Completion and assessment outcomes.
- Trainer/institution delivery summary.
- Sponsored learner progress (permission-scoped).
- Fee/payment status from Finance.

All public content and certificate claims must be factual and approved. Provide English, Bengali and Hindi labels; support locale-aware dates and numbers.

---

## 19. Security, privacy and safeguarding

- Enforce server-side RBAC and RLS.
- Scope trainers to assigned batches and learners to their own enrollment.
- Scope institutions to their own programs and cohorts.
- Scope employers to sponsored learners and agreed reporting fields.
- Keep private meeting links, assessment submissions and learner documents private.
- Validate uploaded files and use private storage with short-lived signed URLs.
- Record access and changes to enrollment, results, attendance, payment references and certificates.
- Collect minimum learner data and record privacy notice/consent versions.
- Provide correction and deletion workflows consistent with lawful retention and contractual requirements.
- Restrict any accessibility/learning-support or health-related data to authorized staff; do not use it for unrelated decisions.
- Do not implement invasive proctoring, biometric attendance or continuous location tracking in MVP.
- Prevent certificate-token enumeration with cryptographically random tokens and rate limiting.
- Protect public verification against personal-data over-disclosure.
- Obtain rights/licenses for learning materials, images, videos and third-party content.
- Establish safeguarding and incident-reporting procedures appropriate to learner age and program context. Where minors may participate, require an appropriately reviewed consent, safeguarding and communication process before enrollment opens.
- Review applicable education, consumer, privacy, tax, advertising and professional requirements with qualified advisers. Do not claim accreditation or regulatory recognition without evidence.

---

## 20. Analytics and reporting

MVP metrics:
- Published programs.
- Active batches.
- Enrollment funnel.
- Enrollment conversion and withdrawal counts.
- Batch utilization.
- Attendance rate (define numerator/denominator clearly).
- Assessment completion and outcome distribution.
- Program completion rate.
- Certificate issuance count.
- Trainer/institution delivery activity.
- Fee collection and outstanding status from Finance.

Reports must define date range, cohort, status and metric formulas. Do not present attendance or completion percentages without explaining the population and exclusions. Avoid ranking learners publicly.

---

## 21. Reliability and performance

- Paginate catalogue, enrollment, attendance and assessment lists.
- Index program, batch, learner, session and status references.
- Enforce capacity in a database transaction.
- Make enrollment/payment event processing idempotent.
- Use background jobs for email, reminders, certificate generation and exports.
- Preserve version history for programs, fee terms, assessment criteria and certificates.
- Retry notifications safely without duplicate enrollment or payment records.
- Monitor failed enrollments, payment reconciliation, attendance imports and certificate generation.
- Back up training records and private materials according to Document 26.

---

## 22. Testing and acceptance criteria

### 22.1 Unit tests
- Program status transitions.
- Batch capacity and enrollment deadline.
- Waitlist ordering/promotion.
- Enrollment status transitions.
- Session timezone conversion.
- Attendance uniqueness and correction history.
- Assessment attempt numbering.
- Completion criteria evaluation.
- Certificate number/token generation and revocation.
- Fee display and currency precision.

### 22.2 Integration tests
- Publish an approved program.
- Create a batch and sessions.
- Enroll an existing YCS candidate without creating a duplicate account.
- Prevent enrollment beyond capacity under concurrent requests.
- Promote an eligible waitlisted learner safely.
- Restrict trainer access to assigned batch.
- Record attendance and preserve correction history.
- Submit and publish assessment result.
- Confirm payment only after verified Finance event.
- Issue certificate only after authorized completion approval.
- Verify certificate through minimal public endpoint.
- Ensure employer sees only authorized sponsored learner progress.
- Ensure Staffing receives only completion status, not duplicate training records.

### 22.3 Security tests
- Cross-organization program and enrollment access.
- Learner-to-learner IDOR.
- Trainer access outside assigned batch.
- Employer access to unsponsored learners.
- Private meeting URL exposure.
- Assessment submission/result leakage.
- Unauthorized certificate issue/revoke.
- Certificate-token enumeration and rate limiting.
- Private file URL exposure.
- Payment callback forgery/replay.
- Consent and privacy preference enforcement.

### 22.4 End-to-end acceptance
1. Training Manager creates a draft program.
2. Program is reviewed and approved.
3. Manager creates a batch, sessions and assigns an approved trainer.
4. Learner registers using an existing YCS account.
5. Enrollment is reviewed and approved.
6. Required fee is processed through Finance and verified.
7. Learner sees the confirmed batch schedule.
8. Trainer records session attendance.
9. Learner completes an assessment and receives a published result.
10. Authorized manager approves completion.
11. Certificate is issued by the configured authorized issuer.
12. Learner accesses the certificate privately.
13. Public verification displays only approved minimal information.
14. Employer/Staffing sees only permitted completion status.

---

## 23. Implementation phases

### Phase 1 — Core MVP
- Training catalogue and program details.
- Program creation, approval and publication.
- Trainer/institution basic profiles and approval.
- Batch and session scheduling.
- Learner registration and enrollment workflow.
- Learner dashboard.
- Manual session attendance.
- Basic assessment/result records.
- Finance-linked fee/payment status.
- Completion and authorized certificate issuance.
- Notifications, audit, basic reports and role permissions.

### Phase 2 — Operational maturity
- Waitlist automation.
- Advanced cohort analytics.
- Better learning-material organization.
- Assessment rubrics and retake workflows.
- Corporate-sponsored cohorts and reporting.
- Trainer availability and workload.
- Certificate verification enhancements.
- Feedback and program quality review.

### Phase 3 — Advanced LMS
- Structured course player and module progress.
- Video delivery integrations.
- Quiz/assignment engine.
- SCORM/xAPI only if there is a validated business need.
- PWA/mobile learning experience.
- Approved integrations with external LMS platforms.
- Multi-language learning content workflows.
- Advanced learning analytics with privacy safeguards.

---

## 24. Definition of done

The module is ready for controlled beta when:
- Program delivery model, provider and certificate issuer are explicit.
- Public program information is approved and accurate.
- Trainers/institutions are permission-scoped.
- Batch capacity is concurrency-safe.
- Enrollment and consent histories are auditable.
- Learners see only their own records.
- Attendance and assessment corrections are traceable.
- Finance remains the source of truth for payments, invoices and refunds.
- Certificate issuance is restricted to authorized issuers and completion approvals.
- Public verification reveals minimal information.
- File, meeting-link and assessment privacy tests pass.
- Any minor-participant safeguarding process is reviewed before relevant enrollment opens.
- Legal/marketing claims and program terms are reviewed.
- Backup, monitoring and owner approval are complete.

---

## 25. Instructions for Claude Code

### Claude Code execution prompt

> Implement Document 13 — Training Management — in the existing YCS repository.
>
> **Before coding:**
> 1. Inspect repository structure, existing database schema, auth/RBAC, UI components, file storage and domain services.
> 2. Read the YCS master blueprint and Documents 05–06, 07–09, 11–12, 14–18, 20–22, 25 and 26.
> 3. Identify existing candidate/user, organization, partner, finance/payment, document, notification and staffing records.
> 4. Confirm source-of-truth boundaries: Training owns programs, batches, enrollments, sessions, training attendance, assessments and certificates; Finance owns invoices, payment verification, refunds and ledger; Staffing consumes only approved completion status where needed.
> 5. Reuse existing identities and organizations. Do not create duplicate learner accounts or duplicate finance records.
> 6. Report conflicts, assumptions and implementation plan before modifying files.
>
> **Architecture and controls:**
> - Follow the existing Next.js App Router, React, TypeScript, Tailwind and Supabase conventions.
> - Implement as a modular domain within the existing modular monolith.
> - Enforce server-side RBAC and RLS.
> - Keep meeting links, learner documents, assessment submissions and certificates private by default.
> - Enforce batch capacity transactionally.
> - Use idempotent payment-event handling and rely on Finance’s verified payment state.
> - Do not make accreditation, government recognition, placement guarantee or professional qualification claims without verified approval.
> - Do not implement invasive proctoring, biometric attendance or continuous GPS tracking.
> - Include a reviewed safeguarding gate before allowing minors to enroll in any program.
>
> **Implementation stages:**
> 1. Confirm domain boundaries and shared types.
> 2. Program catalogue, program lifecycle and version history.
> 3. Trainer/institution profiles and approval.
> 4. Batch/session scheduling and capacity controls.
> 5. Enrollment, consent and waitlist.
> 6. Learner dashboard and private materials.
> 7. Session attendance and correction history.
> 8. Assessment, results and completion.
> 9. Finance-linked fees/payment state.
> 10. Authorized certificate issue and minimal public verification.
> 11. Notifications, audit, reporting and tests.
>
> **Testing:** Add unit, integration and E2E tests for capacity races, enrollment status, timezone conversion, trainer scope, learner isolation, payment-event verification, assessment privacy, certificate authorization, token enumeration and cross-organization access.
>
> **Delivery:** Implement the approved MVP only. Run lint, typecheck, tests and production build; report exact results. Document migrations, setup, configuration and known limitations. Do not deploy, incur paid costs or modify production data without explicit approval.

---

## 26. Dependencies on other YCS documents

Coordinate with:
- Document 02 — Brand Identity, Design System & UI/UX
- Document 05 — Authentication, Registration & Verification
- Document 06 — Roles, Permissions & Account Management
- Document 07 — Candidate Portal & Profile
- Document 08 — Job Portal, Applications & Recruitment
- Document 09 — Employer & Corporate Portals
- Document 11 — Staffing & Workforce Management
- Document 12 — HR, Attendance & Payroll
- Document 14 — Partner & Referral Management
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

Resolve conflicts in the master blueprint before implementation. Preserve one authoritative record for each learner identity, organization, payment and training record.

---

## 27. Legal, credential and safeguarding review note

This is a product and engineering specification, not legal, educational-accreditation, tax or professional advice. Before launch, review program descriptions, trainer/institution agreements, learner terms, refund policy, data handling, certificate wording, intellectual-property rights, advertising claims and any applicable education or professional requirements with qualified advisers. If minors may enroll, obtain an age-appropriate safeguarding and consent process before accepting registrations. Do not advertise a certificate as accredited, government-recognized or professionally qualifying unless the claim and issuer authority are independently verified.
