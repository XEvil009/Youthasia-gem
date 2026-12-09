# 21 — API Contracts & OpenAPI
## Youthasia Consultancy Services (YCS)

**Document type:** Backend API specification and implementation blueprint  
**Target:** Claude Code  
**Architecture:** Modular monolith, API-first, REST  
**Initial API namespace:** `/api/v1`  
**Primary data store:** Supabase PostgreSQL

---

## 1. Purpose and API design principles

This document defines the API conventions and representative contracts for the YCS platform. It is intended to make frontend, backend, database, integrations, and future mobile clients work against consistent interfaces.

The API is a controlled application boundary. It must not expose database internals, Supabase service credentials, private storage paths, or privileged operations directly to browsers.

### Required principles

1. Use versioned REST endpoints under `/api/v1`.
2. Validate every request on the server using shared schemas (for example, Zod).
3. Authenticate the caller and authorize the requested action on every protected endpoint.
4. Enforce organization, candidate, employer, and role scope server-side.
5. Use consistent response and error formats.
6. Use pagination, filtering, sorting allowlists, and bounded page sizes.
7. Use idempotency for payment creation, webhook processing, and retryable mutations.
8. Use database transactions for multi-record business changes.
9. Never trust client-supplied role, ownership, approval, payment, salary, or access-control fields.
10. Keep API documentation synchronized with actual implementation and tests.

This blueprint is a target contract. Inspect the existing repository and adapt to its conventions rather than creating duplicate endpoints or services.

---

## 2. API architecture

### 2.1 Request path

```text
Browser / PWA / Approved External Client
                 |
                 v
         Next.js Route Handler
                 |
       Authentication & Session
                 |
       Input Validation (Zod)
                 |
        Authorization / RBAC
                 |
         Domain Service Layer
                 |
      Repository / Supabase Client
                 |
          PostgreSQL + RLS
                 |
       Audit / Outbox / Events
                 |
      Response Serializer
```

External providers (email, payment, messaging, calendar) are called from server-side integration adapters. A slow provider request should not hold an open database transaction.

### 2.2 Recommended code structure

Adapt names to the existing repository:

```text
src/
  app/
    api/
      v1/
        auth/
        candidates/
        employers/
        organizations/
        jobs/
        applications/
        interviews/
        staffing/
        employees/
        attendance/
        payroll/
        training/
        partners/
        leads/
        support/
        invoices/
        payments/
        documents/
        notifications/
        admin/
  lib/
    api/
      response.ts
      errors.ts
      pagination.ts
      request-id.ts
    auth/
      require-user.ts
      require-permission.ts
      organization-scope.ts
    validation/
    database/
    integrations/
  modules/
    candidates/
      candidate.service.ts
      candidate.repository.ts
      candidate.schema.ts
      candidate.types.ts
    jobs/
    applications/
    finance/
    ...
```

Keep route handlers thin. Business rules belong in domain services, not duplicated across route files or React components.

---

## 3. Base URL, versioning, and HTTP conventions

### 3.1 Base URL

- Local development: configured local application origin.
- Staging: staging application origin.
- Production: approved YCS domain.
- API base path: `/api/v1`.

Do not hard-code environment URLs in source. Use validated environment configuration.

### 3.2 HTTP methods

| Method | Intended use |
|---|---|
| `GET` | Read a resource or collection; no business mutation |
| `POST` | Create a resource or execute a domain command |
| `PUT` | Replace a resource representation where full replacement is intended |
| `PATCH` | Partial update |
| `DELETE` | Delete/archive only where the domain permits |

Use explicit action endpoints for meaningful state transitions, e.g. `POST /jobs/{jobId}/submit-for-approval`, rather than allowing arbitrary clients to patch `status`.

### 3.3 Status codes

| Code | Meaning |
|---|---|
| `200` | Successful read or mutation with response |
| `201` | Resource created |
| `202` | Accepted for asynchronous processing |
| `204` | Successful operation with no response body |
| `400` | Invalid request syntax or unsupported parameter |
| `401` | Missing or invalid authentication |
| `403` | Authenticated but not authorized |
| `404` | Resource not found or intentionally concealed |
| `409` | Conflict, duplicate, or invalid state transition |
| `413` | Request payload too large |
| `415` | Unsupported media type |
| `422` | Semantically invalid input |
| `429` | Rate limit exceeded |
| `500` | Unexpected server error |
| `502` / `503` | Provider or service temporarily unavailable |

Use `404` for inaccessible resources when revealing existence would create an information leak. Do not use `200` with an error message for failed operations.

---

## 4. Standard request and response format

### 4.1 JSON conventions

- Content type: `application/json; charset=utf-8`.
- Use `camelCase` in API JSON, even if PostgreSQL columns use `snake_case`.
- Use ISO 8601 timestamps with timezone offsets, normally UTC (`Z`).
- Use explicit currency codes, e.g. `{ "amount": "12500.00", "currency": "INR" }`.
- Represent large identifiers as strings.
- Do not serialize `NaN`, `Infinity`, or floating-point money values.

### 4.2 Success response

Single resource:

```json
{
  "data": {
    "id": "uuid",
    "reference": "YCS-JOB-000123",
    "title": "Example role",
    "status": "draft",
    "createdAt": "2026-11-29T10:00:00.000Z"
  },
  "meta": {
    "requestId": "req_example"
  }
}
```

Collection:

```json
{
  "data": [],
  "meta": {
    "requestId": "req_example",
    "pagination": {
      "page": 1,
      "pageSize": 20,
      "totalItems": 0,
      "totalPages": 0,
      "hasNextPage": false,
      "hasPreviousPage": false
    }
  }
}
```

