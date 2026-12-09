# 07 — Candidate Portal & Profile
## Youthasia Consultancy Services (YCS)

**Document type:** Product and engineering specification  
**Status:** Implementation blueprint  
**Primary market:** West Bengal, India  
**Initial languages:** English, Bengali, Hindi  
**Initial currency:** INR  
**Architecture:** Next.js + React + TypeScript, Supabase PostgreSQL/Auth/Storage, modular monolith, API-first

---

## 1. Purpose and scope

The Candidate Portal is the secure, candidate-facing workspace where job seekers create and maintain their professional profiles, manage CVs and supporting documents, define job preferences, discover and save opportunities, submit applications, and track recruitment progress.

This document specifies the candidate-facing experience and its supporting data, APIs, authorization, privacy controls, validation, testing, and implementation sequence. It complements the Jobs & Recruitment module. The application record and its status must remain owned by the Jobs & Recruitment domain; the Candidate Portal displays that information through authorized queries and must not create a second application source of truth.

### 1.1 MVP outcomes

A candidate must be able to:

1. Register or sign in using the configured YCS authentication methods.
2. Complete and edit a structured candidate profile.
3. Upload, preview, download, replace, and delete permitted CV and supporting documents.
4. Create or maintain more than one CV version where useful.
5. Set job preferences and profile-visibility choices.
6. Browse jobs, save jobs, and apply where eligible.
7. View application history and current application statuses.
8. Manage communication preferences and notifications.
9. Review account verification and profile-completion states.
10. Access privacy, security, support, and account-management controls.

### 1.2 Out of scope for the initial release

The following must not be represented as fully available unless separately implemented and approved:

- Native mobile applications.
- Automated hiring decisions or automatic rejection.
- Opaque candidate scoring or public candidate rankings.
- Publicly searchable CVs by default.
- Automated identity verification without an approved provider and workflow.
- International work-authorization or immigration advice.
- Guaranteed job placement, interview, salary, or hiring outcomes.
- Advanced AI career coaching, interview simulation, or resume rewriting.
- Complex career-networking or candidate-to-candidate social features.

---

## 2. Candidate personas and account states

### 2.1 Candidate types

The portal should support a broad range of job seekers without assuming that every candidate has formal employment history:

- Fresher / first-time job seeker.
- Student or recent graduate.
- Experienced professional.
- Skilled, semi-skilled, or general workforce candidate.
- Technical / IT candidate.
- Contract, temporary, part-time, or full-time worker.
- Executive or senior-management candidate.

Forms must adapt to the candidate's experience level. For example, employment history should not block a fresher from completing a profile.

### 2.2 Account and verification states

Use explicit, user-readable states:

| State | Meaning | Candidate experience |
|---|---|---|
| `pending_email_verification` | Email verification incomplete | Show verification action and resend cooldown |
| `pending_mobile_verification` | Mobile verification incomplete, if required | Show verification action |
| `active` | Account may use enabled candidate features | Normal dashboard |
| `restricted` | Specific access limited by an authorized process | Explain the restriction and provide support route |
| `suspended` | Account temporarily disabled | Clear notice and support/contact route |
| `closed` | Account closed | Sign-in and data handling follow approved retention policy |

Candidate identity or document verification must be a separate status from account activation. Suggested verification states are `not_started`, `submitted`, `under_review`, `verified`, `rejected`, and `resubmission_required`. Do not imply that a candidate is verified merely because an email or mobile number is verified.

---

## 3. Candidate portal information architecture

### 3.1 Main navigation

Use a consistent left sidebar on desktop and an accessible compact navigation pattern on mobile.

1. Overview
2. My Profile
3. My Resume / CV
4. My Documents
5. Find Jobs
6. Saved Jobs
7. My Applications
8. Job Preferences
9. Notifications
10. Messages / Communication (only if messaging is implemented)
11. Help & Support
12. Privacy & Security
13. Account Settings

Show navigation items only when the associated feature is available to the candidate's account and release configuration.

### 3.2 Dashboard layout

The candidate dashboard should prioritize the next useful action rather than decorative statistics.

**Header**
- Greeting using the candidate's preferred display name.
- Profile-completion indicator.
- Notification indicator.
- Account menu and sign-out action.

**Primary summary**
- Profile completion percentage with a link to missing sections.
- Verification status with a plain-language explanation.
- Resume/CV status: uploaded, missing, or update recommended.
- Application summary sourced from the Jobs & Recruitment module.

**Action cards**
- Complete profile.
- Upload or update CV.
- Browse jobs.
- Review active applications.
- Update job preferences.

**Recent activity**
- Recent application status changes.
- Recently saved jobs.
- Recent profile/document changes, where appropriate.

**Recommended opportunities**
- Display only jobs the candidate is allowed to view.
- Explain why a job is shown, such as matching selected location or job category.
- Do not claim that a recommendation guarantees suitability or selection.
- If recommendation logic is not ready, show recently published or featured approved jobs instead.

### 3.3 Dashboard states

Design and test these states:

