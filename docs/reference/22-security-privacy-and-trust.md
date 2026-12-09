# 22 — Security, Privacy & Trust
## Youthasia Consultancy Services (YCS)

**Document type:** Security architecture, privacy engineering, and trust controls  
**Target:** Claude Code and YCS technical/operations team  
**Platform:** Next.js, Supabase PostgreSQL/Auth/Storage, Cloudflare, approved integrations  
**Initial scope:** India-first recruitment and workforce platform

---

## 1. Purpose and security objectives

This document defines the security and privacy requirements for the YCS website and internal business platform. The system will process candidate profiles, CVs, employer records, recruitment decisions, employee data, payroll information, invoices, contracts, identity/business verification documents, and communications. These records require deliberate access control and secure lifecycle management.

### Security objectives

1. Confidentiality: only authorized users and services can access data.
2. Integrity: business records, approvals, financial data, and audit history cannot be changed without authorization.
3. Availability: critical workflows recover from provider, application, or infrastructure failures.
4. Accountability: important actions are attributable to an authenticated actor and traceable.
5. Privacy: collect only necessary information, explain its purpose, control access, and manage retention.
6. Trust: candidates, employers, employees, partners, and staff receive clear, consistent, and safe platform behavior.

Security must be implemented at database, backend, storage, infrastructure, and operational layers. A polished UI, hidden navigation item, or frontend role check is not a security control.

This document is a technical baseline, not legal advice or a certification. Applicable Indian privacy, employment, recruitment, tax, and other obligations must be reviewed by qualified professionals before production.

---

## 2. Threat model

### 2.1 Protected assets

- Authentication identities and sessions.
- Candidate personal data, CVs, contact information, and applications.
- Employer/company verification records and business documents.
- Employee, attendance, leave, payroll, and payslip records.
- Contracts, invoices, payment references, refunds, and accounting records.
- Private documents and storage objects.
- Admin credentials, privileged actions, service-role keys, API keys, and provider secrets.
- Audit records, backups, exports, and incident evidence.
- Website content, job postings, CMS, and reputation/review records.

### 2.2 Threat actors and failure sources

- Unauthenticated internet users and automated bots.
- Malicious or compromised candidate/employer accounts.
- Insider misuse or accidental staff disclosure.
- Compromised Admin or third-party provider credentials.
- Phishing, credential stuffing, session theft, and social engineering.
- Malicious uploads, malware, unsafe file formats, and content injection.
- Insecure APIs, broken access control, IDOR/BOLA, and privilege escalation.
- Payment fraud, forged webhooks, replay attacks, and duplicate transactions.
- Misconfiguration, exposed secrets, vulnerable dependencies, and unpatched infrastructure.
- Human error, incorrect permissions, accidental exports, or data loss.

### 2.3 Core abuse cases

The system must prevent or detect:
- Candidate A reading Candidate B's profile, application, or documents.
- Employer A accessing Employer B's jobs, applications, invoices, or company documents.
- A candidate changing recruiter-controlled application status.
- An unverified employer publishing a job.
- A normal staff account escalating itself to Admin.
- An attacker guessing document IDs and downloading private files.
- A forged payment callback marking an invoice paid.
- A user changing a request payload to alter invoice totals or payroll results.
- A bulk export exposing more data than the actor is permitted to see.
- An attacker using public forms, login, OTP, or upload endpoints for abuse.

---

## 3. Security architecture and trust boundaries

```text
Internet / User Device
        |
        v
Cloudflare DNS / CDN / WAF / Bot Controls
        |
        v
Next.js Application / API
  |       |        |
  |       |        +--> Approved external providers
  |       |
  |       +--> Authentication and permission checks
  |
  v
Supabase PostgreSQL
  |        |
  |        +--> RLS and database constraints
  |
  +--> Private object storage
  |
  +--> Audit log / Outbox / operational events
```

### Trust boundaries

