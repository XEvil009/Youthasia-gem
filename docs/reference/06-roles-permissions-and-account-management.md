# 06 — Roles, Permissions & Account Management
## Youthasia Consultancy Services (YCS)

**Document type:** Product, governance, and engineering specification  
**Filename:** `06-roles-permissions-and-account-management.md`  
**Status:** Implementation blueprint  
**Applies to:** All YCS public portals, internal workspaces, APIs, data, and administrative operations

---

## 1. Purpose

Define a centralized Role-Based Access Control (RBAC) and account-management system for YCS. Every protected page, API endpoint, server action, database operation, file, and business workflow must enforce permissions consistently.

The system must support different user types and organizational contexts without granting excessive access. Account type, job title, organization membership, verification status, and role are separate concepts and must not be conflated.

### 1.1 MVP objectives

- Centralized roles and permissions.
- Role-based dashboards and navigation.
- Account and organization membership management.
- Permission checks on the server.
- Supabase Row Level Security (RLS) as database defense in depth.
- Invite-only internal user onboarding.
- Admin-controlled activation, restriction, suspension, and closure.
- Department, team, and branch-level access where required.
- Audit logging for privileged changes.
- Least-privilege defaults and separation of duties.
- A safe permission model that can grow into more granular access control later.

### 1.2 Non-goals for MVP

- Arbitrary user-defined permission scripting.
- Full enterprise attribute-based access control (ABAC) engine.
- Multi-tenant SaaS administration for unrelated customers.
- Unrestricted custom role creation by ordinary administrators.
- Automatic privilege assignment based only on account type or email domain.

---

## 2. Core identity and access concepts

Use the following distinct entities:

| Concept | Meaning | Example |
|---|---|---|
| Identity | Authenticated person/account | Supabase Auth user |
| Profile | User's application profile | Name, locale, contact preferences |
| Account type | Business relationship category | Candidate, Employer, Partner |
| Organization | Business entity/workspace | YCS or a client company |
| Membership | User's relationship to an organization | Employer user in Company A |
| Role | Named collection of permissions | Recruiter, HR Manager |
| Permission | Specific allowed action | `jobs.publish` |
| Scope | Data boundary for an action | Own records, assigned team, organization |
| Account status | Whether account access is active | Active, suspended |
| Verification status | Whether a claim has been checked | Email verified, employer approved |

A user may have more than one account type or organization membership if the business rules permit it. A role must always be assigned within a defined scope.

---

## 3. Account types

The YCS platform supports these account types:

1. Candidate / Job Seeker.
2. Employer / Company.
3. Corporate Client.
4. International Employer — future-only until approved.
5. Recruitment Partner / Agency.
6. Training Institution.
7. YCS Staff / Employee.
8. Administrator — including Department Manager and Super Admin.

Account types control onboarding paths and default portal experiences. They do not independently grant business permissions.

---

## 4. Role architecture

Use a controlled set of built-in roles for MVP. Custom roles may be introduced later through a governed permission-management feature.

### 4.1 External roles

- `candidate`
- `employer_owner`
- `employer_member`
- `corporate_client_owner`
- `corporate_client_member`
- `partner_owner`
- `partner_member`
- `training_institution_owner`
- `training_institution_member`

External roles must be scoped to the user's own account or approved organization membership. They must never grant internal YCS administration privileges.

### 4.2 Internal operational roles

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

### 4.3 Administrative roles

- `admin`
- `super_admin`

Admin is not an all-powerful role by default. Super Admin is highly restricted and should be assigned to very few trusted people. Sensitive actions should still use explicit permissions and approval workflows.

### 4.4 Role assignment principles

- One user may hold multiple roles where operationally justified.
- Role assignments must include scope and, where appropriate, expiry.
- Internal roles are assigned only by an authorized administrator.
- External organization roles are assigned by an approved organization owner or authorized YCS administrator, subject to policy.
- Users cannot assign roles to themselves.
- No role is granted because a user changes a profile field.
- Role changes require audit events and, for privileged roles, stronger approval.
- Revoke access promptly when employment, contract, or organization membership ends.