For large datasets, prefer cursor pagination and avoid expensive total counts unless the UI genuinely needs them.

### 4.3 Error response

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The request contains invalid fields.",
    "details": [
      {
        "field": "title",
        "code": "too_small",
        "message": "Title is required."
      }
    ]
  },
  "meta": {
    "requestId": "req_example"
  }
}
```

Error messages must be safe for users. Do not expose SQL, stack traces, environment variables, provider secrets, internal file paths, or raw database errors.

### 4.4 Error code catalogue

Use stable machine-readable codes:

- `UNAUTHENTICATED`
- `FORBIDDEN`
- `NOT_FOUND`
- `VALIDATION_ERROR`
- `CONFLICT`
- `INVALID_STATE_TRANSITION`
- `RATE_LIMITED`
- `IDEMPOTENCY_CONFLICT`
- `VERIFICATION_REQUIRED`
- `APPROVAL_REQUIRED`
- `DOCUMENT_UNAVAILABLE`
- `PAYMENT_FAILED`
- `PROVIDER_UNAVAILABLE`
- `INTERNAL_ERROR`

The human-readable message may change; clients should branch on `code`, not message text.

---

## 5. Authentication and authorization

### 5.1 Authentication

Use Supabase Auth for login, session management, password reset, email verification, and supported identity providers.

The API must:
- Validate the authenticated session on protected routes.
- Resolve the user profile and active account status.
- Reject suspended, closed, or otherwise blocked accounts according to policy.
- Avoid accepting user identity from request body or query parameters.
- Use server-only Supabase service-role credentials for approved administrative operations.
- Never send service-role keys to browser bundles.

### 5.2 Authorization

Use permission-based checks, not scattered hard-coded role-name comparisons.

Example permission codes:

- `candidate.profile.read_own`
- `candidate.profile.update_own`
- `jobs.read_public`
- `jobs.create_for_organization`
- `jobs.submit_for_approval`
- `jobs.approve`
- `applications.read_own`
- `applications.read_organization`
- `applications.update_stage`
- `employees.read_organization`
- `attendance.manage`
- `payroll.prepare`
- `payroll.approve`
- `finance.invoice.read`
- `finance.invoice.issue`
- `finance.payment.refund`
- `admin.users.manage`
- `admin.audit.read`

Authorization decision must consider:
1. Authenticated user.
2. Active role assignment.
3. Permission code.
4. Resource ownership.
5. Organization membership and scope.
6. Record state and workflow rules.
7. Any required approval or verification.

An employer user must not access another employer's candidates, jobs, applications, invoices, or documents. A candidate must not access another candidate's records. A YCS recruiter may access records only within assigned permissions and legitimate business scope.

### 5.3 Example guard pattern

```ts
const actor = await requireAuthenticatedUser(request);

await requirePermission({
  actor,
  permission: "jobs.create_for_organization",
  organizationId
});

const input = createJobSchema.parse(await request.json());

const result = await jobService.createDraft({
  actor,
  organizationId,
  input
});
```

The `organizationId` must be checked against verified membership and permission. Never treat a UUID supplied by the client as proof of access.

---

## 6. Pagination, filtering, and sorting

### 6.1 Offset pagination

For small administrative lists:

`GET /api/v1/jobs?page=1&pageSize=20`

Rules:
- Default page size: 20.
- Maximum page size: 100 (adjust only with measured need).
- Validate page as a positive integer.
- Return pagination metadata when total count is reasonably available.

### 6.2 Cursor pagination

For large or frequently changing lists:

`GET /api/v1/notifications?limit=30&cursor=opaque_cursor`

The cursor should be opaque and validated. Use a stable sort key such as `(created_at, id)` to avoid duplicate/missing rows between pages.

### 6.3 Filters

Use documented allowlisted filters:

`GET /api/v1/jobs?status=published&employmentType=full_time&workMode=hybrid&locationState=WB`

Do not accept arbitrary SQL column names, raw filter expressions, or unvalidated sort clauses.

### 6.4 Search

- Normalize and bound search input length.
- Escape wildcard behavior where appropriate.
- Apply organization and visibility constraints before returning results.
- Use full-text or dedicated search infrastructure only when justified.
- Never expose private candidate data through public search endpoints.

---

## 7. Core endpoint catalogue

The endpoint catalogue below describes intended MVP coverage. Implement only endpoints required by the approved release phase.

### 7.1 Authentication and account

Supabase Auth handles core authentication operations. Application APIs manage profile and onboarding data.

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| `GET` | `/api/v1/me` | Current profile, roles, safe account state | Authenticated |
| `PATCH` | `/api/v1/me` | Update permitted profile fields | Authenticated |
| `GET` | `/api/v1/me/permissions` | Current effective permission summary | Authenticated |
| `POST` | `/api/v1/onboarding/complete` | Complete account onboarding | Authenticated |
| `POST` | `/api/v1/admin/invitations` | Invite internal staff/admin | Admin permission |
| `POST` | `/api/v1/admin/invitations/{id}/revoke` | Revoke invitation | Admin permission |

Do not build a custom password or OTP storage system alongside Supabase Auth.

### 7.2 Candidate profile

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/v1/candidates/me` | Read own candidate profile |
| `PUT` | `/api/v1/candidates/me` | Create/update own profile |
| `PATCH` | `/api/v1/candidates/me/preferences` | Update job preferences |
| `POST` | `/api/v1/candidates/me/educations` | Add education |
| `PATCH` | `/api/v1/candidates/me/educations/{id}` | Update education |
| `DELETE` | `/api/v1/candidates/me/educations/{id}` | Remove permitted education record |
| `POST` | `/api/v1/candidates/me/experiences` | Add experience |
| `POST` | `/api/v1/candidates/me/documents/upload-intent` | Request authorized upload |
| `GET` | `/api/v1/candidates/me/documents` | List own documents |
| `DELETE` | `/api/v1/candidates/me/documents/{id}` | Request removal where allowed |