- New candidate with no profile information.
- Partially completed profile.
- Profile complete but no CV.
- CV uploaded but no applications.
- Candidate with active applications.
- Candidate with no current matching jobs.
- Candidate with pending verification.
- Candidate with restricted or suspended access.
- Candidate with notification or network-loading errors.

Every empty state must explain what the candidate can do next. Do not show fabricated counts, application activity, or success metrics.

---

## 4. Candidate profile specification

### 4.1 Profile principles

- Collect only information needed for recruitment services and clearly explain why it is requested.
- Separate required fields from optional fields.
- Allow candidates to save partial progress.
- Preserve entered data when validation fails.
- Use server-side validation in addition to client-side validation.
- Use controlled vocabulary where it improves search quality, while allowing an Admin-managed custom option where required.
- Do not expose private contact details or documents to employers by default.
- Record important consent and profile-visibility changes with timestamps and policy/version references.

### 4.2 Personal and contact information

Suggested fields:

| Field | Requirement | Notes |
|---|---|---|
| Legal / full name | Required | Use for formal records where necessary |
| Preferred display name | Optional | Used in candidate-facing UI |
| Profile photo | Optional | Validate image type and size |
| Date of birth | Conditional | Collect only where legally or operationally necessary |
| Email | Required | Managed through authentication; verification state shown |
| Mobile number | Configurable requirement | Country code and verification state |
| Current city | Recommended | City and state |
| Current state | Recommended | India-first location model |
| Country | Required where location is collected | Default may be India but user can change |
| Preferred contact method | Optional | Email, phone, or other enabled method |
| Preferred language | Optional | English, Bengali, Hindi initially |

Avoid collecting government identity numbers, financial credentials, or other highly sensitive information in the general profile. If a specific regulated workflow requires such information, keep it in a separate restricted document process with an approved purpose and access policy.

### 4.3 Education

Support multiple education entries.

Suggested fields:
- Education level.
- Qualification / degree.
- Specialization / subject.
- Institution name.
- Board / university.
- Study mode, if relevant.
- Start month/year.
- End month/year or expected completion.
- Grade / percentage / CGPA (optional).
- Currently studying flag.
- Supporting document reference (optional and private).

Validation:
- End date must not precede start date.
- Current-study entries may omit an end date.
- Do not require a grade if the candidate does not wish to provide one.
- Do not infer or fabricate qualifications.

### 4.4 Employment and experience

Support zero or more employment entries.

Suggested fields:
- Employer / organization name.
- Job title / designation.
- Employment type.
- Industry.
- Work location.
- Start date.
- End date or currently-working flag.
- Responsibilities and achievements.
- Skills used.
- Optional supporting document reference.

Candidates with no work experience must be able to select “Fresher / No formal work experience” and continue.

Do not require candidates to disclose confidential information belonging to a former employer. Provide a short reminder not to upload proprietary or confidential material.

### 4.5 Skills and languages

**Skills**
- Skill name.
- Category.
- Proficiency level, if candidate chooses to provide it.
- Years of experience, optional.
- Source: candidate-entered or imported and candidate-confirmed.

**Languages**
- Language.
- Proficiency: basic, conversational, professional, fluent, or native.
- Optional reading/writing/speaking distinctions.

Avoid treating self-reported proficiency as independently verified.

### 4.6 Certifications, projects, and portfolio

Certifications:
- Certification name.
- Issuing organization.
- Issue date.
- Expiry date, if applicable.
- Credential URL or private document reference.

Projects / portfolio:
- Project title.
- Short description.
- Candidate's role.
- Skills / tools used.
- Public portfolio URL, optional.
- Attachment, optional and private by default.

Validate URLs and render external links safely. Do not embed untrusted external content directly into the portal.

### 4.7 Job preferences

Suggested fields:
- Desired job titles.
- Job categories.
- Industries.
- Employment types: permanent, temporary, contract, full-time, part-time, freelance, internship, seasonal.
- Work mode: on-site, remote, hybrid, field.
- Preferred locations: city, state, country.
- Willingness to relocate.
- Travel preference, where relevant.
- Expected salary range and pay basis.
- Currency, initially INR.
- Availability date.
- Notice period.
- Preferred shift / working hours, where relevant.
- Fresher / experience-level preference.
- Preferred employer or organization types, optional.

Salary expectations must be optional and clearly labelled as candidate-provided expectations, not a promise of offered compensation. Do not display sensitive preferences publicly.

### 4.8 Work authorization and eligibility

For the initial India-focused release, collect only the minimum eligibility information required for a specific job or lawful recruitment workflow. Do not request immigration documents as a general profile requirement.

For future international recruitment:
- Keep country-specific eligibility fields disabled until the relevant service is approved.
- Use country-specific legal review and documented purpose.
- Restrict access to authorized staff.
- Never provide automated legal conclusions about immigration or work eligibility.

---

## 5. Profile completion score

The completion score is a guidance checklist, not a candidate quality score and not a hiring ranking.

### 5.1 Suggested weighting