---

## 5. Permission model

Use explicit permission identifiers in the form:

`<resource>.<action>`

Examples:

- `profile.read`
- `profile.update`
- `candidate.read`
- `candidate.update`
- `candidate.search`
- `candidate.export`
- `jobs.create`
- `jobs.update`
- `jobs.submit`
- `jobs.approve`
- `jobs.publish`
- `applications.read`
- `applications.update_status`
- `interviews.schedule`
- `organizations.read`
- `organizations.verify`
- `employees.read`
- `attendance.manage`
- `payroll.calculate`
- `payroll.approve`
- `invoices.create`
- `payments.refund`
- `cms.edit`
- `cms.review`
- `cms.publish`
- `legal.review`
- `users.invite`
- `roles.assign`
- `roles.manage`
- `audit.read`
- `system.settings.manage`

Avoid broad wildcard permissions such as `*` in ordinary roles. Permission names must be centralized constants or generated from a controlled permission registry, not scattered string literals.

### 5.1 Permission dimensions

A permission decision may depend on:

1. Authenticated identity.
2. Account status.
3. Role assignment.
4. Permission.
5. Organization membership.
6. Resource ownership.
7. Department/team/branch scope.
8. Verification status.
9. Workflow state.
10. Additional approval requirements.

For example, `jobs.publish` may require both the permission and an approved job record. `payroll.approve` may require a different user from the person who calculated the payroll batch.

### 5.2 Scope levels

Support these MVP scopes:

- `self` — user's own profile or records.
- `assigned` — records explicitly assigned to the user.
- `team` — records belonging to an authorized team.
- `department` — records belonging to an authorized department.
- `branch` — records belonging to an authorized branch.
- `organization` — records belonging to the user's approved organization.
- `all` — platform-wide access, restricted to specific trusted internal permissions.

Never interpret a missing scope as `all`. Deny by default.

---

## 6. Role-permission matrix

The following is a starting policy matrix. The final permission registry must be granular and implemented in code/database. This table is not a substitute for resource-level authorization.

| Role | Primary access | Scope |
|---|---|---|
| Candidate | Own profile, applications, documents, preferences | Self |
| Employer Owner | Company profile, authorized users, vacancies, applications shared with company, billing | Organization |
| Employer Member | Assigned company vacancies and permitted candidate/application views | Organization/assigned |
| Corporate Client Owner | Corporate service requests, contracts, authorized users, reports | Organization |
| Corporate Client Member | Assigned requests and permitted reports | Organization/assigned |
| Partner Owner | Partner profile, referrals, permitted commission statements | Own partner organization |
| Partner Member | Assigned referrals and partner tasks | Assigned |
| Training Institution Owner | Institution profile, programs, students where approved | Organization |
| Training Institution Member | Assigned programs and student records | Assigned |
| Staff Employee | Internal tasks, announcements, own attendance/profile | Self/assigned |
| Recruiter | Candidate sourcing, assigned vacancies, applications, interviews | Assigned/team |
| Senior Recruiter | Recruitment operations and team review | Team |
| Recruitment Manager | Recruitment workflow, team allocation, recruitment reports | Department/team |
| Staffing Coordinator | Workforce deployment, assignment, attendance coordination | Assigned clients/branches |
| HR Officer | Employee records, onboarding, leave, attendance | Assigned department |
| HR Manager | HR operations and team oversight | Department |
| Payroll Operator | Prepare payroll batches and payslips | Assigned payroll scope |
| Finance Operator | Invoices, receipts, expenses and reconciliation preparation | Assigned finance scope |
| Finance Manager | Finance review and approval within delegated limits | Finance scope |
| Training Coordinator | Training programs, trainers, registrations and assessments | Assigned programs |
| Support Agent | Assigned support tickets | Assigned |
| Support Manager | Ticket queue, assignment and escalation | Support team |
| Content Author | Create and edit own drafts | Own content |
| Content Editor | Edit and review content | CMS scope |
| SEO Manager | SEO metadata, redirects and SEO review | CMS/SEO scope |
| Legal Reviewer | Review legal and policy content/documents | Assigned legal scope |
| Department Manager | Department operations within delegated permissions | Department |
| Admin | Approved administrative functions | Explicitly granted scopes |
| Super Admin | Platform governance and exceptional high-privilege operations | Restricted platform-wide |