A candidate must not be able to change verification state, profile ownership, recruiter notes, or moderation fields.

### 7.3 Public jobs and employer job management

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| `GET` | `/api/v1/jobs` | Public published job search | Public |
| `GET` | `/api/v1/jobs/{jobId}` | Read public job detail | Public if published |
| `POST` | `/api/v1/organizations/{orgId}/jobs` | Create draft job | Authorized employer/staff |
| `PATCH` | `/api/v1/organizations/{orgId}/jobs/{jobId}` | Edit draft/paused job | Authorized |
| `POST` | `/api/v1/organizations/{orgId}/jobs/{jobId}/submit-for-approval` | Submit job | Authorized |
| `POST` | `/api/v1/admin/jobs/{jobId}/approve` | Approve job | `jobs.approve` |
| `POST` | `/api/v1/admin/jobs/{jobId}/reject` | Reject job | `jobs.approve` |
| `POST` | `/api/v1/organizations/{orgId}/jobs/{jobId}/pause` | Pause job | Authorized |
| `POST` | `/api/v1/organizations/{orgId}/jobs/{jobId}/close` | Close job | Authorized |

Do not expose an unrestricted `PATCH status` route. The service must validate allowed transitions.

### 7.4 Applications and recruitment

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/v1/jobs/{jobId}/applications` | Submit candidate application |
| `GET` | `/api/v1/candidates/me/applications` | Candidate application history |
| `GET` | `/api/v1/applications/{applicationId}` | Read authorized application |
| `POST` | `/api/v1/applications/{applicationId}/withdraw` | Withdraw own application |
| `POST` | `/api/v1/applications/{applicationId}/stage-transitions` | Advance/reject/shortlist with permission |
| `POST` | `/api/v1/applications/{applicationId}/shortlist` | Add to shortlist |
| `POST` | `/api/v1/applications/{applicationId}/offers` | Create offer draft |
| `POST` | `/api/v1/offers/{offerId}/send` | Send approved offer |
| `POST` | `/api/v1/offers/{offerId}/respond` | Candidate response |

Application creation must be idempotent or protected by a database uniqueness rule. A candidate cannot apply to an unpublished, expired, paused, or closed job.

### 7.5 Interviews

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/v1/applications/{applicationId}/interviews` | Schedule interview |
| `GET` | `/api/v1/interviews` | List authorized interviews |
| `GET` | `/api/v1/interviews/{interviewId}` | Read interview |
| `PATCH` | `/api/v1/interviews/{interviewId}` | Edit permitted schedule fields |
| `POST` | `/api/v1/interviews/{interviewId}/reschedule` | Reschedule |
| `POST` | `/api/v1/interviews/{interviewId}/cancel` | Cancel |
| `POST` | `/api/v1/interviews/{interviewId}/scorecards` | Submit evaluator scorecard |

Timezone must be explicit. Validate start/end order and prevent unauthorized access to confidential feedback.

### 7.6 Employers and organizations

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/v1/organizations` | Create organization enquiry/profile |
| `GET` | `/api/v1/organizations/{orgId}` | Read permitted organization |
| `PATCH` | `/api/v1/organizations/{orgId}` | Update permitted fields |
| `POST` | `/api/v1/organizations/{orgId}/verification-submissions` | Submit verification |
| `GET` | `/api/v1/organizations/{orgId}/members` | List members |
| `POST` | `/api/v1/organizations/{orgId}/invitations` | Invite organization member |
| `PATCH` | `/api/v1/organizations/{orgId}/members/{memberId}` | Update member role/status |

Verification documents and tax identifiers require restricted access.

### 7.7 Staffing and workforce

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/v1/staffing-requests` | Create staffing requirement |
| `GET` | `/api/v1/staffing-requests` | List authorized requests |
| `PATCH` | `/api/v1/staffing-requests/{id}` | Update request |
| `POST` | `/api/v1/staffing-requests/{id}/assignments` | Create deployment assignment |
| `GET` | `/api/v1/employees` | List authorized employees |
| `POST` | `/api/v1/employees` | Create employee record |
| `GET` | `/api/v1/employees/{id}` | Read employee record |
| `PATCH` | `/api/v1/employees/{id}` | Update permitted HR fields |
| `POST` | `/api/v1/attendance` | Record attendance |
| `GET` | `/api/v1/attendance` | Query attendance |
| `POST` | `/api/v1/attendance/{id}/approve` | Approve attendance adjustment |
| `POST` | `/api/v1/timesheets` | Submit timesheet |
| `POST` | `/api/v1/timesheets/{id}/approve` | Approve timesheet |

The API must validate the acting user's scope, employee assignment, work date, site timezone, and approval authority.

