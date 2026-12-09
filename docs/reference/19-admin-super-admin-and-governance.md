# 19 — Admin, Super Admin & Governance
## Youthasia Consultancy Services (YCS)

**Document type:** Product, functional, technical and governance specification  
**Status:** Implementation blueprint  
**Product model:** Internal YCS business platform; not public multi-tenant SaaS at launch  
**Architecture:** Modular monolith, API-first, centralized RBAC, auditable administrative actions  
**Related documents:** Project Overview, Authentication, RBAC, CMS, Candidate Portal, Recruitment, Employer Portal, Staffing, HR & Payroll, Training, Partners, CRM & Support, Finance, Legal & Compliance, Notifications & Integrations, Database Schema, API Contracts, Security & Privacy, Infrastructure, QA, Backup & Incident Response, Roadmap.

---

## 1. Purpose

Build the central Admin and Super Admin governance layer for YCS. It must provide authorized personnel with controlled oversight of users, organizations, recruitment workflows, staffing operations, HR, finance, legal records, content, support, integrations, system configuration, security and business reporting.

The Admin system is a privileged control plane. It must not become an unrestricted backdoor. Every action must be permission-checked on the server, scoped to the relevant organization/department/record, and audited.

Core principles:
- Least privilege and separation of duties.
- Secure-by-default access.
- Human approval for high-impact actions.
- Traceable changes and immutable audit history.
- Controlled configuration and feature rollout.
- Data minimization and privacy protection.
- No silent impersonation or hidden privilege escalation.
- Safe recovery and emergency access procedures.

## 2. Scope and rollout

### 2.1 MVP
- Admin and Super Admin dashboards.
- Invite-only internal staff account creation.
- Role and permission assignment.
- User and organization approval queues.
- Candidate/employer/partner verification oversight.
- Job approval and moderation.
- Basic staffing, HR and support oversight.
- Basic finance and invoice oversight with restricted permissions.
- CMS content approval and publication controls.
- Legal document and compliance workflow oversight.
- Notification and integration administration.
- Audit logs for privileged actions.
- Basic system health and operational alerts.
- Feature flags and configuration management.
- Secure admin settings and session controls.

### 2.2 Progressive capabilities
- Department-level dashboards and delegated administration.
- Advanced approval workflows and multi-step approvals.
- Advanced analytics and custom reports.
- Controlled data export and scheduled reporting.
- Fine-grained policy engine.
- Multi-region and multi-branch governance.
- Advanced risk signals and anomaly detection.
- Release governance and staged feature rollouts.
- Disaster recovery control panel and evidence reports.

### 2.3 Out of scope
- Public self-registration as Admin or internal staff.
- Shared Admin accounts.
- Unlogged database editing through the UI.
- Unrestricted access to all private documents.
- Silent impersonation of users.
- Unreviewed bulk deletion or export.
- Automatic legal, tax or hiring decisions.
- Exposing Super Admin controls to ordinary Admin users.

## 3. Administrative hierarchy

Recommended initial roles:

1. **Super Admin** — platform-wide configuration and exceptional governance.
2. **System Admin** — technical configuration, integrations and operational support within assigned scope.
3. **Business Admin** — business operations and user/workflow administration.
4. **Department Manager** — department-specific oversight and approvals.
5. **HR Admin** — employee, attendance and HR workflows.
6. **Recruitment Admin** — job, application, recruiter and candidate workflow oversight.
7. **Finance Admin** — invoices, payments, expenses and financial reports.
8. **Legal/Compliance Admin** — legal documents, contracts and compliance tasks.
9. **Content Admin/Editor** — CMS, blog, media and content moderation.
10. **Support Admin** — support tickets and customer communications.
11. **Auditor/Read-only Reviewer** — read-only access to specifically assigned records and reports.
12. **Staff User** — internal employee access based on job responsibilities.

These are role templates, not necessarily a fixed hierarchy of trust. A person may receive multiple approved roles, but conflicting duties must be identified and controlled.

## 4. Account provisioning and lifecycle

### 4.1 Invite-only rule
Internal YCS staff and administrative accounts must be created by invitation from an authorized Admin. Public registration must never grant internal roles.