| Section | Weight |
|---|---:|
| Basic profile and contact | 15 |
| Education | 15 |
| Employment / fresher status | 15 |
| Skills and languages | 15 |
| Job preferences | 15 |
| CV / resume | 15 |
| Certifications, projects, or portfolio | 5 |
| Profile visibility and consent review | 5 |
| **Total** | **100** |

Calculate completion from valid, candidate-confirmed fields. A candidate who selects “Fresher / No formal work experience” should receive completion credit for that section.

### 5.2 UX requirements

- Show the percentage and the sections that remain incomplete.
- Explain that completion does not guarantee selection or improve hiring outcomes by itself.
- Do not use completion percentage as an undisclosed ranking factor.
- Recalculate on the server after successful saves.
- Keep the scoring rules configurable and versioned.
- Do not penalize candidates for optional sensitive information they are not required to provide.

---

## 6. CV / resume management

### 6.1 Candidate capabilities

- Upload one or more CV/resume files.
- Mark one file as the default CV.
- Maintain multiple versions, such as “General CV” and “Technical CV”.
- Add a title and optional description to each version.
- Preview supported files safely.
- Download the candidate's own files.
- Replace or delete a file.
- Select which CV to attach to a job application, if the job workflow supports this.
- View the date uploaded and last updated.

The application must store a reference to the selected CV version used at submission time. Replacing the candidate's current CV later must not silently alter a previously submitted application attachment.

### 6.2 Supported file formats

Initial allowed formats:
- PDF: `.pdf`
- Microsoft Word: `.doc`, `.docx`

Suggested initial maximum size: 5 MB per file, configurable by Admin. Confirm provider limits and operational costs before deployment.

Validation must include:
- Extension allowlist.
- MIME type check.
- File signature / magic-byte validation where feasible.
- Size limit.
- Randomized storage object names.
- Malware scanning or an equivalent controlled quarantine workflow before files become available to recruiters.
- Safe download headers and content disposition.
- No execution or rendering of uploaded active content.

Do not trust a browser-supplied MIME type. Reject mismatches and suspicious files. If malware scanning is not yet available, keep uploads private and unavailable for recruiter access until an approved review process is in place.

### 6.3 Storage and access

- Store candidate documents in a private Supabase Storage bucket or approved private object-storage provider.
- Do not use public buckets for CVs or identity documents.
- Use short-lived signed URLs generated only after server-side authorization.
- Never expose service-role keys or storage secrets to the browser.
- Record upload, replacement, deletion, and authorized access events.
- Apply retention and deletion rules approved by YCS.
- Ensure backups and exports preserve access restrictions.

### 6.4 Resume parsing

Resume parsing may be introduced as an optional assistive feature:
- Extract text and propose profile fields.
- Show extracted values for candidate review.
- Require explicit candidate confirmation before saving.
- Preserve the original file.
- Indicate that extraction may contain errors.
- Do not infer sensitive characteristics.
- Do not use parsed data to make final hiring decisions.

Parsing must be disabled until provider security, data-processing terms, retention, location, and cost have been reviewed.

---

## 7. Candidate document vault

The document vault is separate from the public profile and CV list.

Potential document categories:
- CV / resume.
- Education certificate.
- Employment proof.
- Skill certificate.
- Portfolio / work sample.
- Other recruitment-related document.

Do not request identity or financial documents unless a specific approved process requires them.

Each document record should include:
- Document ID.
- Candidate owner ID.
- Category.
- Display name.
- Private storage key.
- MIME type and file size.
- Upload timestamp.
- Verification state, if applicable.
- Expiry date, if applicable.
- Candidate visibility / sharing setting.
- Retention status.
- Created and updated timestamps.

Candidates must be able to see which documents have been shared for a particular application or recruitment process, where technically applicable.

---

## 8. Profile visibility and consent

### 8.1 Default privacy

Default profile visibility should be **private**. Do not make candidate profiles or CVs publicly searchable by default.

Possible settings:
- Private: visible only to the candidate and specifically authorized YCS personnel.
- Application-only sharing: relevant profile information shared with the employer for an application.
- Recruiter discovery: candidate may opt in to discovery by authorized YCS recruiters for relevant opportunities.

Do not offer a visibility option that the platform cannot technically enforce.

### 8.2 Consent records

Store:
- Consent purpose.
- Policy / notice version.
- Consent state.
- Timestamp.
- Source (web, mobile, admin-assisted).
- Withdrawal timestamp, where applicable.

Separate service-essential notices from optional marketing or messaging consent. A candidate must be able to withdraw optional communication consent without losing access to essential account notices.

### 8.3 Employer and recruiter access

- Employers must not browse the full candidate database by default.
- Employer access must be tied to an authorized vacancy, recruitment request, contract, or approved service workflow.
- Recruiter access must be role-based and purpose-limited.
- Sensitive fields and private documents require separate permissions.
- Record access to private documents and significant profile exports.
- Provide a candidate-facing explanation of when profile information may be shared.
- Admin access must be limited, justified, and auditable.

