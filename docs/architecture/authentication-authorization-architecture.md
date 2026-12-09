# YCS Authentication & Authorization Architecture

- **Project:** Youthasia Consultancy Services
- **Phase:** 1.2
- **Status:** Approved architecture baseline
- **Approval date:** 2026-12-01
- **Implementation status:** Not implemented
- **Related documents:** 05, 06, 19, 20, 21, 22, 24

---

## 1. Purpose

Define the approved authentication, identity, account lifecycle,
authorization, role, permission, scope, MFA, session and database
security architecture for YCS.

This document translates the approved YCS requirements into an
implementation baseline. It does not replace the 29 source documents.

The original numbered documentation remains authoritative. Where
implementation conventions conflict, approved architecture decisions
must be documented explicitly.

## 2. Approved architectural decisions

### 2.1 Identity provider

- Supabase Auth is the identity provider.
- Application profile data is stored separately from authentication
  credentials.
- Passwords must never be duplicated or stored in plaintext.
- Supabase-managed sessions are used through `@supabase/ssr`.
- The existing Next.js Proxy handles session refresh.

### 2.2 Permission identifiers

Canonical permission format:

`<resource>.<action>`

Examples:

- `profile.read`
- `candidate.update`
- `jobs.publish`
- `payroll.approve`
- `roles.assign`
- `system.settings.manage`

Document 06 is authoritative for permission identifier format.

Document 21 contains illustrative endpoint permission names using
more specific naming conventions. These must be normalized to the
approved Document 06 convention when implemented.

Scope is a separate authorization dimension. It is not embedded
in the permission identifier.

### 2.3 Central role architecture

Document 06 defines the central role system.

Document 19 specialized administrative categories are implemented
as governed permission bundles or role templates within that system.
They do not create a competing role hierarchy.

Admin does not automatically grant unrestricted access.
Super Admin access remains exceptional and tightly controlled.

### 2.4 Cookie architecture

Retain the standard Supabase SSR browser/server client architecture.

The standard browser client requires browser access to its session
cookies. Do not manually force `HttpOnly` on cookies managed by
this architecture.

Production requirements:

- HTTPS.
- Secure cookies.
- Appropriate SameSite policy.
- CSRF protection appropriate to cookie-based sessions.
- Server-side authorization.
- PostgreSQL Row Level Security.

The HttpOnly limitation is documented in:

`docs/decisions/2026-12-01-supabase-ssr-cookie-policy.md`

This is a provider-compatibility deviation, not a claim that the
HttpOnly requirement has been fully satisfied.

---

## 3. Identity architecture

Supabase `auth.users` is the canonical authentication identity.

The application maintains separate business identity and access
records.

The logical model includes:

- `user_profiles`
- User account-type associations
- `organizations`
- Organization memberships
- Roles
- Permissions
- Role-permission associations
- User role assignments
- Account status history
- Verification records
- Security events
- Audit records

The canonical profile naming and identity relationships must
follow Document 20.

Account type is an onboarding classification, not a permission.

A user-selected account type must never directly grant trusted
permissions.

## 4. Account registration policy

External registration is configuration-controlled.

Supported account categories:

- Candidate / Job Seeker
- Employer / Company
- Corporate Client
- Recruitment Partner / Agency
- Training Institution
- International Employer (future activation only)

Candidate registration may be self-service.

Employer, Corporate Client, Partner and Training Institution
accounts require the relevant verification and approval before
privileged business operations are enabled.

Internal accounts are invitation-only:

- YCS Staff / Employee
- Administrator
- Department Manager
- Super Admin

There must be no public staff or administrator registration path.

Internal invitations must:

- Target a specific email, organization and role.
- Use cryptographically secure random tokens.
- Store token hashes where feasible.
- Be single-use and time-limited.
- Validate issuer authority and intended role server-side.
- Be revocable.
- Produce audit events.

The invitee's browser must never be trusted to determine its
own role or permissions.

## 5. Account lifecycle

Account status and verification status are independent.

### Account statuses