### 4.2 Invitation workflow
1. Authorized Admin opens staff invitation form.
2. Enters business email, name, department, designation and proposed role.
3. System checks domain/identity policy and duplicate account.
4. Approver reviews role and access scope.
5. Invitation is sent through the transactional email service.
6. Invitee verifies the invitation and completes account setup.
7. MFA is configured according to role policy.
8. Account becomes active after required approval.
9. Access and role assignment are recorded in audit history.

Invitation links must be single-use, short-lived and revocable.

### 4.3 Account states
`INVITED`, `PENDING_ACTIVATION`, `ACTIVE`, `SUSPENDED`, `LOCKED`, `DEACTIVATED`, `OFFBOARDED`.

### 4.4 Offboarding
- Disable sessions and refresh tokens.
- Revoke API keys and provider connections owned by the staff member.
- Reassign open tasks, approvals and records.
- Preserve business records and audit history.
- Remove access to private data.
- Review shared credentials and rotate where required.
- Record offboarding reason and approving authority.
- Do not delete records merely because a staff account is deactivated.

## 5. Role-Based Access Control (RBAC)

Use the central RBAC system specified in Document 06. This document defines Admin-specific governance and operational requirements.

### 5.1 Permission format
Use resource-action-scope permissions, for example:
- `users.read.own_department`
- `users.invite.own_department`
- `users.suspend.assigned_scope`
- `roles.assign.limited`
- `jobs.approve.assigned_region`
- `contracts.approve.assigned_department`
- `finance.refund.approve.limited`
- `reports.export.assigned_scope`
- `system.settings.manage`
- `audit.read.restricted`

### 5.2 Scope levels
- Own record.
- Assigned records.
- Own department.
- Assigned branch/region.
- Organization-wide.
- Platform-wide.

A permission without an explicit scope must not silently mean platform-wide access.

### 5.3 Authorization layers
Every protected action must pass:
1. Authentication and session validity.
2. Account status and MFA requirements.
3. Role/permission check.
4. Organization/department/record scope check.
5. Field-level sensitivity check.
6. Workflow state and approval policy check.
7. Audit event creation for privileged action.

Frontend route guards are only a UX layer. The server and database policies must enforce access independently.

## 6. Separation of duties and approval matrix

High-impact actions should require a second authorized person where practical.

| Action | Initiator | Approver |
|---|---|---|
| Invite staff | Department/Admin | Authorized Admin |
| Grant privileged role | Super Admin or delegated role | Separate Super Admin |
| Change payment provider settings | System Admin | Super Admin/owner |
| Approve high-value refund | Finance Admin | Authorized Finance approver |
| Approve legal contract | Legal Officer | Designated legal/business approver |
| Publish legal policy | Legal Editor | Legal approver |
| Export sensitive data | Authorized data owner | Separate approver for high-risk export |
| Delete sensitive records | Data owner/Legal | Authorized reviewer, subject to retention |
| Disable security controls | No ordinary role | Restricted emergency governance |
| Change production feature flags | System Admin | Authorized release approver |

The actual thresholds, monetary limits and role combinations must be configured after YCS management and professional review. Do not invent financial approval limits.

### 6.1 Self-approval restrictions
- A user must not approve their own high-risk request by default.
- Role assignment and privilege escalation require separate approval.
- Refund, legal publication, sensitive export and deletion actions should support dual control.
- Exceptions must require a reason, expiry and audit trail.

## 7. Admin dashboard

### 7.1 Overview widgets
- Total active users by account type.
- Pending user/business verification.
- Pending job approvals.
- Active vacancies and application pipeline.
- Recruitment/interview activity.
- Active workforce and deployment summary.
- Attendance exceptions requiring review.
- Pending invoices and payment status.
- Support ticket backlog.
- Contracts and documents approaching expiry.
- Compliance tasks due/overdue.
- Notification delivery and integration health.
- Security alerts and suspicious activity.
- System uptime/health indicators.

All metrics must be calculated from actual records. Never seed production dashboards with fabricated counts, clients, placements or revenue.

### 7.2 Dashboard personalization
- Role-based default widgets.
- Authorized users can rearrange or hide non-critical widgets.
- Sensitive widgets are permission-gated.
- Date range and branch/department filters.
- Clear data freshness timestamp.
- Empty and error states.
- Export only where explicitly permitted.