1. Browser-to-application: treat all client input as untrusted.
2. Application-to-database: use least-privilege database access and enforce RLS where applicable.
3. Application-to-storage: authorize every upload and download.
4. Application-to-provider: authenticate outbound requests and verify inbound callbacks.
5. Admin-to-production: use strong authentication, explicit permissions, and auditable approval.
6. Backup/export boundary: encrypt, restrict, expire, and audit copies of data.

Do not expose database service-role keys or privileged provider credentials to the browser.

---

## 4. Identity and authentication controls

### 4.1 Supabase Auth

Use Supabase Auth as the identity provider. The application profile table stores business profile data, not passwords.

Requirements:
- Secure password-based login where enabled.
- Email verification before sensitive account actions.
- Mobile verification only where the workflow requires it.
- Secure password reset and recovery.
- Session expiry and revocation behavior documented.
- Rate limits and abuse detection for login and verification.
- Account suspension/closure enforced on server routes.
- No custom plaintext OTP storage.

### 4.2 Multi-factor authentication

Progressive policy:
- Mandatory MFA for Super Admin and privileged Admin accounts.
- Strongly recommended or required for finance, payroll, security, and sensitive-document administrators.
- Optional or progressively required for employer/corporate users according to risk.
- Candidate MFA may be optional initially, with stronger protection for sensitive actions.

Use supported authenticator or provider-backed MFA methods. Do not invent a custom cryptographic MFA system. Future passkeys/WebAuthn may be added after compatibility and recovery design are tested.

### 4.3 Password policy

Where password authentication is enabled:
- Require a sufficiently long password/passphrase.
- Block commonly used or compromised passwords where supported.
- Permit password managers and paste.
- Do not force arbitrary periodic password changes without a risk or policy reason.
- Avoid composition rules that make passwords difficult to manage but not meaningfully safer.
- Never log, email, or store plaintext passwords.

### 4.4 Session security

- Use provider-supported secure session handling.
- Protect cookies with `Secure`, `HttpOnly`, and appropriate `SameSite` settings when cookie-based sessions are used.
- Do not put bearer tokens in URLs or local storage without a reviewed architecture.
- Rotate/revoke sessions after credential changes, account suspension, or suspected compromise.
- Provide logout and account-session controls appropriate to provider capabilities.
- Apply shorter privileged-session lifetimes and re-authentication for high-risk actions where supported.
- Protect against CSRF when cookie-based authentication is used.

### 4.5 Account recovery

- Use verified recovery channels.
- Avoid revealing whether an email or mobile number belongs to an account.
- Rate-limit recovery attempts.
- Notify the account owner of significant security changes.
- Provide a documented recovery process for privileged accounts that does not rely on a single person or unverified support request.

---

## 5. Authorization and access control

### 5.1 RBAC plus resource-level authorization

Use role-based permissions with resource ownership and organization scope. A role alone does not grant access to every record in a domain.

Examples:
- Candidate: own profile, own applications, own documents, own notifications.
- Employer member: approved organization data and permitted recruitment records for that organization.
- Partner: own partner profile, referrals, and permitted commission records.
- Recruiter: assigned recruitment records within approved scope.
- HR staff: authorized employee and HR records.
- Payroll staff: payroll preparation scope; approval may be separate.
- Finance staff: permitted billing/payment records; refund/posting may require elevated permission.
- Admin: operational functions explicitly assigned.
- Super Admin: tightly controlled system-wide governance functions.

### 5.2 Least privilege

- Default deny.
- Grant only required actions.
- Separate read, create, update, approve, export, and delete permissions.
- Avoid broad `admin.*` permission for ordinary Admin users.
- Review temporary access and remove it when no longer needed.
- Use separate permissions for sensitive fields and document categories.

### 5.3 Separation of duties

Where practical, separate:
- Job creation from final publication approval.
- Payroll preparation from payroll approval.
- Refund request from refund approval.
- Invoice preparation from posting/issue authorization.
- User role request from role assignment approval.
- Data export request from export approval.
- Security incident response from evidence deletion.

High-risk actions may require two authorized people. Define the exact policy before production.