Do not implement all permissions by blindly copying this table. Define the exact action list, approval gates, and data scope for each module.

---

## 7. Access-control policy by module

### 7.1 Candidate and recruitment data

- Candidates can read and update their own permitted profile fields.
- Candidates can access only their own applications and private documents.
- Recruiters can access candidates within assigned recruitment scope and approved sourcing purpose.
- Recruitment managers can view team/department records according to scope.
- Employers can view only candidate information shared through authorized applications or approved shortlists.
- Partners must not receive candidate personal data unless a documented, authorized workflow requires it.
- Candidate exports require a dedicated permission and audit event.
- Sensitive identity documents require stricter access than ordinary profile fields.

### 7.2 Jobs and vacancies

- Employers may create and edit their own organization's draft vacancies.
- Only authorized users may submit vacancies for review.
- YCS-approved reviewers may approve/reject jobs.
- Publishing requires explicit `jobs.publish` permission and valid workflow state.
- Recruiters may manage assigned vacancies but cannot bypass employer authorization or publication approval.
- Job deletion/closure must preserve application history.

### 7.3 Employer and corporate records

- Organization owners manage permitted organization profile and membership functions.
- Members receive only the minimum role required.
- YCS verification staff may review organization evidence but cannot automatically grant unrelated finance or admin permissions.
- Cross-organization access is denied unless a specific authorized YCS workflow permits it.

### 7.4 Staffing, HR, and payroll

- Staffing coordinators manage assigned workforce deployments.
- HR officers access employee data required for their assigned HR responsibilities.
- Payroll operators prepare calculations and batches.
- Payroll approval should be separate from payroll preparation for high-risk batches.
- Finance staff access payment and invoice records according to assigned finance scope.
- No user should approve their own sensitive payroll or payment action where separation of duties is required.

### 7.5 CMS and legal

- Authors create drafts.
- Editors review content.
- Publishers require explicit permission.
- Legal reviewers approve designated policy/legal content.
- Legal approval does not automatically grant general CMS publishing rights.
- Regular editors cannot publish sensitive policy changes without required legal approval.

### 7.6 Support and CRM

- Support agents access assigned tickets and the minimum customer details needed.
- Support managers can assign and escalate tickets within their team.
- CRM access is limited to assigned leads/clients or approved team scope.
- Bulk export requires separate permission and audit.

### 7.7 Finance and payments

- Finance operators prepare records.
- Finance managers approve defined operations.
- Refunds, manual adjustments, and financial exports require specific permissions.
- No role should access raw payment credentials or card data.
- Payment provider secrets are server-only and never visible in user management interfaces.

---

## 8. Authorization enforcement architecture

### 8.1 Central authorization service

Implement a shared server-side authorization layer, for example:

- `getCurrentUser()`
- `getAccountContext()`
- `getActiveMemberships()`
- `hasPermission(permission, context)`
- `authorize(permission, resourceContext)`
- `assertResourceScope(user, resource)`
- `requireVerifiedAccount(requirement)`
- `requireMfaForPrivilegedAction()`

Use the repository's naming conventions. These are conceptual interfaces, not mandatory exact names.

### 8.2 Enforcement points

Authorization must be checked at:

- Server-rendered page data access.
- Route handlers/API endpoints.
- Server actions.
- Background jobs and scheduled tasks.
- File upload/download operations.
- Database mutations.
- Export/report generation.
- Webhook-triggered privileged operations.
- Admin settings and role changes.

Hiding a button or route in the frontend is not security.

### 8.3 Deny-by-default

- Unknown permission: deny.
- Missing role assignment: deny.
- Missing scope: deny.
- Inactive/suspended account: deny protected actions.
- Unapproved organization: deny organization privileges requiring approval.
- Invalid workflow state: deny action.
- Failed authorization service: fail closed for protected operations.