## 8. User and organization administration

### 8.1 User management
- Search/filter users.
- View account type, status, verification and last activity.
- Review account requests.
- Approve/reject eligible account types.
- Suspend/reactivate with reason.
- Trigger password reset flow without viewing or setting a user's password.
- Revoke sessions.
- Manage role assignments within scope.
- View user audit history according to permission.
- Handle privacy requests through the Legal module.

Never display passwords, OTPs, authentication secrets or complete payment credentials.

### 8.2 Organization management
- Employer, corporate client, partner and training organization profiles.
- Registration and verification queue.
- Authorized members and role assignments.
- Branch/site management.
- Organization status: pending, active, suspended, rejected, archived.
- Service and contract relationships.
- Organization-level activity/audit overview.

Suspending an organization must not silently delete its records or prevent authorized users from accessing information required for legal, financial or dispute resolution.

## 9. Business workflow administration

Admin screens should provide oversight without duplicating each domain module's business logic.

### 9.1 Recruitment
- Job review and approval.
- Job pause/close/expiry oversight.
- Recruiter assignment.
- Application escalation.
- Interview workflow oversight.
- Candidate complaint/escalation review.
- Placement and replacement record review.

### 9.2 Staffing and workforce
- Staffing request approval.
- Client/site assignment oversight.
- Deployment and roster exceptions.
- Timesheet approval escalation.
- Replacement workflow.
- Workforce status and operational reporting.

### 9.3 HR
- Staff directory and department structure.
- Leave and attendance policy configuration.
- HR document access by permission.
- Employee lifecycle oversight.
- HR announcements and task assignments.

### 9.4 Finance
- Invoice and payment oversight.
- Refund approval workflow.
- Expense approval.
- Reconciliation status.
- Financial report access.
- Role-separated access to bank/tax details.
- No direct editing of ledger entries without controlled adjustment workflow.

### 9.5 Training and partners
- Training program approval and status.
- Trainer and institution verification.
- Partner registration and approval.
- Referral and commission review.
- Dispute/escalation workflow.

### 9.6 Support and CRM
- Ticket assignment and escalation.
- Lead assignment and status oversight.
- Customer communication history within scope.
- Complaint and dispute routing.
- No unrestricted access to unrelated candidate or employee records.

## 10. CMS and content governance

- Content editor creates or updates draft.
- Reviewer checks accuracy, permissions and links.
- Legal review is required for legal pages and regulated claims.
- Authorized publisher schedules or publishes.
- Version history and rollback are maintained.
- Media rights/consent are recorded for client logos, photographs and testimonials.
- No fake testimonials, client logos, statistics or achievements.
- No unsupported claims about placement success, government approval or licensing.
- Expired content can be unpublished or archived with an audit event.

## 11. Legal, compliance and document oversight

Integrate with Document 17 rather than creating a parallel legal database.

Admin capabilities:
- View legal/compliance dashboard within permission.
- Assign document review tasks.
- Monitor contract expiry and signature status.
- Route policy changes for legal approval.
- Review compliance task deadlines.
- Approve deletion requests only where permitted.
- View legal holds and retention status.
- Export audit evidence with authorization.

Legal case notes and privileged communications must remain restricted to designated legal roles. Super Admin access should not automatically imply access to privileged legal content.

## 12. Notifications and integration administration

Integrate with Document 18.

- Manage approved templates and notification rules.
- Inspect delivery status and failure queues.
- Pause/retry permitted notifications.
- Configure providers and connection status.
- Monitor API quotas and cost warnings.
- Rotate/revoke integration credentials.
- Manage webhook subscriptions and health.
- Disable a compromised integration.
- Maintain provider approval and data-processing review evidence.

Secrets must never be displayed in full after initial entry. Show masked identifiers and rotation status only.

## 13. System settings and configuration

### 13.1 Configuration categories
- Organization profile and branches.
- Departments and designations.
- Roles and permissions.
- User registration/account policies.
- Job categories and employment types.
- Industries and custom classifications.
- Recruitment workflow settings.
- Staffing and HR policies.
- Notification templates and channel settings.
- Finance settings and approval rules.
- Legal document categories and retention rules.
- Localization and supported languages.
- SEO and public website settings.
- Integration provider settings.
- Security controls and session policies.
- Feature flags and maintenance mode.