### 5.4 Organization and record isolation

Every organization-scoped API must verify:
- The actor is an active member or authorized YCS operator.
- The actor has the required permission for the organization.
- The requested resource belongs to that organization.
- The resource state permits the requested action.

Do not rely on UUID unpredictability to prevent IDOR/BOLA. Test cross-organization access explicitly.

---

## 6. Database and Supabase security

### 6.1 Row Level Security

- Enable RLS on every table exposed through client-facing Supabase APIs.
- Use explicit `SELECT`, `INSERT`, `UPDATE`, and `DELETE` policies where needed.
- Prefer no direct browser writes for privileged workflows.
- Use server-side service functions for sensitive state transitions.
- Ensure policies check ownership and organization membership through trusted logic.
- Avoid recursive RLS policy design.
- Test with real authenticated test identities and multiple organizations.

### 6.2 Database grants

- Revoke unnecessary privileges.
- Keep internal tables in a private schema or otherwise inaccessible to client roles.
- Grant only required operations to application roles.
- Do not expose internal audit, payroll calculation, security, or token-related tables.
- Keep Supabase service-role credentials in server-side secrets only.

### 6.3 SQL and query safety

- Use parameterized queries and typed query builders.
- Never concatenate untrusted input into SQL.
- Allowlist sort fields and filter operators.
- Validate dynamic table/column references before use.
- Use transactions for multi-step state changes.
- Apply statement timeouts and bounded query limits to public endpoints.

### 6.4 Database integrity

- Use foreign keys, unique constraints, and check constraints.
- Use immutable or correction-based financial posting.
- Audit privileged mutations.
- Use idempotency for retryable financial/provider operations.
- Do not allow direct client modification of approval, payment, payroll, or verification state.

---

## 7. API and application security

### 7.1 Input validation

Validate:
- Path parameters.
- Query parameters.
- Request bodies.
- File metadata.
- Provider webhook payloads.
- Redirect URLs.
- Rich text and CMS content.

Use strict allowlisted schemas. Reject unknown privileged fields rather than silently accepting them.

### 7.2 Output encoding

- Escape untrusted text in HTML contexts.
- Sanitize allowed rich text using a maintained sanitizer.
- Avoid rendering arbitrary HTML or script.
- Use safe link protocols and `rel` protections for external links.
- Prevent stored, reflected, and DOM-based XSS.
- Avoid unsafe markdown-to-HTML rendering.

### 7.3 CSRF, CORS, and redirects

- Apply CSRF protection appropriate to the session architecture.
- Restrict CORS to approved origins; do not use wildcard origins with credentials.
- Validate `Origin`/`Referer` where appropriate as additional controls, not sole controls.
- Allowlist redirect destinations for login, payment return, and OAuth flows.
- Never accept arbitrary external redirect URLs from users.

### 7.4 Security headers

Configure suitable headers at the application or edge layer:
- Content-Security-Policy (CSP), initially in report-only mode if needed, then enforced after testing.
- `Strict-Transport-Security` after HTTPS is fully configured.
- `X-Content-Type-Options: nosniff`.
- `Referrer-Policy`.
- `Permissions-Policy`.
- Frame protection via CSP `frame-ancestors`.
- Appropriate cache controls for private/account pages.

Do not copy a restrictive CSP blindly; test required scripts, payment checkout, analytics consent, and integrations.

### 7.5 Dependency security

- Keep framework, runtime, and packages supported and patched.
- Commit lockfiles.
- Run dependency vulnerability checks in CI.
- Review new packages and avoid unnecessary dependencies.
- Pin or constrain critical build tooling appropriately.
- Remove abandoned or unused packages.
- Protect the GitHub repository and CI secrets.

### 7.6 Error handling

- Return safe, consistent error codes.
- Never return stack traces, SQL, internal hostnames, secrets, or provider credentials.
- Use a request ID for support and investigation.
- Keep detailed diagnostics in restricted logs with sensitive fields redacted.

---

## 8. File and document security