### 7.8 HR and payroll

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/v1/hr/leave-requests` | List authorized leave requests |
| `POST` | `/api/v1/hr/leave-requests` | Submit leave request |
| `POST` | `/api/v1/hr/leave-requests/{id}/approve` | Approve leave |
| `POST` | `/api/v1/payroll/runs` | Create payroll preview/run |
| `GET` | `/api/v1/payroll/runs/{id}` | Read authorized run |
| `POST` | `/api/v1/payroll/runs/{id}/calculate` | Calculate draft payroll |
| `POST` | `/api/v1/payroll/runs/{id}/submit-for-approval` | Submit for approval |
| `POST` | `/api/v1/payroll/runs/{id}/approve` | Approve payroll |
| `POST` | `/api/v1/payroll/runs/{id}/lock` | Lock approved run |
| `GET` | `/api/v1/payroll/me/payslips` | Employee's own payslips |

Payroll calculation and locking require strict authorization, audit, transaction handling, and professional review of applicable rules.

### 7.9 Training and partners

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/v1/training/programs` | List published programs |
| `POST` | `/api/v1/training/programs` | Create program |
| `POST` | `/api/v1/training/cohorts/{id}/enrollments` | Enroll learner |
| `GET` | `/api/v1/training/me/enrollments` | Learner's enrollments |
| `POST` | `/api/v1/training/assessments/{id}/results` | Record result |
| `POST` | `/api/v1/partners/applications` | Apply to become partner |
| `GET` | `/api/v1/partners/me` | Read own partner profile |
| `GET` | `/api/v1/partners/me/referrals` | List own referrals |
| `GET` | `/api/v1/partners/me/commissions` | List permitted commission data |

Commission rates, approval, and settlement status must be server-controlled.

### 7.10 CRM, leads, and support

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/v1/leads` | Submit enquiry/lead |
| `GET` | `/api/v1/admin/leads` | Admin lead list |
| `PATCH` | `/api/v1/admin/leads/{id}` | Update lead status/owner |
| `POST` | `/api/v1/admin/leads/{id}/activities` | Add activity |
| `POST` | `/api/v1/support/tickets` | Create support ticket |
| `GET` | `/api/v1/support/tickets` | List own/authorized tickets |
| `GET` | `/api/v1/support/tickets/{id}` | Read ticket |
| `POST` | `/api/v1/support/tickets/{id}/messages` | Add visible message |
| `POST` | `/api/v1/support/tickets/{id}/assign` | Assign ticket |
| `POST` | `/api/v1/support/tickets/{id}/close` | Close ticket |

Internal-only notes must use a separate permission and must never be returned to requester-facing users.

### 7.11 Finance and payments

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/v1/invoices` | List authorized invoices |
| `GET` | `/api/v1/invoices/{id}` | Read invoice |
| `POST` | `/api/v1/invoices` | Create invoice draft |
| `POST` | `/api/v1/invoices/{id}/issue` | Issue invoice |
| `POST` | `/api/v1/payments/checkout-sessions` | Create provider checkout/order |
| `GET` | `/api/v1/payments/{id}` | Read payment state |
| `POST` | `/api/v1/payments/{id}/refund-requests` | Request refund |
| `POST` | `/api/v1/admin/refunds/{id}/approve` | Approve refund |
| `POST` | `/api/v1/webhooks/razorpay` | Receive provider webhook |

The server computes payable amounts from trusted invoice data. Never accept a client-supplied amount as authoritative. Verify provider signatures and deduplicate webhook event IDs.

### 7.12 Documents and notifications

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/v1/documents/upload-intents` | Request secure upload |
| `POST` | `/api/v1/documents/{id}/complete-upload` | Confirm upload and validate metadata |
| `GET` | `/api/v1/documents/{id}/download` | Authorize and issue short-lived download |
| `DELETE` | `/api/v1/documents/{id}` | Request permitted deletion |
| `GET` | `/api/v1/notifications` | List own notifications |
| `POST` | `/api/v1/notifications/{id}/read` | Mark read |
| `POST` | `/api/v1/notifications/read-all` | Mark all read |
| `GET` | `/api/v1/notification-preferences` | Read preferences |
| `PATCH` | `/api/v1/notification-preferences` | Update optional preferences |

A successful upload intent does not mean the file has passed validation or verification.

### 7.13 Admin and governance

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/v1/admin/dashboard` | Admin dashboard summary |
| `GET` | `/api/v1/admin/users` | Search/manage users |
| `POST` | `/api/v1/admin/users/{id}/suspend` | Suspend user |
| `POST` | `/api/v1/admin/users/{id}/restore` | Restore user |
| `GET` | `/api/v1/admin/approvals` | Pending approvals |
| `POST` | `/api/v1/admin/approvals/{id}/decide` | Record approval decision |
| `GET` | `/api/v1/admin/audit-logs` | Search permitted audit events |
| `GET` | `/api/v1/admin/security-incidents` | Incident list |
| `POST` | `/api/v1/admin/exports` | Request controlled data export |

Bulk export, role escalation, financial approval, and access overrides must have additional controls and audit logging.

---

## 8. Representative request and response contracts

### 8.1 Create job draft

`POST /api/v1/organizations/{orgId}/jobs`

Request:

```json
{
  "title": "Customer Support Associate",
  "description": "Role overview and job description.",
  "responsibilities": ["Respond to customer enquiries", "Maintain service records"],
  "industryId": "uuid",
  "employmentType": "full_time",
  "workMode": "on_site",
  "experienceLevel": "entry",
  "location": {
    "city": "Kolkata",
    "stateCode": "WB",
    "countryCode": "IN"
  },
  "vacanciesCount": 4,
  "salary": {
    "min": "18000.00",
    "max": "24000.00",
    "currency": "INR",
    "period": "month"
  },
  "applicationDeadline": "2026-12-31T18:29:59.000Z"
}
```