### 13.2 Configuration governance
- Version every important configuration change.
- Require approval for high-risk settings.
- Validate configuration before activation.
- Keep environment-specific settings separate.
- Provide rollback to a prior approved version where safe.
- Never store secrets in ordinary configuration records.
- Record actor, approver, reason and effective timestamp.

### 13.3 Feature flags
Support:
- Global enable/disable.
- Role/organization allowlists.
- Percentage rollout where justified.
- Environment-specific flags.
- Scheduled activation.
- Emergency kill switch.
- Flag owner, reason and expiry/review date.

Do not use feature flags as a substitute for authorization. A hidden UI feature must still be protected server-side.

## 14. Audit logs and administrative activity

### 14.1 Events to audit
- Login, logout and MFA changes.
- Staff invitations and offboarding.
- Role/permission grants and revocations.
- User/organization approval, suspension and reactivation.
- Job and content approval.
- Contract and legal policy approval.
- Financial approvals and adjustments.
- Sensitive record access, export and deletion.
- Integration connection, disconnection and secret rotation.
- System setting and feature-flag changes.
- Emergency access and break-glass use.
- Failed privileged action attempts.

### 14.2 Audit event schema
- Event ID.
- Actor user ID and role snapshot.
- Action and resource type/ID.
- Organization/department scope.
- Timestamp.
- Result: success/denied/failure.
- Reason/approval reference.
- Correlation/request ID.
- Safe before/after diff.
- Source channel and minimal technical metadata.

Do not record passwords, OTPs, tokens, full identity values or private document contents. Store audit events in append-only form with restricted modification/deletion privileges. Consider tamper-evident storage or periodic integrity verification for high-value audit trails.

### 14.3 Audit search
- Filter by actor, action, resource, date, result and organization.
- Restrict search to authorized scope.
- Mask sensitive fields.
- Export only with approval and purpose.
- Record audit-log access and export events.

## 15. Security operations and emergency controls

### 15.1 Security dashboard
- Failed login patterns.
- MFA status for privileged users.
- New device/session alerts where available.
- Suspicious account activity.
- Privilege changes.
- Unusual bulk downloads/exports.
- Provider webhook failures.
- Integration health and credential expiry.
- Backup/restore status.
- Open security incidents.

### 15.2 Emergency controls
- Revoke all sessions for a user.
- Disable a compromised integration.
- Pause outbound messaging.
- Disable risky feature flag.
- Restrict a public form temporarily.
- Place the platform in controlled maintenance mode.
- Initiate incident response workflow.

Emergency actions must be permission-restricted, require a reason, generate high-priority audit events and trigger post-incident review. Do not provide a hidden bypass around authentication or authorization.

### 15.3 Break-glass access
- Limited to named authorized personnel.
- Requires reason and incident/reference ID.
- Time-limited and automatically expires.
- Generates alerts.
- Access is reviewed after use.
- Does not bypass legal holds or privacy restrictions without an approved lawful process.

## 16. Admin UX and navigation

Recommended Admin navigation:
1. Overview
2. Users & Accounts
3. Organizations
4. Roles & Permissions
5. Recruitment
6. Staffing & Workforce
7. HR & Employees
8. Finance
9. Training
10. Partners
11. CRM & Leads
12. Support
13. CMS & Content
14. Legal & Documents
15. Compliance
16. Notifications
17. Integrations
18. Analytics & Reports
19. Security & Audit
20. System Settings
21. Feature Flags
22. Backup & Incidents

Navigation items must be generated from permissions. Hiding a menu item is not a security control; every route and API must independently enforce access.

### UX requirements
- Clear role/scope indicator.
- Search and filters for large tables.
- Bulk actions only for approved safe operations.
- Confirmation for destructive/high-impact actions.
- Preview of affected records before bulk changes.
- Explicit reason field for suspension, rejection, deletion and emergency actions.
- Accessible tables, forms and status announcements.
- Responsive layouts for tablet and desktop.
- No unnecessary exposure of sensitive values.
- Clear success/failure feedback and recovery path.

## 17. Data model

Reconcile with Documents 06 and 20. Do not duplicate existing canonical RBAC tables.