YCS stores sensitive CVs, identity/business verification records, employee files, contracts, and finance documents. Treat all uploads as untrusted.

### 8.1 Storage design

Use private buckets for:
- Candidate documents.
- Employer verification.
- Employee/HR records.
- Contracts and legal documents.
- Finance and invoices.
- Training records.

Use a public bucket only for approved website assets such as published logos, banners, and blog images.

### 8.2 Upload controls

- Allowlist permitted file types per document purpose.
- Validate extension, MIME type, and file signature where feasible.
- Set maximum file size and per-user quotas.
- Generate random storage object keys; do not use raw user filenames as keys.
- Reject executable or unsupported formats.
- Scan files for malware where supported.
- Store scan status and do not expose a file until required checks pass.
- Protect against archive bombs and oversized content.
- Do not allow a client to choose arbitrary storage buckets or object paths.

### 8.3 Download controls

- Authorize the user against the document owner and purpose.
- Issue short-lived signed URLs or stream files through an authorized backend.
- Avoid permanent public links for private documents.
- Use safe content-disposition and content-type headers.
- Record access events for highly sensitive documents.
- Revoke or expire links where provider capabilities allow.

### 8.4 Document lifecycle

Track:
- Uploaded, pending scan, accepted, rejected, expired, archived, deletion requested.
- Verification reviewer and decision.
- Expiry and renewal dates where relevant.
- Retention category and legal hold.
- Access and download history for sensitive categories.

Do not use a single generic `verified` flag for every document type without a defined review process.

---

## 9. Privacy engineering and data minimization

### 9.1 Data minimization

Collect only information needed for a specific recruitment, employment, verification, finance, support, or legal purpose.

Examples:
- Do not require a candidate to provide identity documents merely to browse public jobs.
- Do not collect date of birth unless a reviewed workflow genuinely requires it.
- Do not expose full candidate contact details to employers before the defined permission/consent stage.
- Do not collect health, biometric, demographic, or other sensitive information without a documented need and qualified review.
- Do not place CV text, identity numbers, or payroll data in analytics events.

### 9.2 Purpose and transparency

For each data category, document:
- What is collected.
- Why it is collected.
- Who can access it.
- Whether it is shared with an employer, client, partner, or provider.
- Whether it is required or optional.
- Retention trigger and deletion/archival approach.
- Applicable notice/consent version.

Use plain-language privacy notices in supported languages. Legal translations should be professionally reviewed.

### 9.3 Consent records

Store:
- Subject/user reference.
- Purpose code.
- Notice version.
- Locale.
- Granted/withdrawn state.
- Timestamp and capture channel.
- Evidence metadata.
- Actor or guardian/representative context only if a legally reviewed workflow requires it.

Do not treat a generic account registration checkbox as consent for every future marketing, partner-sharing, or recruitment purpose.

### 9.4 Candidate visibility

Provide clear profile visibility settings:
- Private to candidate.
- Visible to authorized YCS recruitment staff.
- Shareable with selected employer/client for a specific opportunity or defined purpose.

Record important disclosures or sharing events where appropriate. Do not make candidate profiles globally searchable by default.

### 9.5 Retention and deletion

- Define retention by data category and business purpose.
- Automate review/expiry where practical.
- Support access, correction, export, and deletion requests as legally applicable.
- Preserve records that must be retained for legitimate accounting, contract, dispute, or legal reasons, subject to professional review.
- Use anonymization where deletion of aggregate reporting data is appropriate.
- Apply legal holds when authorized.
- Record request outcome and rationale.

Do not promise unconditional or immediate deletion of records where retention duties or legal holds may apply.

---

## 10. Encryption and secrets management

### 10.1 In transit

- Enforce HTTPS for production.
- Redirect HTTP to HTTPS.
- Use secure TLS configuration at Cloudflare and origin.
- Protect provider callbacks and internal service connections.
- Avoid mixed content.

### 10.2 At rest