Server rules:
- Validate organization membership and job-create permission.
- Confirm organization is eligible to post.
- Validate taxonomy values and salary range.
- Create in `draft` state.
- Ignore client attempts to set `approved`, `published`, `createdBy`, or `organizationVerificationStatus`.
- Return `201 Created`.

### 8.2 Submit application

`POST /api/v1/jobs/{jobId}/applications`

Request:

```json
{
  "coverNote": "I would like to be considered for this role.",
  "resumeDocumentId": "uuid",
  "consent": {
    "noticeVersion": "candidate-privacy-v1",
    "accepted": true
  }
}
```

Server rules:
- Authenticate candidate and resolve the candidate profile from the session.
- Confirm job is published, open, and within deadline.
- Confirm resume document belongs to candidate and is permitted for this purpose.
- Record consent evidence and notice version.
- Enforce duplicate-application rule.
- Create application and initial status history in one transaction.
- Create notification outbox event in the same transaction.
- Return application reference and current status.

### 8.3 Stage transition

`POST /api/v1/applications/{applicationId}/stage-transitions`

Request:

```json
{
  "toStatus": "shortlisted",
  "reasonCode": "MEETS_INITIAL_CRITERIA",
  "note": "Proceed to recruiter screening."
}
```

Server rules:
- Confirm caller has application-stage permission for the relevant organization/recruitment assignment.
- Load current state and validate transition against the state machine.
- Prevent candidate users from changing recruiter-controlled stages.
- Write status update and history in one transaction.
- Record actor and timestamp.
- Trigger an outbox event for permitted notifications.

### 8.4 Create checkout session

`POST /api/v1/payments/checkout-sessions`

Request:

```json
{
  "invoiceId": "uuid",
  "returnUrl": "https://approved-ycs-origin.example/payment/return"
}
```

Headers:

```http
Idempotency-Key: 8c9c2e0d-unique-client-operation-key
```

Server rules:
- Resolve invoice and verify caller can pay it.
- Recalculate balance from server-side invoice/payment records.
- Reject zero, overpaid, void, or otherwise ineligible invoices.
- Create provider order using server-held credentials.
- Persist provider order reference and idempotency state.
- Validate return URL against an allowlist; do not permit arbitrary redirect URLs.
- Return only provider checkout data intended for the browser.

### 8.5 Create support ticket

`POST /api/v1/support/tickets`

Request:

```json
{
  "category": "application",
  "subject": "Question about my application",
  "message": "Please provide an update on the application process."
}
```

Server rules:
- Derive requester from authenticated session when signed in.
- Apply spam/rate limits.
- Validate message length and attachment permissions.
- Create ticket and first message transactionally.
- Do not expose internal routing notes.

---

## 9. State machines and controlled transitions

Status changes must be implemented as domain commands. Do not allow arbitrary status assignment through generic update endpoints.

### 9.1 Job lifecycle

```text
draft
  -> pending_approval
      -> approved
          -> published
              -> paused -> published
              -> closed
              -> expired
      -> rejected -> draft (after correction)
```

Only authorized Admin/reviewer roles may approve or reject. Publication may be automatic after approval only if the approved business policy explicitly allows it.

### 9.2 Application lifecycle

```text
applied -> under_review -> shortlisted
                         -> rejected
shortlisted -> interview_scheduled
interview_scheduled -> selected
interview_scheduled -> rejected
selected -> offer_issued
offer_issued -> offer_accepted
offer_issued -> offer_declined
applied/under_review/shortlisted -> withdrawn (candidate request)
```

Define all allowed transitions in a single tested state-machine module. Real workflows may require additional states such as on-hold or assessment-pending; add them through reviewed changes.

### 9.3 Payment lifecycle

```text
created -> pending -> authorized -> captured
                   -> failed
captured -> partially_refunded -> refunded
```

Actual provider states may differ. Map provider events into internal states through a reviewed adapter. Do not treat a browser redirect as proof of payment.

### 9.4 Payroll lifecycle

```text
draft -> calculated -> submitted_for_approval
      -> approved -> locked -> paid
```

A locked run must not be edited in place. Corrections use approved adjustment or reversal workflows.

---

## 10. Idempotency and concurrency

Use an idempotency table or equivalent durable mechanism for important write operations.

Suggested `idempotency_records` fields:
- `id`
- `scope_key` (actor/client + operation)
- `idempotency_key`
- `request_hash`
- `response_status`
- `response_body` (safe, limited)
- `resource_type`, `resource_id`
- `created_at`, `expires_at`

Unique constraint: `(scope_key, idempotency_key)`.

Rules:
- Same key + same request hash: return the stored outcome.
- Same key + different request hash: return `409 IDEMPOTENCY_CONFLICT`.
- Concurrent duplicate requests: only one operation may commit.
- Define retention based on the operation's retry and audit needs.
- Do not store secrets or large sensitive response bodies in idempotency records.

Use optimistic concurrency (`version` integer or `updated_at` precondition) for records that may be edited simultaneously. Return `409 CONFLICT` when the submitted version is stale.

---

## 11. File upload and download API

Recommended flow:

1. Client requests an upload intent.
2. Server authenticates and authorizes document purpose and owner.
3. Server validates file size, allowed type, and upload quota.
4. Server creates a pending document record and short-lived upload URL or approved upload token.
5. Client uploads directly to private storage.
6. Client calls complete-upload.
7. Server verifies object existence, size, MIME/signature where feasible, checksum, and scan status.
8. Document becomes available only after required checks.
9. Download endpoint checks authorization and returns a short-lived signed URL or streams the file.