---

## 9. Jobs, saved jobs, and applications

### 9.1 Job discovery

Candidate job browsing should integrate with the Jobs module and display only approved, published, non-expired jobs.

Useful filters:
- Keyword / job title.
- Industry.
- Location.
- Employment type.
- Work mode.
- Experience level.
- Salary range, only where provided and approved for publication.
- Skills.
- Publication date.

Each job card should show the available information accurately and provide:
- View details.
- Save / unsave.
- Apply, if applications are open.

### 9.2 Saved jobs

Saved jobs are candidate-owned bookmarks, not applications.

Requirements:
- Save and unsave a job.
- Prevent duplicate saved records.
- Display job status changes.
- Clearly mark jobs that have expired or closed.
- Preserve the saved-job history only according to the approved retention policy.

### 9.3 Application history

The Jobs & Recruitment module is the source of truth for applications. Candidate Portal must query authorized application data rather than maintain a parallel application table.

Candidate-facing statuses may include:
- Applied.
- Under Review.
- Shortlisted.
- Interview Scheduled.
- Selected.
- Rejected.
- Withdrawn.

Only show statuses and explanatory messages that are supported by the recruitment workflow. Do not expose internal recruiter notes, confidential employer feedback, or other candidates' information.

Candidate actions:
- View submitted application details.
- View the CV/document version submitted, where permitted.
- Track status and timestamps.
- Withdraw an application if policy and workflow allow.
- Respond to an interview invitation through the supported workflow.
- Contact support about an application.

A withdrawal must be processed by the application domain with an auditable event and any required business rules.

---

## 10. Candidate communication and notifications

### 10.1 Channels

- In-app notifications.
- Transactional email.
- SMS or mobile OTP through an approved provider, if enabled.
- WhatsApp Business messaging only after required consent, approved templates, and provider configuration.
- Push notifications in a future PWA/mobile phase.

### 10.2 Event examples

- Email/mobile verification.
- Profile saved.
- CV upload completed or rejected.
- Application submitted.
- Application status changed.
- Interview scheduled, changed, or cancelled.
- Employer or YCS requests additional information.
- Account security alert.
- Privacy or policy notice.

### 10.3 Notification controls

- Separate essential security/service notifications from optional updates.
- Let candidates manage optional channels and categories.
- Respect opt-outs and consent.
- Keep delivery status and failure records without logging sensitive content.
- Do not expose OTPs, passwords, tokens, or private document URLs in logs.
- Apply resend limits and anti-abuse controls.

---

## 11. Candidate support and account settings

### 11.1 Support

Candidate support should allow:
- Create a support ticket.
- Select a category.
- Enter a description.
- Attach an allowed file, subject to the same secure upload controls.
- View ticket status and replies.
- Receive ticket updates.

Do not encourage candidates to send passwords, OTPs, payment-card details, or unnecessary identity data through support messages.

### 11.2 Account settings

Include:
- Preferred name and language.
- Email/mobile verification status.
- Password change / reset flow.
- Active session management, if supported.
- Optional communication preferences.
- Profile visibility.
- Consent history.
- Privacy request entry point.
- Account closure request.

Security alerts and essential account notices cannot be disabled.

---

## 12. Privacy rights and data lifecycle

Provide clear workflows for:
- View and correct profile information.
- Download a copy of candidate data, subject to identity and authorization checks.
- Request deletion or account closure.
- Withdraw optional consent.
- Report incorrect or unauthorized disclosure.

Deletion requests must be reviewed against applicable legal, contractual, fraud-prevention, and record-retention obligations. Do not promise immediate deletion of records that YCS is legally required to retain. Explain the outcome and applicable retention basis to the candidate.

Data export must:
- Verify the requesting account.
- Include only that candidate's authorized data.
- Use a time-limited secure download.
- Avoid exposing internal notes or third-party data.
- Be logged.

---

## 13. UI and interaction requirements

### 13.1 Design system

Follow the YCS brand system:
- Royal Blue `#101D3A`.
- Royal Gold `#D4AF37`.
- Heritage Ivory `#F5F0E6`.
- Premium, professional, accessible interface.
- Use readable sans-serif body typography and restrained editorial headings.
- Gold should be an accent, not the only means of communicating status.
- Use consistent form controls, cards, tables, badges, dialogs, and empty states.

### 13.2 Responsive behavior

- Mobile-first layouts.
- Sidebar collapses into an accessible navigation drawer or bottom navigation where appropriate.
- Forms use one-column layouts on narrow screens.
- Tables become readable cards or responsive lists.
- Upload controls support mobile file selection.
- Touch targets and focus indicators must be usable.
- Avoid horizontal scrolling for core candidate tasks.

### 13.3 Accessibility

Target progressive WCAG 2.2 AA alignment:
- Keyboard-operable navigation and forms.
- Visible focus states.
- Proper labels and error associations.
- Screen-reader announcements for upload and save status.
- Sufficient contrast.
- Reduced-motion support.
- Accessible dialogs and menus.
- Do not communicate status through color alone.