Use consistent `401 Unauthorized` and `403 Forbidden` behavior without leaking sensitive resource existence where that would create a privacy risk.

---

## 9. Supabase RLS and database security

Use RLS for every table containing user, organization, recruitment, financial, HR, verification, or other private business data.

Requirements:

- Enable RLS on protected tables.
- Create policies for select/insert/update/delete separately where appropriate.
- Restrict candidate rows to their owner and authorized YCS workflows.
- Restrict organization rows to approved memberships and permitted scope.
- Restrict staff/HR/payroll rows to assigned internal roles and scopes.
- Keep privileged service-role keys server-only.
- Never rely only on frontend filters.
- Avoid broad policies such as “authenticated users can read all rows.”
- Test RLS using multiple users, roles, organizations, and anonymous sessions.
- Review policies whenever schema relationships change.

Use database functions or trusted server-side transactions for sensitive state transitions. Do not expose a generic endpoint that accepts arbitrary role IDs or account statuses from clients.

---

## 10. Organization, department, team, and branch scope

### 10.1 Organization membership

A membership should include:

- User ID.
- Organization ID.
- Membership role or role-assignment reference.
- Membership status.
- Invitation/approval metadata.
- Start and end dates where relevant.
- Inviter/approver.
- Created and updated timestamps.

### 10.2 Internal organization structure

Support basic YCS structure:

- Organization.
- Department.
- Team.
- Branch/location.
- Staff membership.
- Manager relationship.

MVP may provide basic organization/department/team records and assignments. Advanced hierarchy, delegated administration, and dynamic organizational charts can be future enhancements.

### 10.3 Scope resolution

For every request, resolve the target organization/department/team from trusted database relationships. Never trust an organization ID supplied by the browser without checking the current user's membership and scope.

---

## 11. Account management

### 11.1 User directory

Admin users with appropriate permission can:

- Search and filter accounts.
- View basic profile and account type.
- View account and verification status.
- View approved organization memberships.
- View role assignments and scope.
- Invite internal staff.
- Assign or revoke approved roles.
- Restrict, suspend, reactivate, or close accounts.
- Review security and audit history according to permission.

Do not display passwords, OTPs, tokens, or private credentials in the user directory.

### 11.2 Account status actions

Support controlled transitions:

- `pending_verification`
- `pending_review`
- `active`
- `restricted`
- `suspended`
- `closed`
- `deleted` (subject to retention and legal requirements)

Every transition must have:

- Authorized actor.
- Reason code and optional internal note.
- Timestamp.
- Prior and new status.
- User notification where appropriate.
- Audit record.

A generic profile update endpoint must not be able to change account status.

### 11.3 Restriction and suspension

- Restriction may disable selected actions while preserving access to a status/help page.
- Suspension blocks protected access and active sessions as appropriate.
- Admins must provide a reason and choose an allowed duration or review date where applicable.
- Reinstatement requires explicit authorization and an audit event.
- Do not delete business history as a way to suspend an account.

### 11.4 Account closure and deletion

Implement a request/review workflow rather than immediate destructive deletion. Identify legal, financial, employment, and audit retention obligations with qualified professionals. Remove or anonymize personal data only according to the approved retention policy. Preserve records that must lawfully be retained.

---

## 12. Role assignment and privilege escalation

- Only users with `roles.assign` may assign roles within their permitted scope.
- A user cannot assign a role higher than their own delegation ceiling.
- Admin cannot assign Super Admin unless explicitly authorized by the governance policy.
- Super Admin assignment requires a second authorized approval where feasible.
- Role assignment must include a reason for privileged roles.
- Temporary elevated access must have an expiry and be automatically revoked.
- Role revocation should invalidate relevant sessions/claims or force authorization refresh.
- Prevent self-approval of privilege elevation.
- Notify affected users of material access changes.

Maintain a role hierarchy/delegation policy, but do not rely on a simplistic numeric “role level” alone. Permissions and scope must be evaluated explicitly.