- Use provider-supported encryption at rest for database, storage, and backups.
- Restrict encryption key administration.
- Consider application-level encryption for particularly sensitive fields only after designing key rotation, search limitations, recovery, and operational access.
- Do not invent custom encryption algorithms.

### 10.3 Secrets

Store secrets in approved environment/secret management systems:
- Supabase service-role key.
- Database credentials.
- Razorpay secrets.
- Resend API key.
- WhatsApp/provider credentials.
- Webhook signing secrets.
- OAuth client secrets.
- Encryption keys.

Rules:
- Never commit secrets to Git.
- Never expose server secrets through `NEXT_PUBLIC_` variables.
- Keep separate secrets for development, staging, and production.
- Rotate compromised or expired secrets promptly.
- Restrict who can read production secrets.
- Audit access where the platform supports it.
- Avoid sharing production secrets in prompts, screenshots, or support tickets.

### 10.4 Secret scanning

Run repository secret scanning and CI checks. If a secret is committed:
1. Revoke/rotate it immediately.
2. Assess potential access.
3. Review logs and provider activity.
4. Remove it from current code and history where appropriate.
5. Record and investigate the incident.

Deleting a secret from the latest commit does not make a previously exposed credential safe.

---

## 11. Payment, finance, and payroll security

### 11.1 Payment security

- Use an approved payment provider checkout.
- Do not store raw card numbers, CVV, or card credentials.
- Calculate invoice balances server-side.
- Verify payment signatures and webhook authenticity.
- Deduplicate provider event IDs.
- Use idempotency keys.
- Reconcile provider records against internal payments.
- Restrict refund requests and approvals.
- Keep payment and ledger history auditable.

### 11.2 Financial integrity

- Do not permit client-supplied invoice totals or tax amounts to become authoritative.
- Use decimal-safe arithmetic.
- Use transactionally consistent ledger posting.
- Keep posted journal entries immutable; use reversal/correction workflows.
- Separate finance preparation, approval, and posting permissions.
- Audit invoice issue, refund, settlement, and export events.

### 11.3 Payroll privacy

Payroll and employee compensation data require restricted access:
- HR users see only fields needed for their role.
- Payroll preparers and approvers have separate permissions where practical.
- Employees see only their own payslips and permitted payroll summaries.
- Employer/client users do not automatically gain access to YCS internal payroll data.
- Exports require authorization, expiry, and audit.
- Do not send detailed payslip information in ordinary email notifications; use secure account access.

Applicable payroll and tax rules must be reviewed by qualified Indian professionals.

---

## 12. Admin and privileged access security

### 12.1 Admin account controls

- Invite-only internal staff/Admin accounts.
- Mandatory MFA for privileged accounts.
- Strong account recovery and session controls.
- No shared Admin accounts.
- Individual identities for audit attribution.
- Restrict access to production from approved devices/network controls where feasible.
- Review privileged accounts periodically.
- Remove access promptly after role or employment changes.

### 12.2 High-risk operations

Require explicit permission, reason capture, and audit for:
- Role escalation.
- User suspension/restoration.
- Organization verification decisions.
- Job approval/rejection.
- Payroll approval/locking.
- Invoice issue and financial posting.
- Refund approval.
- Sensitive document access override.
- Bulk data export.
- Feature flag changes affecting security.
- Production configuration changes.
- Emergency/break-glass access.

### 12.3 Break-glass access

If emergency access is supported:
- Require a named individual and reason.
- Restrict duration and scope.
- Notify security/management where appropriate.
- Log every action.
- Review after use.
- Revoke access automatically at expiry.
- Do not make break-glass a routine workaround for missing permissions.

---

## 13. Logging, audit, and monitoring

### 13.1 Security event categories

Capture relevant events:
- Login success/failure and MFA changes.
- Password reset/recovery initiation and completion.
- Account verification and suspension.
- Role/permission assignment changes.
- Organization membership changes.
- Sensitive document view/download.
- Candidate data sharing.
- Job approval and application-stage changes.
- Payroll approval/lock.
- Invoice issue, payment state, refund.
- Admin export and configuration change.
- Webhook signature failure and replay/deduplication.
- Security incident creation and closure.