### 13.4 Multilingual support

Initial languages:
- English.
- Bengali.
- Hindi.

Requirements:
- Use translation keys, not hard-coded UI strings.
- Store candidate language preference.
- Support Bengali and Devanagari fonts.
- Keep dates, numbers, and currency localized.
- Candidate-provided content remains as entered unless the candidate explicitly edits it.
- Legal and consent translations require human review; do not rely solely on machine translation for binding notices.

---

## 14. Suggested routes and page structure

Use Next.js App Router. Exact route names may be adjusted to match the repository's established conventions.

```text
/app
  /(auth)
    /login
    /register/candidate
    /verify-email
    /verify-mobile
    /forgot-password
  /(candidate)
    /candidate
      /page                         # Overview dashboard
      /profile
        /page                       # Profile overview
        /personal
        /education
        /experience
        /skills
        /certifications
        /projects
        /preferences
        /visibility
      /resume
        /page
        /[resumeId]
      /documents
        /page
      /jobs
        /page
        /saved
        /[jobId]
      /applications
        /page
        /[applicationId]
      /notifications
      /messages                     # Only if messaging is enabled
      /support
      /privacy
      /settings
```

Every protected route must enforce authorization on the server. Hiding a navigation link is not an authorization mechanism.

---

## 15. Suggested data model

Use UUID primary keys, UTC timestamps, foreign keys, indexes, and migrations. Follow the existing project-wide schema conventions if already established.

### 15.1 Core tables

**`candidate_profiles`**
- `id`
- `user_id` (unique FK to authenticated user)
- `display_name`
- `date_of_birth` (nullable; only if approved)
- `profile_photo_key` (nullable)
- `current_city`
- `current_state`
- `country_code`
- `preferred_language`
- `experience_level`
- `profile_visibility`
- `profile_completion_score`
- `profile_completion_version`
- `verification_status`
- `created_at`
- `updated_at`

**`candidate_education`**
- `id`, `candidate_id`, `qualification`, `specialization`, `institution`, `board_or_university`, `start_date`, `end_date`, `is_current`, `grade`, timestamps.

**`candidate_experience`**
- `id`, `candidate_id`, `employer_name`, `job_title`, `employment_type`, `industry_id` (nullable), `location`, `start_date`, `end_date`, `is_current`, `description`, timestamps.

**`candidate_skills`**
- `id`, `candidate_id`, `skill_id` (nullable), `skill_name`, `proficiency`, `years_experience`, `source`, timestamps.

**`candidate_languages`**
- `id`, `candidate_id`, `language_code`, `proficiency`, optional speaking/reading/writing levels.

**`candidate_certifications`**
- `id`, `candidate_id`, `name`, `issuer`, `issue_date`, `expiry_date`, `credential_url`, `document_id` (nullable).

**`candidate_projects`**
- `id`, `candidate_id`, `title`, `description`, `role`, `skills`, `portfolio_url`, `document_id` (nullable).

**`candidate_job_preferences`**
- `id`, `candidate_id`, desired titles/categories/industries, employment types, work modes, preferred locations, relocation preference, salary minimum/maximum, pay basis, currency, availability date, notice period, timestamps.

**`candidate_resumes`**
- `id`, `candidate_id`, `title`, `description`, `storage_key`, `original_filename`, `mime_type`, `file_size`, `is_default`, `scan_status`, `created_at`, `updated_at`, `deleted_at`.

**`candidate_documents`**
- `id`, `candidate_id`, `category`, `display_name`, `storage_key`, `original_filename`, `mime_type`, `file_size`, `verification_status`, `sharing_scope`, `expiry_date`, `scan_status`, timestamps, `deleted_at`.

**`candidate_saved_jobs`**
- `id`, `candidate_id`, `job_id`, `created_at`; unique constraint on `(candidate_id, job_id)`.

**`candidate_consents`**
- `id`, `candidate_id`, `purpose`, `policy_version`, `consent_state`, `source`, `granted_at`, `withdrawn_at`, timestamps.

**`candidate_notification_preferences`**
- `id`, `candidate_id`, channel/category preference fields, timestamps.

**`candidate_privacy_requests`**
- `id`, `candidate_id`, `request_type`, `status`, `reason` (optional), `submitted_at`, `reviewed_at`, `resolved_at`, `resolution_note`.

### 15.2 Relationship and source-of-truth rules

- `candidate_profiles.user_id` must reference the authenticated account.
- Candidate-owned child rows must reference `candidate_profiles.id`.
- Applications remain in the Jobs & Recruitment domain.
- Jobs remain in the Jobs domain.
- Employer/company data remains in the Employer domain.
- Store application-specific resume/document references as immutable references or snapshots according to the recruitment module's design.
- Do not duplicate job titles, employer names, or application statuses into candidate-owned tables as a separate source of truth.
- Use soft deletion only where justified by audit or retention requirements; define eventual purge rules.

### 15.3 Indexes and constraints