Do not accept arbitrary bucket names or storage object keys from the client. Do not expose private documents through public buckets. Set safe download headers and prevent unsafe inline rendering of untrusted file types.

---

## 12. Webhooks and external provider callbacks

### 12.1 Inbound webhook rules

For each provider:
- Verify signature using the provider's documented algorithm.
- Verify timestamp/replay constraints where supported.
- Persist provider event ID with a unique constraint.
- Return success quickly after durable receipt.
- Process event asynchronously where possible.
- Make processing idempotent.
- Record safe processing outcomes.
- Never trust a webhook merely because it reaches a public endpoint.

### 12.2 Razorpay webhook

`POST /api/v1/webhooks/razorpay`

- Read the raw request body when required for signature verification.
- Verify the signature before parsing/trusting event data.
- Deduplicate by provider event ID.
- Match payment/order references to the expected invoice and amount.
- Update payment state transactionally.
- Write audit/outbox events.
- Do not mark payment successful from a query parameter or client redirect.

### 12.3 Outbound webhooks

Future external clients may subscribe to approved event types:
- `job.published`
- `application.submitted`
- `application.stage_changed`
- `interview.scheduled`
- `placement.confirmed`
- `invoice.issued`
- `payment.captured`

Outbound webhook system requirements:
- Per-client event subscriptions and scopes.
- HMAC signing with secret rotation.
- Retry with exponential backoff and jitter.
- Delivery history and manual replay controls.
- Dead-letter state after bounded retries.
- Redacted payloads and least-privilege data selection.

Do not expose candidate documents or sensitive fields in general-purpose webhook payloads.

---

## 13. Rate limits and abuse prevention

Apply route-specific limits. Illustrative starting points only; tune after observing legitimate traffic.

| Route category | Example control |
|---|---|
| Login/OTP-related actions | Strict per-IP and per-account limits |
| Public enquiry forms | Per-IP/device limits and bot protection |
| Public job search | Moderate per-IP limit and caching |
| Application submission | Per-user and per-job duplicate protection |
| Document upload | Per-user size/count quotas |
| Admin exports | Strict role, approval, and concurrency limits |
| Payment checkout | Per-user/invoice idempotency and abuse controls |
| Webhooks | Provider verification, deduplication, bounded processing |

Use Cloudflare protections or an approved rate-limit service where appropriate. Avoid permanent account lockouts that enable denial-of-service attacks. Provide safe retry guidance.

---

## 14. OpenAPI 3.1 documentation

Maintain an OpenAPI document in the repository, for example:

`docs/api/openapi.yaml`

It must describe:
- API title, version, servers, tags.
- Authentication schemes.
- Shared success/error schemas.
- Path parameters, query parameters, headers, and request bodies.
- Response status codes and schemas.
- Pagination and filtering conventions.
- Idempotency headers.
- Security requirements per endpoint.
- Webhook signature requirements.
- Deprecated endpoints and migration notes.

The OpenAPI file must be generated from or validated against actual route schemas where practical. Do not document endpoints as implemented until they exist and pass tests.

### 14.1 OpenAPI starter

```yaml
openapi: 3.1.0
info:
  title: Youthasia Consultancy Services API
  version: 1.0.0
  description: Versioned API for the YCS business platform.
servers:
  - url: https://{apiHost}/api/v1
    variables:
      apiHost:
        default: localhost:3000
        description: Approved application host
tags:
  - name: Account
  - name: Candidates
  - name: Jobs
  - name: Applications
  - name: Employers
  - name: Staffing
  - name: HR
  - name: Finance
  - name: Admin
paths:
  /me:
    get:
      tags: [Account]
      summary: Get the authenticated user's profile
      security:
        - bearerAuth: []
      responses:
        "200":
          description: Current user profile
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/MeResponse"
        "401":
          $ref: "#/components/responses/Unauthorized"
  /jobs:
    get:
      tags: [Jobs]
      summary: Search published public jobs
      parameters:
        - in: query
          name: page
          schema:
            type: integer
            minimum: 1
            default: 1
        - in: query
          name: pageSize
          schema:
            type: integer
            minimum: 1
            maximum: 100
            default: 20
        - in: query
          name: search
          schema:
            type: string
            maxLength: 120
      responses:
        "200":
          description: Published jobs
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/JobListResponse"
components:
  securitySchemes:
    bearerAuth:
      type: http
      scheme: bearer
      bearerFormat: JWT
  schemas:
    ApiMeta:
      type: object
      properties:
        requestId:
          type: string
      required: [requestId]
    ApiError:
      type: object
      properties:
        error:
          type: object
          properties:
            code:
              type: string
            message:
              type: string
            details:
              type: array
              items:
                type: object
          required: [code, message]
        meta:
          $ref: "#/components/schemas/ApiMeta"
      required: [error, meta]
    MeResponse:
      type: object
      properties:
        data:
          type: object
          properties:
            id:
              type: string
              format: uuid
            displayName:
              type: string
            accountStatus:
              type: string
            roles:
              type: array
              items:
                type: string
          required: [id, accountStatus, roles]
        meta:
          $ref: "#/components/schemas/ApiMeta"
      required: [data, meta]
    JobListResponse:
      type: object
      properties:
        data:
          type: array
          items:
            type: object
            properties:
              id:
                type: string
                format: uuid
              reference:
                type: string
              title:
                type: string
              location:
                type: object
              employmentType:
                type: string
              publishedAt:
                type: string
                format: date-time
            required: [id, reference, title]
        meta:
          type: object
          properties:
            requestId:
              type: string
            pagination:
              type: object
          required: [requestId]
      required: [data, meta]
  responses:
    Unauthorized:
      description: Authentication is required
      content:
        application/json:
          schema:
            $ref: "#/components/schemas/ApiError"
```