---

## 13. Separation of duties and approval controls

Sensitive operations should separate preparation, review, and approval.

Examples:

| Operation | Prepare | Review/approve |
|---|---|---|
| Job publication | Recruiter/editor | Authorized job approver |
| Legal policy publication | Content editor | Legal reviewer + authorized publisher |
| Payroll batch | Payroll operator | Payroll/finance approver |
| Refund | Finance operator | Authorized finance approver |
| Role elevation | Admin requester | Authorized higher-level approver |
| Partner activation | Partner reviewer | Authorized partner manager/admin |
| Employer verification | Verification reviewer | Authorized approver where policy requires |

For MVP, implement separation for high-risk workflows first: role elevation, payroll approval, refunds, legal publication, and privileged account suspension. Expand as business operations mature.

---

## 14. Dashboard and navigation personalization

After login, build navigation from the user's active roles and permissions.

Requirements:

- Candidate sees candidate features.
- Employer sees approved employer features.
- Partner sees approved partner features.
- Staff sees assigned internal workspace.
- Recruiter sees recruitment workspace.
- HR/payroll/finance roles see their respective modules.
- Admin sees only administrative modules they are authorized to access.
- Users with multiple roles can switch workspaces safely.
- Do not expose inaccessible menu items unnecessarily.
- Direct URL and API access must still be denied if permission is missing.

Use server-derived navigation configuration. Client-side cached navigation is for presentation only, not authorization.

---

## 15. Audit logging and access review

Record:

- Role created/updated/assigned/revoked.
- Permission registry changes.
- Scope changes.
- Organization membership changes.
- Account restriction/suspension/reactivation/closure.
- Invitation created/revoked/accepted.
- Sensitive data access/export where policy requires.
- Approval and rejection actions.
- Admin settings changes.
- MFA/security-related privileged events.

Audit entries should include actor, action, target, timestamp, result, reason, and safe contextual metadata. Never log secrets or unnecessary sensitive document contents.

Provide:

- Filterable audit viewer for authorized roles.
- Export with dedicated permission.
- Periodic review of privileged accounts.
- Detection of dormant privileged accounts.
- Access recertification at defined intervals.
- Immediate revocation when staff/contractor access is no longer required.

Audit logs should be append-only from the application perspective. Restrict deletion and modification to a controlled retention process.

---

## 16. Suggested database model

Use UUID primary keys, foreign keys, timestamps, indexes, and migrations.

### Core tables

- `profiles`
- `account_types`
- `user_account_types`
- `organizations`
- `organization_memberships`
- `departments`
- `teams`
- `branches`
- `staff_assignments`
- `roles`
- `permissions`
- `role_permissions`
- `user_role_assignments`
- `role_delegation_rules`
- `resource_scope_assignments`
- `account_status_history`
- `access_approval_requests`
- `access_reviews`
- `audit_logs`

### Suggested role assignment fields

- `id`
- `user_id`
- `role_id`
- `organization_id` (nullable only where a platform-level role is explicitly supported)
- `department_id` (optional)
- `team_id` (optional)
- `branch_id` (optional)
- `scope_type`
- `scope_reference_id` (where applicable)
- `status`
- `valid_from`
- `expires_at`
- `assigned_by`
- `approved_by`
- `reason`
- `created_at`
- `updated_at`

Use constraints to prevent invalid combinations, such as a team-scoped role without a valid team reference. Consider a normalized scope table if polymorphic scope references become difficult to enforce safely.

### Permission registry

Keep a versioned permission registry in application code or a controlled migration/seed process. Database records may support role assignment, but application code must reject unknown permissions and fail closed.

---

## 17. API outline

Use existing conventions under `/api/v1`.

### Current user and membership

- `GET /api/v1/account/me`
- `GET /api/v1/account/roles`
- `GET /api/v1/account/permissions`
- `GET /api/v1/account/workspaces`
- `POST /api/v1/account/workspaces/:id/select`

### User administration