- `pending_verification`
- `pending_review`
- `active`
- `restricted`
- `suspended`
- `closed`
- `deleted`

Deletion remains subject to retention and legal requirements.

### Verification statuses

- `not_started`
- `pending`
- `verified`
- `rejected`
- `expired`
- `requires_update`

Verification categories must remain independently trackable,
including email, phone, organization, identity and documents.

Email verification does not constitute employer, partner or
organization approval.

New accounts receive the appropriate restricted or pending status.
Pending accounts receive only minimum onboarding and status access.

Suspended accounts must be denied protected operations.

Status changes must use explicit server-side transition logic.
Generic profile updates must not permit arbitrary status changes.

## 6. Role architecture

The central role registry must support external, internal and
administrative roles.

External role examples:

- `candidate`
- `employer_owner`
- `employer_member`
- `corporate_client_owner`
- `corporate_client_member`
- `partner_owner`
- `partner_member`
- `training_institution_owner`
- `training_institution_member`

Internal role examples:

- `staff_employee`
- `recruiter`
- `senior_recruiter`
- `recruitment_manager`
- `staffing_coordinator`
- `hr_officer`
- `hr_manager`
- `payroll_operator`
- `finance_operator`
- `finance_manager`
- `training_coordinator`
- `support_agent`
- `support_manager`
- `content_author`
- `content_editor`
- `seo_manager`
- `legal_reviewer`
- `department_manager`

Administrative roles:

- `admin`
- `super_admin`

The final role registry and permission matrix must be reconciled
with Documents 06 and 19 before database implementation.

## 7. Permission and scope model

Permissions represent actions.

Scopes represent the records or organizational boundaries within
which those actions are allowed.

Supported scope levels:

- `self`
- `assigned`
- `team`
- `department`
- `branch`
- `organization`
- `all`

A missing scope never means `all`.

The authorization decision considers:

1. Authenticated identity.
2. Account status.
3. Active role assignment.
4. Required permission.
5. Organization membership.
6. Resource ownership.
7. Department, team or branch scope.
8. Verification requirements.
9. Workflow state.
10. Additional approval requirements.

Separate permissions must exist where appropriate for reading,
creating, updating, approving, exporting and deleting.

## 8. Central authorization service

A shared server-side authorization service is required.

Planned conceptual interfaces:

- `getCurrentUser()`
- `getAccountContext()`
- `getActiveMemberships()`
- `hasPermission(permission, context)`
- `authorize(permission, resourceContext)`

These are architectural interfaces, not implemented functions.

Authorization must be enforced in:

- Server-rendered data access.
- Route handlers and APIs.
- Server actions.
- Business service operations.
- Database mutations.
- File uploads and downloads.
- Exports and reports.
- Background jobs.
- Webhook-triggered operations.
- Administrative settings and role changes.

The UI may hide unavailable actions, but UI restrictions are not
a security boundary.

### Deny-by-default

Deny access when:

- Identity cannot be verified.
- Account status blocks the operation.
- Role assignment is missing or inactive.
- Permission is unknown or missing.
- Scope is missing or insufficient.
- Organization membership is invalid.
- Resource ownership cannot be established.
- Workflow state prohibits the operation.
- Authorization evaluation fails.

Authorization failures must fail closed.

## 9. MFA and session security

Mandatory MFA:

- Super Admin.
- Privileged Admin.
- Other internal roles with sensitive permissions, according
  to the final security policy.

Prefer authenticator-app TOTP or stronger provider-supported
methods for privileged users.

MFA lifecycle must cover enrollment, challenge, recovery,
factor replacement, removal and audited recovery.

Session requirements:

- Provider-managed session lifecycle.
- Secure refresh through the Next.js Proxy.
- HTTPS in production.
- Secure cookies and appropriate SameSite policy.
- CSRF protection for cookie-authenticated mutations.
- Session revocation after suspension or compromise.
- Re-authentication for sensitive operations.
- Shorter privileged-session lifetimes where supported.
- No tokens in URLs.
- No secrets in client bundles or logs.