This starter is intentionally partial. Claude Code must expand it from implemented route schemas and ensure the server URL configuration is valid for each environment.

---

## 15. Validation schemas and type safety

Use one canonical validation schema per request/response contract. A practical approach is Zod for runtime validation and inferred TypeScript types.

Example:

```ts
import { z } from "zod";

export const createJobSchema = z.object({
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(30).max(20_000),
  responsibilities: z.array(z.string().trim().min(1).max(1_000)).max(30),
  industryId: z.string().uuid().optional(),
  employmentType: z.enum([
    "permanent",
    "temporary",
    "contract",
    "part_time",
    "full_time",
    "freelance",
    "internship",
    "seasonal"
  ]),
  workMode: z.enum(["on_site", "remote", "hybrid", "field"]),
  vacanciesCount: z.number().int().min(1).max(10_000),
  salary: z.object({
    min: z.string().regex(/^\d+(\.\d{1,2})?$/).optional(),
    max: z.string().regex(/^\d+(\.\d{1,2})?$/).optional(),
    currency: z.literal("INR"),
    period: z.enum(["hour", "day", "month", "year", "project"])
  }).optional()
}).strict().superRefine((value, ctx) => {
  if (value.salary?.min && value.salary?.max) {
    if (Number(value.salary.min) > Number(value.salary.max)) {
      ctx.addIssue({
        code: "custom",
        path: ["salary", "max"],
        message: "Maximum salary must not be below minimum salary."
      });
    }
  }
});

export type CreateJobInput = z.infer<typeof createJobSchema>;
```

For financial comparisons, do not rely on JavaScript floating-point arithmetic. Use decimal-safe libraries or integer minor units, and validate again at the database/service boundary. The sample schema is illustrative; align numeric handling with the chosen money representation.

Use `.strict()` or an equivalent allowlist approach for sensitive mutation schemas so clients cannot smuggle privileged fields into request bodies.

---

## 16. API security checklist

Before release, verify:

- [ ] Every protected route authenticates the caller.
- [ ] Every protected route authorizes the action and resource scope.
- [ ] User and organization ownership are derived/verified server-side.
- [ ] RLS is enabled and tested for client-accessible tables.
- [ ] Service-role secrets remain server-only.
- [ ] Request bodies, query strings, and path IDs are validated.
- [ ] Rate limits protect authentication, public forms, uploads, search, and payments.
- [ ] CORS is restrictive and environment-specific.
- [ ] CSRF protections are appropriate for the chosen cookie/session model.
- [ ] Output serializers omit private fields by default.
- [ ] Logs redact tokens, OTPs, identity numbers, payment data, and private content.
- [ ] Uploads use private storage and short-lived authorized links.
- [ ] Payment webhook signatures are verified.
- [ ] Webhooks are deduplicated and idempotent.
- [ ] State transitions are validated in domain services.
- [ ] High-risk Admin actions are audited and may require dual approval.
- [ ] Errors do not reveal stack traces or database details.
- [ ] Dependency and API security checks run in CI.

---

## 17. Testing strategy

### 17.1 Unit tests

Test:
- Zod request schemas.
- Permission evaluation.
- Organization and resource-scope rules.
- Job/application/payroll/payment state machines.
- Money calculations and rounding.
- Pagination cursor validation.
- Idempotency behavior.

### 17.2 Integration tests

Use a dedicated test database/project:
- Route handler to service to database.
- Foreign-key and unique-constraint behavior.
- Transaction rollback.
- RLS behavior under distinct user identities.
- Storage authorization.
- Webhook signature and deduplication.
- Outbox retry behavior.

### 17.3 End-to-end tests

Core workflows:
1. Candidate registers, completes profile, and uploads a CV.
2. Employer submits organization details for verification.
3. Employer creates a job draft.
4. YCS Admin approves and publishes the job.
5. Candidate applies.
6. Recruiter reviews and schedules an interview.
7. Recruiter records a decision and offer workflow.
8. Staffing request creates a deployment assignment.
9. Authorized staff records attendance.
10. Payroll preview is calculated and approved.
11. Invoice is issued and payment is verified.
12. Candidate/employer can access only their own permitted data.

### 17.4 Negative authorization tests

Explicitly test:
- Candidate A cannot read Candidate B's profile or documents.
- Employer A cannot read Employer B's applications or invoices.
- Partner cannot access unrelated referrals.
- Unverified employer cannot publish jobs.
- Candidate cannot change application stage.
- Ordinary Admin cannot perform Super Admin-only operations.
- Public visitor cannot read unpublished jobs or private documents.
- Browser cannot invoke privileged database operations by changing request payload fields.

---

## 18. Observability and API operations

Every request should have a request/correlation ID. Record:
- Route template, HTTP method, status code, duration.
- Authenticated actor ID only where operationally justified.
- Safe organization scope.
- Error code and provider correlation ID.
- Rate-limit decision and idempotency outcome.

Do not log raw request/response bodies by default. Redact sensitive fields before any diagnostic capture.

Track:
- Request volume and latency percentiles.
- 4xx/5xx rate.
- Database latency and pool saturation.
- Provider errors and webhook processing delay.
- Queue/outbox backlog.
- Payment reconciliation exceptions.
- Upload failures and storage availability.