### 13.2 Log minimization

Never log:
- Passwords or OTP values.
- Session/access/refresh tokens.
- Full payment credentials.
- Raw identity numbers.
- Full CV/document contents.
- Unnecessary full request/response bodies.
- Provider secrets or encryption keys.

Use request IDs, event IDs, safe actor references, and redacted summaries.

### 13.3 Audit integrity

- Restrict ordinary update/delete privileges on audit records.
- Record actor, action, entity, scope, timestamp, request ID, and safe change summary.
- Use append-only semantics where feasible.
- Protect audit exports.
- Define retention and access policies.
- Monitor unusual access and bulk activity.

### 13.4 Monitoring and alerts

Monitor:
- Repeated login failures and suspicious authentication patterns.
- MFA disablement or recovery changes on privileged accounts.
- Unexpected role escalation.
- High-volume document access or exports.
- Cross-organization authorization failures.
- Payment webhook failures and reconciliation differences.
- Abnormal API traffic and rate-limit spikes.
- Database/storage errors and backup failures.
- Dependency/security alerts.
- Unusual Admin activity.

Alerts must go to an approved operational channel and avoid including sensitive data.

---

## 14. Infrastructure and deployment security

### 14.1 Environment separation

Maintain isolated:
- Development.
- Staging.
- Production.

Each environment must have separate database projects or equivalent isolation, storage buckets, secrets, provider credentials, and callback URLs.

Never use real candidate/employee data in development unless a documented, minimized, protected process has been approved. Prefer synthetic fixtures.

### 14.2 GitHub security

- Private repository.
- MFA for repository owners and maintainers.
- Least-privilege team access.
- Protected production branch.
- Required reviews for sensitive code and migrations.
- Secret scanning and dependency checks.
- Signed commits or other provenance controls where appropriate.
- CI tokens with minimum permissions.
- No production secrets in build logs or artifacts.

### 14.3 CI/CD controls

- Run lint, type checks, tests, dependency scanning, and build validation.
- Require manual approval for production deployment.
- Keep deployment artifacts and logs protected.
- Use rollback procedures.
- Apply database migrations in a controlled pipeline.
- Prevent unreviewed pull requests from accessing production secrets.
- Review preview deployment access and data sources.

### 14.4 Cloudflare and network controls

Use appropriate:
- DNS and domain account protection.
- WAF and managed rules.
- Bot controls for public forms and authentication.
- Rate limiting.
- TLS configuration.
- Origin protection where supported.
- Cache rules that bypass private/authenticated responses.
- DDoS protections available on the selected plan.

Do not cache private dashboards, candidate profiles, payroll pages, or document responses in shared CDN caches.

---

## 15. Secure development lifecycle

### 15.1 Before coding

- Identify data classification and threat boundaries.
- Define permissions and resource ownership.
- Review provider documentation and security model.
- Define validation and error behavior.
- Decide what must be audited.
- Define retention and privacy purpose.

### 15.2 During coding

- Use secure defaults and least privilege.
- Validate inputs and encode outputs.
- Keep business logic server-side.
- Use database constraints and transactions.
- Add authorization-negative tests.
- Avoid unnecessary personal-data collection.
- Do not create custom cryptography.
- Review new dependencies.

### 15.3 Before release

- Run static analysis and dependency checks.
- Run authentication and authorization tests.
- Test IDOR/BOLA cases.
- Test file upload/download boundaries.
- Test payment webhook signature and idempotency.
- Review CSP, CORS, CSRF, and security headers.
- Verify secrets are not exposed.
- Review privacy notices and consent flow.
- Perform staging UAT and restore test.
- Obtain owner approval.

### 15.4 Security testing

Include:
- Unit tests for permissions and state transitions.
- Integration tests for RLS and database constraints.
- E2E tests for candidate/employer/admin isolation.
- Automated dependency and static analysis checks.
- Manual security review of privileged workflows.
- Penetration testing by a qualified tester before significant production scale or when risk warrants.