Exact idle and absolute session timeouts remain owner decisions.

## 10. Organization and resource isolation

Organization-scoped operations must verify:

- Active membership or authorized YCS operational access.
- Required permission.
- Appropriate organization scope.
- Resource ownership by the requested organization.
- Valid workflow state.

A UUID supplied by a browser is never proof of authorization.

Candidate, employer, partner, HR, payroll, finance and document
records require appropriate ownership and organizational isolation.

## 11. Database and RLS architecture

RLS must be enabled on every client-accessible table containing
private data.

Policies must explicitly control the required operations:

- SELECT
- INSERT
- UPDATE
- DELETE

Requirements:

- Ownership and organization-membership checks.
- Least-privilege database grants.
- Private schemas for internal data where appropriate.
- No direct browser writes for privileged workflows.
- Server-side service operations for sensitive transitions.
- Protection against recursive or unsafe RLS helper functions.
- Safe search_path handling for privileged database functions.
- Tests using multiple authenticated identities and organizations.

Service-role credentials must remain server-side.

No service-role key may be exposed through `NEXT_PUBLIC_`
variables or browser code.

## 12. API authorization flow

Protected operations follow this sequence:

1. Validate the authenticated session.
2. Resolve trusted account context.
3. Check account status.
4. Resolve permission and scope.
5. Validate request input.
6. Verify resource ownership and workflow state.
7. Execute the authorized business operation.
8. Record required audit events.

Use consistent authentication and authorization error responses.

Do not reveal private resource information through error messages.

## 13. Audit and governance

Audit events must capture appropriate:

- Actor.
- Action.
- Target.
- Timestamp.
- Result.
- Reason.
- Safe contextual metadata.

Audit coverage includes role assignment, privilege changes,
account restrictions, approvals, sensitive data access and
administrative operations.

Never log passwords, OTP values, raw session tokens or
unnecessary private document contents.

High-risk actions require separation of duties where defined
by the approved business approval matrix.

## 14. Security acceptance criteria

Required negative tests include:

- Candidate A cannot access Candidate B's private records.
- Employer A cannot access Employer B's records.
- Partner cannot access unrelated referrals.
- Unverified employer cannot publish jobs.
- Candidate cannot change protected application stages.
- Ordinary Admin cannot perform Super Admin-only operations.
- Missing permission or scope denies access.
- Revoked assignments stop granting access.
- Browser payload manipulation cannot grant permissions.
- RLS enforces isolation independently of frontend behavior.

Test identities must cover anonymous users, candidates,
employers, partners, recruiters, Admin and Super Admin.

## 15. Open owner decisions

The following are not silently decided by this architecture:

- Whether multiple account types may be linked to one user.
- Candidate mobile verification policy.
- Which external registration types are enabled at launch.
- Internal invitation expiry period.
- Exact privileged MFA coverage.
- Idle and absolute session timeouts.
- Reconciliation of internal account states in Documents 05 and 19.
- Dual-approval matrix for high-risk operations.
- Employer visibility of candidate contact information.
- Data retention and deletion policy.
- Paid SMS and external identity-verification providers.
- OAuth provider activation.

These must be resolved before the affected implementation
or production release.

## 16. Implementation boundaries

This approval establishes the architecture baseline only.

It does not authorize:

- Database migrations.
- Authentication UI.
- Registration or login implementation.
- Production authentication configuration changes.
- Service-role client implementation.
- Live SMS or paid integrations.
- Production data creation.

Database schema and migration work requires a separate
reviewed plan and explicit approval.

## 17. Source documentation

This architecture is based on:

- Document 05 — Authentication, Registration & Verification.
- Document 06 — Roles, Permissions & Account Management.
- Document 19 — Admin, Super Admin & Governance.
- Document 20 — Database Schema & ER Diagram.
- Document 21 — API Contracts & OpenAPI.
- Document 22 — Security, Privacy & Trust.
- Document 24 — Infrastructure, Deployment & DevOps.

The 29-document YCS master documentation remains the
primary source of truth.