### 17.1 Admin invitations
**`staff_invitations`**
- `id`, `email_normalized`, `full_name`
- `department_id`, `designation_id`
- `requested_role_ids`
- `scope_type`, `scope_reference`
- `status`, `invited_by`, `approved_by`
- `token_hash`, `expires_at`, `accepted_at`
- `created_at`

Store only a hash of invitation token. Never store the raw token.

### 17.2 Approval workflow
**`approval_requests`**
- `id`, `request_type`, `resource_type`, `resource_id`
- `requested_by`, `requested_at`
- `approval_policy_id`, `status`
- `reason`, `organization_id`
- `completed_at`

**`approval_decisions`**
- `id`, `approval_request_id`, `approver_id`
- `decision`, `reason`, `decided_at`
- `approval_stage`, `evidence_reference`

### 17.3 Governance
**`admin_action_events`**
- `id`, `actor_id`, `action`, `resource_type`, `resource_id`
- `scope_type`, `scope_reference`
- `result`, `reason`, `correlation_id`
- `safe_before_snapshot`, `safe_after_snapshot`
- `created_at`

**`configuration_versions`**
- `id`, `config_key`, `version`
- `value_reference`, `status`
- `created_by`, `approved_by`, `effective_at`
- `change_reason`, `created_at`

**`feature_flags`**
- `id`, `flag_key`, `description`
- `enabled`, `environment`
- `targeting_rules`, `owner_id`
- `expires_at`, `updated_by`, `updated_at`

**`feature_flag_events`**
- `id`, `flag_id`, `actor_id`, `action`
- `before_value`, `after_value`, `reason`, `created_at`

### 17.4 Incidents and emergency access
**`security_incidents`**
- `id`, `incident_reference`, `severity`, `category`
- `status`, `reported_by`, `assigned_to`
- `summary`, `opened_at`, `closed_at`
- `resolution_summary`

**`break_glass_sessions`**
- `id`, `user_id`, `reason`, `incident_reference`
- `approved_by`, `started_at`, `expires_at`
- `ended_at`, `reviewed_by`, `reviewed_at`

**`admin_exports`**
- `id`, `requested_by`, `approved_by`
- `export_type`, `scope_reference`, `purpose`
- `status`, `created_at`, `expires_at`
- `downloaded_at`, `deleted_at`

### 17.5 Supporting entities
Reuse existing canonical tables for:
- Users, profiles, roles, permissions and assignments.
- Organizations, departments, branches and memberships.
- Jobs, applications, interviews and placements.
- Employees, staffing assignments and attendance.
- Invoices, payments, refunds and ledger.
- Contracts, documents, policies and compliance tasks.
- Notifications, integrations and webhooks.
- Audit events and backup/incident records.

## 18. API design

Use `/api/v1/admin` for Admin APIs. All actions require server-side permission and scope validation.

### 18.1 Staff and access
- `POST /admin/staff-invitations`
- `GET /admin/staff-invitations`
- `POST /admin/staff-invitations/{id}/approve`
- `POST /admin/staff-invitations/{id}/revoke`
- `POST /admin/users/{id}/suspend`
- `POST /admin/users/{id}/reactivate`
- `POST /admin/users/{id}/revoke-sessions`
- `GET /admin/users/{id}/activity`
- `POST /admin/users/{id}/roles`

### 18.2 Approvals
- `GET /admin/approval-requests`
- `GET /admin/approval-requests/{id}`
- `POST /admin/approval-requests/{id}/approve`
- `POST /admin/approval-requests/{id}/reject`
- `POST /admin/approval-requests/{id}/request-changes`

### 18.3 Governance and configuration
- `GET /admin/configuration`
- `POST /admin/configuration/change-requests`
- `POST /admin/configuration/change-requests/{id}/approve`
- `POST /admin/feature-flags`
- `PATCH /admin/feature-flags/{id}`
- `GET /admin/feature-flags`
- `GET /admin/audit-events`
- `POST /admin/exports`
- `GET /admin/exports/{id}`

### 18.4 Security and incidents
- `GET /admin/security/overview`
- `GET /admin/security/incidents`
- `POST /admin/security/incidents`
- `POST /admin/security/incidents/{id}/assign`
- `POST /admin/security/incidents/{id}/close`
- `POST /admin/security/users/{id}/revoke-sessions`
- `POST /admin/security/integrations/{id}/disable`
- `POST /admin/break-glass-requests`