Set alerts for security-sensitive failures and business-critical processing delays.

---

## 19. API versioning and deprecation

- Keep additive, backward-compatible changes within `/v1` where possible.
- Do not rename/remove response fields without a migration plan.
- For breaking changes, introduce `/v2` or a clearly governed version strategy.
- Mark deprecated operations in OpenAPI.
- Publish a deprecation date and replacement route.
- Monitor usage before removal.
- Maintain compatibility for active mobile/PWA clients where relevant.

Do not create a new API version for every minor feature.

---

## 20. Release and acceptance criteria

An API module is ready for release only when:

1. Route and domain-service responsibilities are separated.
2. Request and response schemas are defined and validated.
3. Authentication and resource-level authorization tests pass.
4. Database constraints and transaction behavior are verified.
5. Error format and HTTP status codes are consistent.
6. Pagination and query limits are implemented.
7. Sensitive output fields are excluded.
8. Idempotency is implemented for applicable operations.
9. Audit and outbox behavior is verified for important mutations.
10. OpenAPI documentation matches actual behavior.
11. Unit, integration, and relevant E2E tests pass.
12. Rate limits and monitoring are configured.
13. Staging UAT is completed.
14. Production release is explicitly approved.

---

## 21. Phased implementation order

### Phase 0 — API audit
- Inspect existing route handlers, server actions, middleware, Supabase clients, validation schemas, and API documentation.
- Map current endpoints to this catalogue.
- Identify duplicated business logic and security gaps.

### Phase 1 — API foundation
- Standard response/error helpers.
- Request ID and structured safe logging.
- Authentication and permission guards.
- Validation conventions.
- Pagination helpers.
- OpenAPI starter and CI validation.

### Phase 2 — Recruitment MVP
- Candidate profile.
- Public jobs.
- Employer job drafts and approval.
- Applications and status transitions.
- Interview scheduling and feedback.

### Phase 3 — Organization and operations
- Employer verification and members.
- Leads, CRM, support.
- Documents and notifications.

### Phase 4 — Workforce and training
- Staffing requests, employees, assignments.
- Attendance, timesheets, HR, payroll.
- Training and partner endpoints.

### Phase 5 — Finance and governance
- Quotes, invoices, checkout, webhooks, refunds.
- Ledger posting interfaces.
- Admin approvals, audit, exports, incidents.

### Phase 6 — Integrations and external API
- Outbound webhooks.
- API client credentials and scopes.
- Usage analytics and developer documentation.
- Additional provider integrations.

---

## 22. Claude Code execution prompt

> Implement the YCS API layer using `21-api-contracts-and-openapi.md` and the other approved project blueprints.
>
> **Start with a read-only audit.** Inspect the repository's Next.js version, route handlers, middleware, Supabase client setup, authentication flow, domain modules, validation library, existing API routes, database schema, RLS policies, and tests. Do not modify files or apply migrations during this audit.
>
> Produce:
> 1. Existing endpoint inventory.
> 2. Existing authentication and authorization flow.
> 3. Existing request/response conventions.
> 4. Existing validation and error handling.
> 5. Existing OpenAPI/documentation state.
> 6. Security and duplication findings.
> 7. A phased implementation plan identifying files to reuse.
>
> Wait for explicit approval before implementation.
>
> After approval, implement only the approved phase. Use `/api/v1`, thin route handlers, domain services, repositories, shared Zod schemas, consistent response/error helpers, and server-side permission/resource-scope checks. Preserve the current repository's sound conventions rather than replacing them unnecessarily.
>
> Never trust client-supplied user IDs, roles, organization ownership, approval states, payroll values, invoice totals, or payment status. Use database constraints and transactions. Add idempotency to applicable operations and an outbox for reliable external notifications. Verify payment provider webhooks using the documented signature procedure.
>
> Keep Supabase service-role credentials server-only. Do not expose private candidate, employee, financial, legal, or identity data in public APIs. Use private storage and short-lived authorized downloads.
>
> Add unit, integration, authorization-negative, and relevant end-to-end tests. Generate or update `docs/api/openapi.yaml` so it matches implemented routes. Do not document unimplemented endpoints as available.
>
> Do not invent legal, tax, payroll, or regulatory requirements. Flag uncertain matters for qualified review. Do not activate international recruitment APIs until country-specific readiness is approved.
>
> At completion, report changed files, endpoints implemented, permissions added, tests actually run and their results, OpenAPI changes, unresolved risks, and the next recommended phase. Never claim a test or deployment succeeded unless it was executed and verified.

---

## 23. Decisions to confirm before production

1. Whether external employer integrations will use OAuth, scoped API keys, or both.
2. Which endpoints are public and which require account verification.
3. Whether employer users can see full candidate contact details before shortlist/consent.
4. Which application status transitions require dual approval.
5. Which Admin roles can approve jobs, payroll, refunds, and exports.
6. Payment provider event mapping and reconciliation procedure.
7. API rate-limit thresholds based on real traffic.
8. Whether external webhook subscriptions are required at launch or deferred.
9. Data export permissions, expiry, and audit requirements.
10. API deprecation and support policy for future mobile clients.

Record approved decisions in repository documentation and tests before encoding them into production behavior.

---

**End of Document 21 — API Contracts & OpenAPI**

The live route handlers, validation schemas, migrations, and passing tests are the implementation source of truth. This document is the target contract and must be updated whenever an approved implementation decision changes it.