Do not claim a formal security certification or penetration test unless independently completed and documented.

---

## 16. Incident response plan

### 16.1 Severity levels

| Severity | Example | Initial response |
|---|---|---|
| Critical | Confirmed privileged compromise, large sensitive-data exposure, payment-system compromise | Immediate containment and leadership escalation |
| High | Unauthorized access to sensitive records, exploitable production vulnerability | Urgent investigation and access restriction |
| Medium | Limited suspicious activity or contained configuration issue | Prioritized investigation and remediation |
| Low | Minor security hygiene issue with no known exposure | Track and remediate in normal security cycle |

Response times must be formally set by YCS management; do not imply an SLA before it is approved.

### 16.2 Incident workflow

1. Detect and report.
2. Create an incident record and assign an incident lead.
3. Preserve relevant evidence and timestamps.
4. Classify severity and affected systems/data.
5. Contain the threat: revoke credentials, disable affected integration, restrict access, or isolate service.
6. Assess scope and likely data exposure.
7. Eradicate root cause and patch.
8. Recover service from a trusted state.
9. Validate access controls, data integrity, and business workflows.
10. Notify affected parties/regulators when required, following qualified legal advice and applicable timelines.
11. Document root cause, impact, decisions, and remediation.
12. Conduct a post-incident review and track corrective actions.

Do not delete logs or evidence during incident response. Keep incident communications factual and access-restricted.

### 16.3 Credential compromise

- Revoke/rotate affected credentials.
- Revoke active sessions where possible.
- Review access logs and provider activity.
- Check for persistence or unauthorized role changes.
- Rotate related secrets if exposure scope is uncertain.
- Notify impacted users when appropriate.
- Document the incident.

### 16.4 Data exposure

- Stop ongoing exposure.
- Preserve logs and evidence.
- Identify records, subjects, and time window.
- Assess whether data was accessed, downloaded, or merely exposed.
- Obtain legal/privacy review for notification duties.
- Avoid unsupported public statements.
- Record corrective controls.

---

## 17. Privacy and trust user experience

Security should be visible through clear, understandable controls.

### Candidate experience
- Explain what profile information is shared and with whom.
- Provide profile visibility settings.
- Show application and consent history where appropriate.
- Provide secure document upload and access.
- Provide account recovery and security notifications.
- Avoid exposing private recruiter notes.

### Employer experience
- Explain company verification requirements.
- Show organization membership and role access.
- Restrict candidate contact details to authorized workflow stages.
- Provide secure contract and invoice access.
- Provide account security alerts.

### Employee experience
- Restrict HR and payroll records.
- Provide access to own attendance, leave, and payslips where enabled.
- Make correction and grievance routes clear.
- Avoid displaying other employees' personal records.

### Staff/Admin experience
- Show role and permission scope.
- Require confirmation for high-impact operations.
- Display audit references for sensitive actions.
- Provide clear warnings before bulk exports or access overrides.

Do not use manipulative consent patterns, preselected optional marketing consent, or misleading privacy language.

---

## 18. Security and privacy acceptance checklist

Before production:

- [ ] Supabase Auth is configured with secure recovery and verification.
- [ ] Privileged accounts require MFA.
- [ ] Internal Admin accounts are invite-only.
- [ ] RBAC and resource-level checks are implemented server-side.
- [ ] RLS is enabled and tested on client-accessible tables.
- [ ] Candidate and employer cross-account isolation tests pass.
- [ ] Private documents are stored in private buckets.
- [ ] Upload type, size, and scan controls are implemented.
- [ ] Signed download links are short-lived and authorization-gated.
- [ ] Secrets are separated by environment and absent from Git/client bundles.
- [ ] HTTPS and security headers are configured.
- [ ] CSRF/CORS/redirect protections match the architecture.
- [ ] Public forms and authentication endpoints are rate-limited.
- [ ] Payment webhooks are verified and idempotent.
- [ ] Financial and payroll actions are permissioned and audited.
- [ ] Logs redact secrets and sensitive personal data.
- [ ] Data inventory, privacy notices, consent, and retention are reviewed.
- [ ] Backup encryption and restore tests are complete.
- [ ] Dependency scanning and CI security checks pass.
- [ ] Incident contacts and response procedure are documented.
- [ ] Legal/privacy review is complete for the launch jurisdiction.
- [ ] Production release is explicitly approved.