API requirements:
- Validate every state transition.
- Use idempotency for approval and emergency actions.
- Require explicit reason for high-impact actions.
- Enforce dual control where configured.
- Return safe errors.
- Rate-limit privileged endpoints.
- Record audit events atomically with successful changes where possible.
- Do not accept actor identity or approver identity from request payload as authoritative.

## 19. Analytics and reporting

MVP:
- User/account status summary.
- Organization verification summary.
- Job approval and recruitment pipeline.
- Staffing/workforce overview.
- HR attendance summary.
- Invoice/payment status summary.
- Support backlog.
- Contract/document expiry.
- Compliance task status.
- Notification/integration health.
- Security and audit activity.

Progressive:
- Custom KPI builder.
- Department/branch comparisons.
- Trend analysis.
- Export scheduling.
- Operational forecasts with clear limitations.

Data rules:
- Use actual source-of-truth records.
- Display time range and last refresh.
- Apply row-level and field-level permissions.
- Avoid exposing sensitive data in aggregate reports where re-identification is possible.
- Export requires purpose and permission.
- Never fabricate metrics or imply guaranteed business outcomes.

## 20. Reliability and performance

- Paginate large user, audit and transaction lists.
- Index common filters and sort fields.
- Use asynchronous processing for bulk operations.
- Use queue jobs for mass notifications and report generation.
- Provide cancellation for long-running safe operations.
- Use caching only for non-sensitive, permission-safe summaries.
- Avoid broad database queries from dashboard widgets.
- Apply request timeouts and safe retries.
- Monitor Admin API latency and error rates.
- Ensure Admin availability does not create a single point of failure for all public website functions.

## 21. Testing and acceptance criteria

### 21.1 Unit tests
- Permission and scope resolution.
- Role conflict checks.
- Invitation expiry and one-time acceptance.
- Approval policy and separation-of-duties checks.
- Feature-flag targeting.
- Configuration validation.
- Audit event generation.
- Break-glass expiry.
- Export permission and scope validation.

### 21.2 Integration tests
- Invite → approve → accept → MFA → active staff account.
- Role grant → approval → audit.
- User suspension → sessions revoked.
- Job approval from authorized Admin.
- Legal policy publication requires approval.
- Refund approval requires configured authority.
- Sensitive export requires approval and expires.
- Integration disable action stops outbound calls.
- Emergency access expires and triggers review.
- Configuration rollback restores approved prior version.

### 21.3 Security tests
- Candidate cannot access Admin routes.
- Staff cannot exceed assigned department/branch scope.
- Admin cannot grant Super Admin to self.
- Frontend route hiding does not bypass API checks.
- User cannot forge approver identity.
- Self-approval is blocked for configured high-risk actions.
- Audit events cannot be altered through normal application APIs.
- Secrets are not exposed in settings responses.
- Bulk export is denied without scope and approval.
- Break-glass access expires automatically.
- Cross-organization data access is denied.
- Suspended user sessions are invalidated.

### 21.4 Acceptance criteria
1. Internal accounts are invite-only.
2. Admin dashboard widgets are permission-filtered.
3. All privileged actions are server-authorized.
4. Role and scope assignments are auditable.
5. High-impact workflows support approval policies.
6. User and organization operations preserve historical records.
7. Sensitive data is masked and restricted.
8. Legal/finance/security modules retain their own detailed controls.
9. Feature flags cannot replace authorization.
10. Exports are purpose-bound, scoped and auditable.
11. Emergency actions have expiry and post-review.
12. Admin activity is searchable within authorized scope.
13. Core tests, lint, typecheck and production build pass.

## 22. Phased implementation roadmap

### Phase 1 — Governance foundation
- Admin route group and layout.
- Invite-only staff provisioning.
- Role/scope-aware navigation.
- User and organization queues.
- Central approval request workflow.
- Admin audit event foundation.

### Phase 2 — Business administration
- Recruitment and job approvals.
- Staffing/HR oversight.
- Support/CRM queues.
- Finance read/approval views.
- CMS and legal publication approvals.
- Partner/training administration.