- `GET /api/v1/admin/users`
- `GET /api/v1/admin/users/:id`
- `PATCH /api/v1/admin/users/:id/profile` (safe profile fields only)
- `POST /api/v1/admin/users/:id/restrict`
- `POST /api/v1/admin/users/:id/suspend`
- `POST /api/v1/admin/users/:id/reactivate`
- `POST /api/v1/admin/users/:id/close`

### Roles and permissions

- `GET /api/v1/admin/roles`
- `GET /api/v1/admin/permissions`
- `GET /api/v1/admin/users/:id/role-assignments`
- `POST /api/v1/admin/users/:id/role-assignments`
- `DELETE /api/v1/admin/role-assignments/:id`
- `POST /api/v1/admin/access-approval-requests`
- `POST /api/v1/admin/access-approval-requests/:id/approve`
- `POST /api/v1/admin/access-approval-requests/:id/reject`

### Organization structure

- `GET /api/v1/admin/organizations`
- `POST /api/v1/admin/organizations`
- `GET /api/v1/admin/departments`
- `POST /api/v1/admin/departments`
- `GET /api/v1/admin/teams`
- `POST /api/v1/admin/teams`
- `GET /api/v1/admin/branches`
- `POST /api/v1/admin/branches`

### Audit and access review

- `GET /api/v1/admin/audit-logs`
- `GET /api/v1/admin/access-reviews`
- `POST /api/v1/admin/access-reviews`
- `POST /api/v1/admin/access-reviews/:id/complete`

All endpoints must enforce authorization server-side, validate scope, paginate results, and audit sensitive operations. Do not expose generic unrestricted role mutation endpoints.

---

## 18. Frontend route outline

```text
app/
  (portal)/
    account/
      profile/page.tsx
      security/page.tsx
      workspaces/page.tsx
  admin/
    access/
      page.tsx
      users/page.tsx
      users/[id]/page.tsx
      roles/page.tsx
      permissions/page.tsx
      role-assignments/page.tsx
      approval-requests/page.tsx
      organizations/page.tsx
      departments/page.tsx
      teams/page.tsx
      branches/page.tsx
      audit-logs/page.tsx
      access-reviews/page.tsx
```

Adapt to the existing Next.js route structure. Protect every route and its data loaders independently.

---

## 19. Testing and acceptance criteria

### Role and permission behavior
- Account type alone never grants permissions.
- Unknown permissions are denied.
- Missing scope is denied.
- Users cannot assign roles to themselves.
- Users cannot assign roles beyond their delegation authority.
- Expired or revoked role assignments stop granting access.
- Multiple roles are combined only according to explicit policy.

### Data isolation
- Candidate A cannot read Candidate B's private profile or documents.
- Employer A cannot read Employer B's organization records.
- Employer members cannot access records outside their membership scope.
- Recruiters cannot access unassigned candidate data without an approved workflow.
- Staff cannot read HR/payroll data without the required role and scope.
- Anonymous requests cannot access private data.
- RLS tests pass independently of frontend behavior.

### Account management
- Restrict/suspend/reactivate actions require permission and reason.
- Suspension blocks protected operations.
- Account status history is retained.
- User role changes create audit records.
- Internal invitation and role assignment workflows are protected.

### Sensitive approvals
- Payroll preparation and approval are separated as configured.
- Refunds require the designated approval permission.
- Legal content publication requires legal review.
- Privilege elevation requires the configured approval path.
- A user cannot approve their own high-risk action where prohibited.

### Audit and usability
- Sensitive changes are logged.
- Unauthorized audit access is denied.
- Role-specific navigation is accurate.
- Direct URL access is blocked when permission is absent.
- Account/workspace switching cannot cross organization boundaries.

---

## 20. Implementation sequence