---

## 19. Phased security roadmap

### Phase 0 — Security baseline
- Repository and Supabase security audit.
- Secret scanning.
- Environment separation.
- Auth/session configuration review.
- RLS inventory and high-risk access tests.

### Phase 1 — MVP security
- RBAC and resource-level authorization.
- Candidate/employer isolation.
- Private file storage and signed URLs.
- Input validation, rate limits, safe errors.
- Audit events for approvals and privileged actions.
- MFA for privileged accounts.

### Phase 2 — Operational maturity
- Security monitoring and alerts.
- Outbox/webhook hardening.
- Export controls and data retention automation.
- Incident response exercises.
- Backup restore drills.
- Dependency and static analysis automation.

### Phase 3 — Advanced controls
- Formal threat modeling per new module.
- Independent penetration testing where appropriate.
- Advanced anomaly detection.
- Stronger device/session risk controls.
- Key management and application-level encryption review.
- Security assurance documentation for enterprise clients.

Do not market advanced controls as active until implemented and tested.

---

## 20. Claude Code execution prompt

> Implement the YCS security and privacy controls using `22-security-privacy-and-trust.md` and the approved project blueprints.
>
> **Start with a read-only security audit.** Inspect the repository, Next.js routes, Supabase Auth setup, database grants and RLS policies, storage buckets and policies, environment variables, CI/CD workflows, logging, payment webhooks, dependencies, and current authorization tests. Do not modify files, rotate secrets, or apply migrations during the audit.
>
> Produce:
> 1. Authentication/session security inventory.
> 2. Role and permission enforcement inventory.
> 3. RLS and cross-tenant isolation findings.
> 4. Storage upload/download security findings.
> 5. Secret exposure and environment separation findings.
> 6. API abuse, webhook, and payment security findings.
> 7. Logging/privacy/retention gaps.
> 8. Prioritized remediation plan with risk and affected files.
>
> Wait for explicit approval before changing code or configuration.
>
> After approval, implement the approved phase only. Use least privilege, default deny, server-side authorization, resource ownership checks, strict validation, safe output encoding, private storage, short-lived authorized links, and audit logging for privileged actions. Keep service-role credentials and provider secrets server-only.
>
> Add negative tests for candidate-to-candidate, employer-to-employer, partner-to-partner, and ordinary-user-to-Admin access. Test RLS under separate identities. Test webhook signature verification and duplicate-event handling. Test that client payloads cannot alter roles, ownership, approval, invoice totals, payroll values, or payment state.
>
> Do not invent cryptographic mechanisms or legal requirements. Use maintained provider-supported security features. Flag privacy notices, retention periods, payroll/tax treatment, and regulatory questions for qualified professional review.
>
> At completion, report changed files, controls implemented, tests actually executed, unresolved risks, and remaining launch blockers. Do not claim certification, penetration testing, or complete legal compliance unless independently verified.

---

## 21. Production security sign-off

Production approval must be recorded by the designated YCS owner after:
- Technical security checklist completion.
- Critical/high-risk findings remediation or formally accepted mitigation.
- RLS and authorization-negative tests passing.
- Private storage and secret handling verification.
- Backup and restore verification.
- Payment and webhook security tests.
- Privacy notice, consent, and retention review.
- Qualified legal/accounting review of applicable launch workflows.
- Incident response ownership and contact route confirmation.

**End of Document 22 — Security, Privacy & Trust**

This document is the target security baseline. Actual controls must be evidenced by configuration, code, test results, operational records, and approved policies.