### Phase 3 — System governance
- Integration and notification controls.
- Configuration versioning.
- Feature flags.
- Security dashboard.
- Controlled exports.
- Incident and emergency actions.

### Phase 4 — Advanced governance
- Custom approval policies.
- Advanced analytics.
- Multi-branch delegated administration.
- Tamper-evident audit enhancements.
- Advanced risk monitoring and governance reporting.

## 23. Implementation instructions for Claude Code

Before coding:
1. Inspect the repository and existing RBAC, authentication, organization and domain modules.
2. Identify the canonical role/permission schema and avoid duplication.
3. Map Admin pages to backend permissions and scope.
4. Produce a permission matrix and approval matrix for YCS owner review.
5. Identify high-risk actions and separation-of-duties requirements.
6. Map existing audit, legal, finance, notification and incident services.
7. Define migration and rollout plan.

Implementation order:
1. Implement Admin layout and permission-driven navigation.
2. Implement invite-only staff provisioning.
3. Implement user/organization administration.
4. Implement approval request engine and decision history.
5. Implement Admin dashboard from real data.
6. Add domain-specific workflow oversight.
7. Add configuration versioning and feature flags.
8. Add audit search and controlled export.
9. Add security dashboard and incident actions.
10. Add break-glass workflow with strict expiry and review.
11. Add tests for permissions, scopes and approval policies.
12. Document runbooks and production access procedures.

### Non-negotiable engineering rules
- Never create public Admin registration.
- Never use shared Admin accounts.
- Never rely only on frontend route guards.
- Never allow a user to grant themselves privileged roles.
- Never silently impersonate a user.
- Never bypass audit logging for privileged actions.
- Never expose secrets or unrestricted private documents.
- Never permit unapproved sensitive exports or destructive bulk actions.
- Never let a feature flag override authorization.
- Never allow emergency access to remain permanent.
- Never hardcode approval thresholds without owner approval.
- Never duplicate canonical business data in Admin-specific tables.
- Never seed production with fabricated metrics or accounts.

### Claude Code master prompt

> Implement the YCS Admin, Super Admin & Governance module using this specification and the existing repository. First inspect authentication, RBAC, organizations, users, recruitment, staffing, HR, finance, legal, notifications, integrations, audit and incident modules. Reuse canonical schemas and services; do not create duplicate sources of truth.
>
> Build a permission-driven Admin workspace, invite-only staff provisioning, scoped user and organization administration, approval request engine, role/scope management, real-data dashboards, domain workflow oversight, configuration versioning, feature flags, audit search, controlled exports, security dashboard and incident controls.
>
> Enforce server-side authorization, organization/department scope, field-level restrictions, separation of duties and immutable/append-only audit events. High-impact actions must require explicit reason and configured approval. Prevent self-escalation and self-approval where configured. Never expose secrets, passwords, OTPs or unrestricted private documents. Do not implement silent impersonation or unaudited break-glass access.
>
> Integrate with existing Legal, Finance, HR, Recruitment and Notification modules rather than duplicating their business logic. Use real data only. Add unit, integration, authorization, RLS and end-to-end tests. Run lint, typecheck, tests and production build. Report migrations, permission matrix, approval policies, unresolved owner decisions, operational runbooks and known limitations. Do not claim completion for unimplemented or untested functionality.

## 24. Production readiness checklist

- [ ] Admin and Super Admin roles are explicitly assigned.
- [ ] Internal accounts are invite-only.
- [ ] MFA is enforced for privileged users.
- [ ] Permission and scope matrix is reviewed.
- [ ] Self-approval and role-escalation controls are tested.
- [ ] Admin routes and APIs enforce server-side permissions.
- [ ] Sensitive fields are masked.
- [ ] Audit events cover privileged actions.
- [ ] Audit access/export is itself audited.
- [ ] High-impact actions have approval policies.
- [ ] Feature flags have owners and expiry/review dates.
- [ ] Emergency controls and incident runbooks are tested.
- [ ] Staff offboarding revokes sessions and integrations.
- [ ] Backup and restore procedures are tested.
- [ ] Admin dashboard uses verified live data.
- [ ] YCS owner approves production access and governance policies.

---

**End of Document 19 — Admin, Super Admin & Governance**