At minimum:
- Unique index on `candidate_profiles.user_id`.
- Index child tables by `candidate_id`.
- Unique index on `(candidate_id, job_id)` in saved jobs.
- Index resume/document records by candidate and active/deleted state.
- Index consent by candidate, purpose, and timestamp.
- Check constraints for valid date ranges and salary ranges.
- Foreign keys with deliberate delete behavior; do not cascade-delete legally required records unintentionally.

---

## 16. Authorization and Row Level Security

Enable and test Supabase Row Level Security (RLS) for all candidate-owned tables.

### 16.1 Candidate permissions

A candidate may:
- Read and update their own permitted profile fields.
- Create, read, update, and delete their own education, experience, skills, language, certification, project, preference, resume, and document records, subject to retention rules.
- Read and manage their own saved jobs.
- Read only their own application data through the authorized application service/query.
- Read and update their own notification preferences.
- Create and view their own privacy requests and support tickets.

A candidate may not:
- Read another candidate's profile or files.
- Change verification state or internal review fields.
- Approve their own employer/recruiter access.
- Change role, permissions, account status, or audit records.
- Read internal recruiter notes or confidential employer feedback.
- Access another candidate's application or document.

### 16.2 Staff and employer permissions

- Recruiter permissions must be purpose-specific and limited to assigned recruitment work.
- Employer permissions must be scoped to their own organization and authorized vacancies/processes.
- Private document access requires an additional permission and a valid business purpose.
- Admin and Super Admin access must be separated by duties and recorded in audit logs.
- Never rely solely on a client-supplied candidate ID; derive the authenticated user and verify ownership server-side.

### 16.3 RLS implementation checks

- Test policies using real authenticated test users with different roles.
- Test anonymous access is denied.
- Test cross-candidate reads and writes are denied.
- Test storage object policies independently from database policies.
- Ensure service-role access is used only in trusted server environments and never shipped to the client.
- Review every new table and storage bucket before release.

---

## 17. API outline

Use versioned REST endpoints under `/api/v1`. Validate every request with shared schemas (for example, Zod) on the server.

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/candidate/me` | Candidate profile summary |
| `PATCH` | `/candidate/me` | Update permitted basic fields |
| `GET` | `/candidate/profile` | Retrieve profile sections |
| `PUT` | `/candidate/profile/personal` | Save personal/contact details |
| `PUT` | `/candidate/profile/education` | Replace or update education entries |
| `PUT` | `/candidate/profile/experience` | Save experience entries |
| `PUT` | `/candidate/profile/skills` | Save skills and languages |
| `PUT` | `/candidate/profile/preferences` | Save job preferences |
| `GET` | `/candidate/profile/completion` | Return completion checklist and score |
| `GET` | `/candidate/resumes` | List own CV versions |
| `POST` | `/candidate/resumes/upload-url` | Create authorized upload session |
| `POST` | `/candidate/resumes/confirm` | Confirm upload and validate metadata |
| `DELETE` | `/candidate/resumes/:id` | Delete own CV subject to rules |
| `POST` | `/candidate/resumes/:id/set-default` | Set default CV |
| `GET` | `/candidate/documents` | List own documents |
| `POST` | `/candidate/documents/upload-url` | Create secure upload session |
| `GET` | `/candidate/jobs` | Browse approved published jobs |
| `GET` | `/candidate/saved-jobs` | List saved jobs |
| `POST` | `/candidate/saved-jobs` | Save a job |
| `DELETE` | `/candidate/saved-jobs/:jobId` | Unsave a job |
| `GET` | `/candidate/applications` | List own applications from recruitment domain |
| `GET` | `/candidate/applications/:id` | View authorized application details |
| `POST` | `/candidate/applications/:id/withdraw` | Request application withdrawal |
| `GET` | `/candidate/notifications` | List own notifications |
| `PATCH` | `/candidate/notification-preferences` | Update optional preferences |
| `POST` | `/candidate/privacy-requests` | Submit privacy request |

Endpoint details may be consolidated into domain services, but authorization, validation, and audit behavior must remain explicit.

### 17.1 API response conventions

Use a consistent response shape and error model. Example:

```json
{
  "data": {
    "id": "resource-id"
  },
  "meta": {
    "requestId": "request-id"
  }
}
```

Errors should include a stable machine-readable code, a safe user-facing message, and a request ID. Never return stack traces, secrets, private storage keys, or internal database details to the client.

### 17.2 Upload flow

1. Authenticated candidate requests an upload session.
2. Server validates candidate ownership, file category, expected size, and allowed type.
3. Server creates a short-lived, restricted upload URL or equivalent upload authorization.
4. Browser uploads directly to the private quarantine location.
5. Server confirms the object and validates actual metadata.
6. Malware scanning or approved review runs.
7. File becomes available only after passing the configured checks.
8. Candidate receives a safe status notification.
9. Access and state changes are audited.

---

## 18. Frontend component structure

Suggested feature-oriented organization:

```text
src/
  app/
    (candidate)/
      candidate/
        page.tsx
        profile/
        resume/
        documents/
        jobs/
        applications/
        notifications/
        privacy/
        settings/
  features/
    candidate/
      components/
        CandidateSidebar.tsx
        CandidateHeader.tsx
        ProfileCompletionCard.tsx
        VerificationStatusCard.tsx
        CandidateProfileForm.tsx
        EducationEditor.tsx
        ExperienceEditor.tsx
        SkillsEditor.tsx
        JobPreferencesForm.tsx
        ResumeList.tsx
        ResumeUpload.tsx
        DocumentVault.tsx
        SavedJobsList.tsx
        ApplicationTimeline.tsx
      schemas/
        candidate-profile.schema.ts
        education.schema.ts
        experience.schema.ts
        preferences.schema.ts
        resume.schema.ts
      services/
        candidate.api.ts
      hooks/
      types/
  lib/
    auth/
    storage/
    validation/
    audit/