1. Inspect the existing auth, profiles, organizations, database schema, and portal routing.
2. Build a permission registry and document each permission's resource, action, and scope.
3. Design role assignments and scope resolution.
4. Create organization membership, department/team/branch, role, permission, and audit migrations.
5. Implement shared server-side authorization helpers.
6. Add RLS policies and automated cross-user/cross-organization tests.
7. Implement safe user directory and account status workflows.
8. Implement role assignment, delegation ceilings, expiry, and approval for privileged roles.
9. Build role-aware dashboards and workspace switching.
10. Integrate module-specific permissions with jobs, recruitment, staffing, HR, payroll, finance, CMS, legal, support, and partner modules.
11. Add access review and audit viewer.
12. Complete security review and UAT using multiple test identities.
13. Release only after all critical access-control tests pass.

Do not grant broad access temporarily to make development easier. Use explicit development seed roles and test accounts.

---

## 21. Claude Code execution prompt

> You are implementing the Roles, Permissions, and Account Management module for Youthasia Consultancy Services (YCS).
>
> First inspect the existing repository, authentication provider, profile schema, organization model, Supabase RLS policies, portal routes, and existing permission checks. Report the current architecture before modifying it. Do not replace working authentication or data structures without explaining the migration impact.
>
> Follow `06-roles-permissions-and-account-management.md` and the master YCS blueprint. Keep identity, account type, organization membership, role, permission, scope, account status, and verification status as separate concepts.
>
> Implement a centralized, deny-by-default RBAC service. Use explicit resource-action permissions and trusted scope resolution. Do not use account type, client-side state, URL parameters, local storage, or a numeric role hierarchy as the sole basis for authorization.
>
> Enforce authorization in every server page/data loader, API route, server action, background job, file operation, export, and privileged database mutation. Use Supabase RLS as defense in depth. Never expose service-role credentials to the browser. Test policies using multiple users and organizations.
>
> Implement the built-in external, operational, and administrative roles in the specification. Internal roles must be invitation-only. Users cannot assign roles to themselves or assign privileges beyond their delegation authority. Add expiry and revocation support for role assignments. Keep Super Admin assignment rare and approval-controlled.
>
> Implement organization, department, team, and branch scopes. Resolve all scope relationships from trusted database records. Deny cross-organization access by default.
>
> Integrate module permissions for candidate data, recruitment, jobs, employer portals, staffing, HR, payroll, finance, CMS, legal, support, partners, training, and administration. Apply separation of duties for high-risk operations such as payroll approval, refunds, legal publication, and privilege elevation.
>
> Build safe account management for search, status review, restriction, suspension, reactivation, closure requests, role assignments, and audit history. Do not expose credentials, OTPs, tokens, or private document contents.
>
> Work in small, reviewable phases. Before each phase, list files and migrations to change. Add tests for account-type tampering, role escalation, scope isolation, expired roles, suspended accounts, direct URL/API access, RLS, and sensitive approval workflows. Run type checks, lint, tests, and security checks; fix failures.
>
> Do not deploy to production, grant real privileged access, or modify production RLS policies without explicit owner approval. At completion, report implemented permissions, role matrix, migrations, test results, outstanding risks, and exact verification commands.

---

## 22. Decisions requiring owner confirmation

Confirm before production:

- Final built-in role list and job titles.
- Whether external organization owners may invite members at launch.
- Which internal roles may access candidate CVs and identity documents.
- Department/team/branch structure and who manages it.
- Role delegation ceiling for each admin tier.
- Whether Super Admin elevation requires two-person approval.
- Which financial operations require dual approval and transaction thresholds.
- Access-review frequency for privileged roles.
- Audit retention period and export policy.
- Account restriction/suspension notification and appeal process.
- Data access policy for partner and client users.

Until approved, use least-privilege defaults and deny uncertain permissions.

---

## 23. Final implementation principles

1. Identity, account type, membership, role, permission, scope, and verification are distinct.
2. Deny by default.
3. Enforce access on the server and at the database layer.
4. Scope all organization and internal business records.
5. Do not permit self-assignment or uncontrolled privilege escalation.
6. Use separation of duties for sensitive operations.
7. Audit privileged changes and sensitive data access.
8. Revoke access promptly when it is no longer needed.
9. Never expose secrets or private documents through account-management screens.
10. Treat authorization as a platform-wide foundation, not a UI feature.

**End of Document 06.**