```

Adapt this structure to the existing repository rather than creating duplicate abstractions. Keep domain logic out of presentation components.

---

## 19. Validation and error handling

- Validate all input on the server.
- Normalize email and phone data using established libraries.
- Enforce sensible maximum lengths for text fields.
- Sanitize and safely render candidate-entered text.
- Validate dates, URLs, numeric ranges, and file metadata.
- Use allowlists for enum values.
- Prevent mass assignment: candidates may update only explicitly permitted fields.
- Return field-level validation errors.
- Preserve unsaved form values after recoverable failures.
- Use idempotency for operations where duplicate submission could create duplicate records.
- Apply rate limits to upload sessions, OTP resend, privacy requests, and other abuse-prone endpoints.
- Do not expose whether another candidate account exists through public error messages.

---

## 20. Security and privacy requirements

Minimum controls:
- Server-side session and role checks on every protected operation.
- Supabase RLS on candidate data.
- Private object storage and short-lived signed URLs.
- Secure cookies and appropriate session settings.
- CSRF protection where applicable to the chosen authentication architecture.
- XSS-safe rendering and strict input validation.
- Rate limiting and abuse protection.
- Audit logs for sensitive access and changes.
- Encryption in transit and provider-supported encryption at rest.
- Secret management through environment variables or a managed secret store.
- No secrets in source control.
- No passwords, OTPs, access tokens, or private document URLs in logs.
- Dependency and vulnerability scanning.
- Document retention, deletion, and backup policy.
- Periodic access review.

The privacy notice, consent language, retention schedule, and data-subject workflows must be reviewed by qualified professionals for applicable Indian law and any future operating jurisdiction. This blueprint is not legal advice.

---

## 21. Analytics and operational events

Collect only the events required to operate and improve the service. Examples:
- Candidate registration completed.
- Profile section saved.
- Profile completion updated.
- Resume upload accepted/rejected.
- Job saved/unsaved.
- Application submitted/withdrawn.
- Notification delivery result.
- Privacy request submitted/resolved.

Analytics must not expose candidate contact details, CV contents, identity data, or other unnecessary personal information. Restrict dashboard access by role and aggregate where possible.

---

## 22. Testing strategy

### 22.1 Unit tests

- Profile completion calculation and versioning.
- Date and salary-range validation.
- Education and experience conditional rules.
- Resume file-type and size validation.
- Default-CV selection logic.
- Consent state transitions.
- Notification preference rules.

### 22.2 Integration tests

- Candidate can create and update their own profile.
- Candidate cannot access another candidate's profile.
- Candidate can upload and retrieve their own permitted document.
- Unauthorized users cannot retrieve private storage objects.
- Candidate can save and unsave a job.
- Application history reflects the recruitment domain's current state.
- Candidate cannot change internal application status.
- Consent withdrawal updates optional communication behavior.
- Privacy request is recorded and routed to authorized staff.

### 22.3 End-to-end tests

1. Register a candidate and verify the configured contact method.
2. Complete a profile as a fresher.
3. Complete a profile with education and work experience.
4. Upload a valid PDF CV.
5. Reject an oversized or disallowed file.
6. Set a default CV and create a second CV version.
7. Change profile visibility and verify access behavior.
8. Browse and save an approved job.
9. Submit an application and view its status.
10. Withdraw an application where the workflow allows.
11. Change optional notification preferences.
12. Submit a privacy request.
13. Test the portal at mobile, tablet, and desktop breakpoints.
14. Test English, Bengali, and Hindi UI strings.

### 22.4 Acceptance criteria

The Candidate Portal is ready for MVP acceptance when:

- Candidate registration and protected sign-in work with the configured auth provider.
- Candidate can save partial profile sections without losing data.
- Fresher candidates can complete the relevant profile path.
- Profile completion is transparent and does not act as a hiring score.
- CV and document uploads are private, validated, and access-controlled.
- Candidate can manage multiple CV versions and select a default.
- Candidate can browse published jobs and manage saved jobs.
- Candidate application history reads from the recruitment module's source of truth.
- Cross-candidate access tests pass for database and storage.
- Consent and visibility choices are enforced, not merely displayed.
- Candidate can manage optional notification preferences.
- Privacy/support entry points work and route requests to authorized staff.
- No fabricated job, application, verification, or success data is displayed.
- Core flows are usable by keyboard and on mobile.
- English, Bengali, and Hindi UI support is functional for the implemented scope.
- Critical security defects are resolved before production.

---

## 23. Implementation sequence

Build in small, reviewable increments.

**Phase 1 — Candidate foundation**
- Candidate route group and protected layout.
- Candidate profile table and RLS.
- Dashboard shell and profile overview.
- Personal/contact form.
- Education, experience, skills, and language sections.
- Save, edit, and validation flows.

**Phase 2 — Preferences and completion**
- Job preferences.
- Profile completion checklist and score.
- Profile visibility settings.
- Consent records and UI.

**Phase 3 — CV and documents**
- Private storage bucket.
- Upload session and confirmation APIs.
- File validation and quarantine state.
- CV list, default selection, preview/download/delete.
- Document vault and access audit.

**Phase 4 — Job and application integration**
- Published job discovery.
- Search and filters.
- Saved jobs.
- Application history from recruitment domain.
- Application detail and permitted withdrawal flow.

**Phase 5 — Communication and privacy**
- In-app/email notifications.
- Optional communication preferences.
- Support ticket integration.
- Data export/deletion request workflows.

**Phase 6 — Quality and release**
- RLS and storage-policy test suite.
- Accessibility and responsive QA.
- English/Bengali/Hindi QA.
- Security review and UAT.
- Production readiness approval.

Do not begin the next phase by bypassing unresolved authorization or data-integrity defects from the previous phase.

---

## 24. Environment variables and provider configuration

Use placeholders only in documentation and examples. Never commit real secrets.

Potential server-side variables (names must be aligned with the project's actual provider setup):

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
RESEND_API_KEY=
APP_BASE_URL=
PRIVATE_DOCUMENT_BUCKET=
UPLOAD_MAX_SIZE_BYTES=5242880
```

Rules:
- `SUPABASE_SERVICE_ROLE_KEY` must remain server-only.
- Public environment variables must contain no privileged secrets.
- Configure separate credentials and storage buckets for development, staging, and production.
- Verify current provider quotas, pricing, region, data-processing terms, and security capabilities before production use.
- Do not activate external messaging providers without consent and approved configuration.

---

## 25. Claude Code implementation prompt

Use the following prompt after the repository has been inspected and the project-wide architecture documents are available.

> Implement the YCS Candidate Portal and Candidate Profile module according to `07-candidate-portal-and-profile.md` and the project's master blueprint.
>
> First inspect the existing repository, package manager, Next.js version, App Router structure, Supabase setup, authentication flow, database migrations, design system, shared components, and existing domain modules. Do not replace working architecture or create duplicate abstractions.
>
> Before coding, report:
> 1. Existing relevant files and conventions.
> 2. Missing infrastructure or schema dependencies.
> 3. Proposed implementation plan and file changes.
> 4. Any conflicts between this specification and the existing codebase.
>
> Implement incrementally. Start with the candidate route protection, profile schema/migrations, and RLS policies. Then build profile sections, completion checklist, preferences, private CV/document management, saved jobs, and application-history integration.
>
> Requirements:
> - Use TypeScript and the existing project conventions.
> - Use server-side authorization and validation for every protected operation.
> - Enforce Supabase RLS for candidate-owned records and private storage access.
> - Never trust candidate IDs supplied by the browser without checking ownership.
> - Keep applications and jobs in their existing domain source of truth.
> - Keep CVs and documents private; use short-lived authorized access.
> - Validate file extension, MIME type, signature where feasible, and size.
> - Do not expose service-role keys or secrets to client code.
> - Make profile completion a transparent checklist, never a hiring score.
> - Keep profile visibility private by default.
> - Do not implement automated hiring decisions or opaque candidate ranking.
> - Support English, Bengali, and Hindi through the existing i18n approach.
> - Build responsive, keyboard-accessible interfaces using the established YCS design system.
> - Include loading, empty, error, success, and restricted-account states.
> - Add unit, integration, RLS, storage-access, and end-to-end tests for the acceptance criteria.
>
> Do not fabricate jobs, applications, verification states, statistics, or candidate data. Do not silently enable paid services. If a provider, legal decision, security control, or external integration is unavailable, implement a safe disabled state and document the dependency rather than simulating success.
>
> After implementation, run the project's lint, type-check, test, and build commands. Fix issues introduced by this work. Provide a concise report listing files changed, migrations added, policies implemented, tests run and results, unresolved dependencies, and manual setup steps. Do not claim a test passed unless it was actually executed.

---

## 26. Definition of done

This module is complete only when the candidate can securely manage their profile, CVs, documents, preferences, saved jobs, and application history; when privacy and consent choices are enforced at the data and storage layers; and when the critical workflows pass automated and manual testing.

A visually complete dashboard without server-side authorization, tested RLS, private document access, and accurate application integration is **not** an acceptable implementation.
