# 05 — Authentication, Registration & Verification
## Youthasia Consultancy Services (YCS)

**Document type:** Product, security, and engineering specification  
**Filename:** `05-authentication-registration-and-verification.md`  
**Status:** Implementation blueprint  
**Initial market:** West Bengal, India → major Indian cities → Pan-India  
**Initial locales:** English, Bengali, Hindi  
**Primary identity provider:** Supabase Auth (subject to repository/provider verification)

---

## 1. Purpose

Implement a secure, reliable identity and access-entry system for YCS. It must support multiple account types, controlled public registration, invite-only internal accounts, email/mobile verification, login, password recovery, optional social sign-in, account status controls, and verification workflows.

Authentication establishes **who the user is**. Authorization determines **what the user can do** and is specified in Document 06 (Roles, Permissions & Account Management). Do not treat successful login as automatic permission to access every portal or business record.

### 1.1 MVP goals

- Public registration for approved external account types.
- Invite-only registration for YCS staff and administrators.
- Email verification and mobile OTP verification where enabled.
- Secure email/password login.
- Email OTP or magic-link login only if supported securely by the selected provider configuration.
- Password reset and recovery.
- Optional Google sign-in, if configured and approved.
- Role/account-type-aware onboarding and dashboard routing.
- Account status and verification status management.
- Admin review for employer, partner, and other higher-trust accounts.
- Mandatory stronger authentication for privileged internal accounts.
- Secure session handling, logout, rate limits, and audit events.
- English, Bengali, and Hindi authentication UI.

### 1.2 Not MVP

- Biometric authentication in a native mobile app.
- Passkeys/FIDO2 unless provider support and implementation are verified.
- Enterprise SSO/SAML.
- Multi-factor methods dependent on paid services not yet approved.
- Automated identity-document decisions without human review.
- Public self-registration for internal staff or administrators.

---

## 2. Account types and registration policy

YCS supports these account types:

1. **Job Seeker / Candidate**
2. **Employer / Company**
3. **Corporate Client**
4. **International Employer** — future activation only.
5. **Recruitment Partner / Agency**
6. **Training Institution**
7. **YCS Staff / Employee** — invitation only.
8. **Administrator / Department Manager / Super Admin** — invitation only, with strict approval.

### 2.1 Public registration

Allow public registration for the external account types that YCS has enabled in configuration. At launch, Candidate registration may be self-service. Employer, Corporate Client, Partner, and Training Institution registrations may accept an application but remain pending verification/approval before privileged business actions are enabled.

International Employer registration must remain disabled or clearly marked as not yet available until YCS has completed the relevant country-specific legal and operational readiness review.

### 2.2 Internal registration

- Never show a public “Create Admin Account” or “Create Staff Account” path.
- Internal accounts must be created through an authorized invitation workflow.
- Invitation must be limited to a specific email address, intended organization, and role assignment.
- Invitations must expire and be single-use.
- Role assignment must be validated by the server.
- A newly invited privileged user must complete required MFA before accessing privileged functions.
- Super Admin creation or elevation must require an existing authorized Super Admin and an auditable approval process.

### 2.3 Account type is not a permission

A user-selected account type is an onboarding classification only. It must not grant trusted permissions by itself. The server must map approved account types to safe default roles and statuses. High-impact access requires explicit authorization and, where applicable, verification.

---

## 3. Registration journeys

### 3.1 Candidate registration

Suggested steps:

1. Select Candidate / Job Seeker.
2. Enter name, email, mobile number, password, and required consent.
3. Verify email.
4. Verify mobile by OTP if mobile verification is enabled or required by policy.
5. Create candidate profile with minimum required fields.
6. Show profile-completion checklist.
7. Route to Candidate Dashboard with limited functionality until required verification is complete.

Do not require unnecessary identity documents during initial registration. Collect documents only when a defined recruitment or compliance purpose exists, with clear notice and access restrictions.

### 3.2 Employer / Company registration

Suggested steps:

1. Select Employer / Company.
2. Enter authorized contact name, work email, mobile, company name, location, and business category.
3. Verify email and, where required, mobile.
4. Create a pending organization/application record.
5. Collect business verification details/documents only when necessary.
6. Queue for YCS review.
7. Enable employer features according to approved status and role.

A verified email address does not prove that the person is authorized to represent a company.

### 3.3 Corporate Client registration

Similar to employer registration, with additional business contact and service requirement fields where necessary. Corporate account access must remain restricted until the organization and authorized users are reviewed.

### 3.4 Recruitment Partner registration

Collect minimum details for the partner application, verify contact channels, and place the account in pending review. Referral or commission features must remain unavailable until partner approval and agreement acceptance.

### 3.5 Training Institution registration

Collect institution name, authorized contact, location, and proposed training relationship. Keep institution-specific management actions disabled until approval.

### 3.6 Internal invitation acceptance

1. Authorized admin creates invitation for a specific email.
2. System generates a cryptographically secure, random, single-use token.
3. Store only a secure hash of the token where feasible.
4. Send invitation through configured transactional email.
5. User opens the invitation and verifies that the invited email matches.
6. User sets credentials and completes mandatory MFA setup.
7. Server validates invitation expiry, status, intended role, and issuer authority.
8. Mark invitation consumed and create/activate account.
9. Record audit event.

Never accept a role or permission supplied by the invitee's browser as authoritative.

---

## 4. Registration form requirements

### 4.1 Shared fields

- Full name.
- Email address.
- Mobile number with country calling code.
- Password and confirmation.
- Account type (only enabled public types).
- Preferred language.
- Country/region where necessary.
- Required terms/privacy consent with version reference.
- Optional marketing consent, separate and unchecked by default.

### 4.2 Conditional fields

Show only fields relevant to the chosen account type. Keep registration short and collect additional profile details after account creation.

Examples:

- Candidate: name and contact details; additional education, skills, experience, and CV fields belong in the candidate profile module.
- Employer: company name and authorized contact.
- Corporate Client: organization name and business enquiry category.
- Partner: agency/organization name and partnership interest.
- Training Institution: institution name and training category.

### 4.3 Validation

- Normalize email addresses consistently without making unsafe assumptions about provider-specific aliases.
- Validate email format on client and server.
- Normalize phone numbers to E.164 where supported; retain the entered display form separately if needed.
- Enforce password policy server-side.
- Enforce field length limits and safe character handling.
- Reject unknown account types and disabled registration paths.
- Apply anti-bot protection and rate limits.
- Do not reveal whether an email address is already registered in public error messages.

---

## 5. Email and mobile verification

### 5.1 Email verification

Use the selected auth provider's supported email verification flow.

Requirements:

- Verification links/tokens must be single-use and time-limited according to provider capabilities.
- Show clear states: unverified, verification sent, verified, expired, and resend available.
- Rate-limit resend requests.
- Do not allow repeated resend abuse.
- Do not mark email verified based only on a client-side callback; validate provider/session state server-side.
- Use branded transactional templates for YCS.

### 5.2 Mobile OTP verification

Use a legitimate SMS/OTP provider only after provider capability, pricing, regional delivery, privacy terms, and operational support are checked.

Requirements:

- OTP must be generated and validated server-side or by a trusted provider.
- OTP must expire, be single-use, and have attempt limits.
- Rate-limit by account, phone number, IP/risk signal, and time window.
- Avoid revealing whether a phone number belongs to an existing account.
- Never log OTP values.
- Do not store OTP in plaintext.
- Provide a safe retry path and support fallback for delivery failure.
- Make the cost of SMS delivery visible to the platform owner before enabling production usage.

If SMS service is not configured, do not simulate successful mobile verification. Clearly label the feature as unavailable and allow only the approved fallback workflow.

### 5.3 Verification policy by account type

| Account type | Email | Mobile | Additional review |
|---|---|---|---|
| Candidate | Required | Configurable / policy-based | As required for a recruitment process |
| Employer | Required | Recommended/required by policy | Organization and representative review |
| Corporate Client | Required | Required by policy | Organization review |
| Partner / Agency | Required | Required by policy | Partner approval and agreement |
| Training Institution | Required | Required by policy | Institution review |
| International Employer | Disabled until launch approval | Policy-based | Country-specific readiness |
| YCS Staff | Required | Required by policy | Invitation and internal approval |
| Admin / Super Admin | Required | Required by policy | Invitation, approval, mandatory MFA |

Verification status must be tracked independently for email, phone, organization, identity, documents, and account approval.

---

## 6. Login experience

### 6.1 Supported methods

MVP:

- Email + password.
- Password reset.
- Optional Google OAuth if configured and approved.
- Provider-supported email OTP/magic link only after its security and UX behavior is verified.

Do not add a social provider merely for appearance. Each provider must have a documented callback URL, consent scope, account-linking policy, and tested failure handling.

### 6.2 Login UI

Include:

- Email field.
- Password field with show/hide control.
- Remember-me behavior only if compatible with secure session policy.
- Forgot password link.
- Sign-in button with loading and disabled states.
- Optional Google button when enabled.
- Registration link for enabled account types.
- Language selector.
- Privacy and Terms links.
- Clear, non-enumerating error messages.

Do not display internal role names or sensitive account status details to unauthenticated visitors.

### 6.3 Post-login routing

After successful authentication:

1. Fetch trusted account status and authorized roles from the server.
2. Check required verification and MFA status.
3. Route to the correct portal/dashboard.
4. If account is pending, show a limited status page with next steps.
5. If suspended or blocked, deny access and provide an appropriate support route.
6. If a user has multiple authorized roles, show a role/workspace selector or use a safe default.

Never trust a `role`, `account_type`, `redirect`, or `is_admin` value from query parameters or local storage.

### 6.4 Open redirect protection

- Accept only internal, allowlisted redirect paths.
- Reject protocol-relative URLs and external destinations unless a specific trusted OAuth flow requires them.
- Validate redirect targets on the server.
- Use a safe default destination if validation fails.

---

## 7. Password and credential policy

Use the authentication provider's current recommended password controls where possible. Verify actual provider configuration before relying on any feature.

Requirements:

- Enforce a reasonable minimum length and allow long passphrases.
- Allow password managers and paste.
- Avoid arbitrary frequent forced password changes unless a risk or policy reason exists.
- Block commonly used or known-compromised passwords if supported.
- Do not require confusing composition rules as a substitute for password strength.
- Never store or log plaintext passwords.
- Use provider-managed password hashing and credential storage.
- Rate-limit login attempts and use progressive protection against credential stuffing.
- Do not reveal whether the email or password was the incorrect part.
- Require re-authentication for sensitive account changes when supported.

Password reset:

- Use a short-lived, single-use provider-managed reset flow.
- Return generic public confirmation to reduce account enumeration.
- Invalidate relevant sessions after password reset where supported and appropriate.
- Notify the account owner of password changes.
- Do not send passwords by email or support ticket.

---

## 8. Multi-factor authentication (MFA)

### 8.1 MVP policy

- Mandatory MFA for Super Admin and privileged Admin accounts.
- Mandatory MFA for other internal roles with sensitive permissions, subject to final security policy.
- Optional MFA for employers, corporate clients, partners, and candidates where supported.
- Email OTP is a weaker factor than authenticator-app or phishing-resistant methods; do not describe email OTP as equivalent to FIDO2.
- Prefer authenticator-app TOTP or provider-supported stronger MFA for privileged users when available and tested.

### 8.2 MFA lifecycle

- Enrollment.
- Verification of the new factor.
- Login challenge.
- Recovery process.
- Factor replacement.
- Factor removal with re-authentication and audit.
- Admin-assisted recovery with documented identity checks and approval.

Do not allow an administrator to silently bypass MFA. Emergency recovery must be exceptional, time-limited, audited, and followed by mandatory re-enrollment.

### 8.3 Future

Evaluate passkeys/FIDO2, hardware security keys, and stronger organization SSO only after the MVP auth flows are stable.

---

## 9. Account status and verification state machine

Keep account status separate from verification status.

### 9.1 Account statuses

Suggested values:

- `pending_verification`
- `pending_review`
- `active`
- `restricted`
- `suspended`
- `closed`
- `deleted` (subject to retention and legal requirements)

### 9.2 Verification statuses

For each verification category:

- `not_started`
- `pending`
- `verified`
- `rejected`
- `expired`
- `requires_update`

### 9.3 Rules

- Newly registered accounts begin with the appropriate restricted/pending status.
- Email verification does not automatically approve an employer or partner.
- A pending account may access only the minimum onboarding/status features.
- Restricted accounts may have selected features disabled.
- Suspended accounts must be blocked from protected operations.
- Rejected verification must include an internal reason and a safe user-facing next step.
- Re-verification must create a new review record rather than overwrite history.
- Account closure and deletion must follow the approved retention/deletion process.

Use explicit server-side transition functions. Do not allow arbitrary status updates from generic profile APIs.

---

## 10. Organization and representative verification

Employer, corporate, partner, and institution verification is not the same as email verification.

### 10.1 Organization record

Store organization data in the organization module, linked to user membership:

- Legal/display name.
- Organization type.
- Country and operating region.
- Registered address where necessary.
- Public website/contact details where provided.
- Verification status.
- Reviewer and review timestamps.
- Supporting document references in private storage.
- Consent and purpose metadata.

### 10.2 Representative authorization

Where a user acts for an organization, record:

- User-to-organization membership.
- Claimed position/relationship.
- Authorization status.
- Who reviewed it and when.
- Scope of allowed organization actions.

Do not assume that a person is authorized because they control a company-domain email address.

### 10.3 Document handling

- Request only documents needed for a defined verification purpose.
- Keep files private and encrypted in transit and at rest through the selected provider.
- Apply strict role-based access and access logging.
- Define retention and deletion rules before production collection.
- Do not expose identity or business documents in public profile APIs.
- Human review is required for consequential verification decisions in MVP.

---

## 11. Account linking and duplicate handling

- Define a safe policy for linking Google or other OAuth identities to an existing account.
- Do not automatically merge accounts solely because an OAuth provider returns an email that appears similar.
- Require proof of control of both identities or an approved recovery process.
- Prevent duplicate organization memberships where possible.
- Provide an admin-reviewed process for suspected duplicate accounts.
- Preserve audit history when accounts are merged or corrected.
- Avoid exposing account existence in public registration and recovery flows.

---

## 12. Session management

- Use provider-managed sessions and secure cookies according to the selected framework integration.
- Use HTTPS in all production environments.
- Set secure, HTTP-only, SameSite cookie attributes as appropriate.
- Keep access tokens out of local storage where a safer server-managed pattern is available.
- Rotate/refresh sessions according to provider guidance.
- Support logout from the current session.
- Provide “log out all sessions” if supported and appropriate.
- Re-authenticate for high-risk operations such as changing email, changing password, disabling MFA, or sensitive account actions.
- Invalidate sessions for suspended or closed accounts.
- Avoid exposing session identifiers in URLs, logs, analytics, or error messages.
- Apply idle and absolute session timeouts appropriate to account risk; privileged admin sessions should be shorter and more tightly controlled.

---

## 13. Admin authentication controls

Admin authentication requires additional safeguards:

- Invite-only account creation.
- Mandatory MFA.
- Least-privilege role assignment.
- Strong session controls.
- Re-authentication for sensitive operations.
- Login and security event audit trail.
- Rate limiting and suspicious-login detection.
- No shared administrator accounts.
- No generic default passwords.
- No production admin credentials in seed files or repository.
- Separate development/staging/production identity configuration where appropriate.
- Super Admin privileges must be rare and reviewed periodically.

A user who can manage content must not automatically be able to manage authentication, roles, payments, or system configuration.

---

## 14. Security and abuse prevention

Implement layered controls:

- Rate limits for registration, login, password reset, OTP send/verify, invitation, and OAuth callbacks.
- CAPTCHA/Turnstile or equivalent risk-based anti-bot protection where justified.
- Input validation and output encoding.
- CSRF protection for cookie-authenticated mutations.
- Secure CORS configuration.
- Protection against account enumeration.
- Credential-stuffing detection and temporary risk-based throttling.
- Email/phone change notifications.
- Audit logs for security-sensitive events.
- Alerts for privileged account changes and unusual login patterns.
- Dependency and auth configuration updates.
- No secrets in client bundles or source control.

Do not permanently lock users out solely because of a small number of failed attempts; use safe, recoverable controls that resist abuse without enabling denial-of-service attacks.

### 14.1 Security event examples

- Registration completed.
- Email verified.
- Mobile verified.
- Login success/failure (with safe metadata).
- Password reset requested/completed.
- Password changed.
- MFA enrolled/removed/recovered.
- Email/mobile changed.
- Invitation created/accepted/expired/revoked.
- Account restricted/suspended/reactivated.
- Organization verification approved/rejected.
- Role or membership changed.
- All sessions revoked.

Do not store OTPs, passwords, raw tokens, or full private documents in audit logs.

---

## 15. Privacy, consent, and data minimization

- Explain why each required field is collected.
- Separate required service consent from optional marketing consent.
- Record the consent text/version, timestamp, locale, and relevant purpose.
- Allow users to update communication preferences where legally and operationally appropriate.
- Provide account data correction and request channels.
- Define data retention and deletion schedules with qualified legal review.
- Do not collect sensitive identity information during general registration without a clear need.
- Restrict internal access to identity and verification documents.
- Avoid placing personal data in URLs, analytics events, or error logs.
- Publish a clear Privacy Notice and Terms before public registration.

This specification is an engineering blueprint, not legal advice. Have qualified Indian legal/privacy professionals review consent, data retention, identity verification, employment, and cross-border processing requirements before production.

---

## 16. Email templates and communication

Prepare branded transactional templates for:

- Verify email.
- Welcome / registration complete.
- Password reset.
- Password changed/security alert.
- New login/security alert where policy supports it.
- Mobile verification status.
- Employer/partner application received.
- Verification approved/rejected/request for update.
- Staff/admin invitation.
- Invitation reminder/expiry.
- Account restricted/suspended notice.
- MFA recovery confirmation.

Requirements:

- Use the user's preferred locale where available.
- Keep messages concise and actionable.
- Never include passwords, OTP values in audit trails, or private verification documents.
- Use approved transactional email provider (planned: Resend, subject to current capability/pricing review).
- Configure SPF, DKIM, and DMARC for the custom domain before production email.
- Include a safe link to the official YCS website and support route.
- Avoid sending marketing messages unless separate consent exists.

---

## 17. UX and accessibility

Design authentication screens using the YCS Royal Luxury system:

- Royal Blue `#101D3A`.
- Royal Gold `#D4AF37`.
- Heritage Ivory `#F5F0E6`.
- Premium but restrained visual hierarchy.
- Clear, readable typography for English, Bengali, and Hindi.
- Mobile-first responsive forms.
- Visible keyboard focus and accessible labels.
- Inline validation plus a summary for form-level errors.
- Password manager and paste compatibility.
- Clear progress indicator for multi-step registration.
- Do not use color alone to communicate verification state.
- Do not use deceptive countdowns or pressure tactics.
- Provide an accessible route to support when verification fails.

Keep the sign-in and registration flows fast. Avoid asking for profile details that can be collected later in the appropriate portal.

---

## 18. Suggested database model

Align with the final shared schema and Supabase Auth model. Do not duplicate provider credential tables.

### Core application tables

- `profiles` — public/internal user profile data linked to auth user ID.
- `user_account_types` — account classification, if multiple types are supported.
- `user_account_status` — controlled status and status history.
- `user_verification_records` — verification category, status, reviewer, timestamps, reason code.
- `user_consents` — consent version, purpose, locale, timestamp, withdrawal metadata.
- `user_security_events` — security event metadata.
- `user_sessions_metadata` — only non-secret session/device metadata if required and supported.
- `auth_invitations` — invitee, intended organization, role reference, token hash, expiry, status, issuer.
- `organization_memberships` — user, organization, membership status, claimed position, approval.
- `organization_verification_records` — organization verification workflow.
- `verification_documents` — private storage reference, document category, status, retention metadata.
- `mfa_recovery_requests` — tightly restricted recovery workflow records if needed.
- Existing RBAC tables from Document 06 should own role and permission assignments.

### Important design notes

- Use the auth provider's immutable user ID as the application profile foreign key.
- Keep passwords, OTPs, refresh tokens, and raw invitation tokens out of application tables.
- Use UUID primary keys and foreign keys.
- Use explicit status constraints and indexes.
- Keep status history; do not overwrite the only record of a prior review.
- Apply RLS to user-owned records and strict policies to verification documents.
- Privileged server operations should use narrowly scoped server credentials and must not expose service-role secrets to clients.
- Use migrations, not manual production schema edits.

---

## 19. API and server action outline

Use the existing API conventions and version under `/api/v1` where applicable.

### Public/auth entry points

- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login` (only if custom server flow is required; otherwise use provider SDK securely)
- `POST /api/v1/auth/logout`
- `POST /api/v1/auth/password/reset-request`
- `POST /api/v1/auth/password/reset`
- `POST /api/v1/auth/email/resend-verification`
- `POST /api/v1/auth/mobile/send-otp`
- `POST /api/v1/auth/mobile/verify-otp`
- `GET /api/v1/auth/session`
- `POST /api/v1/auth/oauth/callback` (if required by selected provider integration)

### Protected account endpoints

- `GET /api/v1/account/me`
- `PATCH /api/v1/account/me`
- `POST /api/v1/account/email/change`
- `POST /api/v1/account/mobile/change`
- `GET /api/v1/account/security`
- `POST /api/v1/account/security/mfa/enroll`
- `POST /api/v1/account/security/mfa/verify`
- `POST /api/v1/account/security/mfa/recovery`
- `POST /api/v1/account/sessions/revoke`

### Admin-only endpoints

- `POST /api/v1/admin/auth/invitations`
- `GET /api/v1/admin/auth/invitations`
- `POST /api/v1/admin/auth/invitations/:id/revoke`
- `GET /api/v1/admin/verifications`
- `POST /api/v1/admin/verifications/:id/approve`
- `POST /api/v1/admin/verifications/:id/reject`
- `POST /api/v1/admin/accounts/:id/restrict`
- `POST /api/v1/admin/accounts/:id/suspend`
- `POST /api/v1/admin/accounts/:id/reactivate`

These routes are illustrative. Use provider-native auth operations where appropriate; do not build a custom password system unnecessarily.

### API rules

- Validate all input server-side.
- Authenticate and authorize every protected request.
- Apply rate limits and anti-abuse checks.
- Use generic responses for account enumeration-sensitive flows.
- Record security audit events.
- Return consistent error shapes.
- Do not return private verification data to unauthorized users.
- Make state transitions atomic and idempotent where appropriate.

---

## 20. Suggested frontend routes

```text
app/
  (auth)/
    [locale]/
      login/page.tsx
      register/page.tsx
      register/[accountType]/page.tsx
      verify-email/page.tsx
      verify-mobile/page.tsx
      forgot-password/page.tsx
      reset-password/page.tsx
      invite/[token]/page.tsx
      account-pending/page.tsx
      account-restricted/page.tsx
      mfa-challenge/page.tsx
      mfa-setup/page.tsx
  (candidate)/
    candidate/
      onboarding/page.tsx
  (employer)/
    employer/
      onboarding/page.tsx
  admin/
    accounts/
      page.tsx
      invitations/page.tsx
      verifications/page.tsx
      security-events/page.tsx
```

Adapt to the repository's existing route structure. Avoid duplicating login/session logic in each portal.

---

## 21. Testing and acceptance criteria

### Registration
- Enabled external account types can register.
- Disabled types cannot register through direct API calls.
- Staff/admin public registration is blocked.
- Client-side account type tampering does not grant privileged access.
- Required consent is recorded with version and locale.
- Optional marketing consent is separate and unchecked by default.

### Verification
- Email verification works and expired/reused links are rejected.
- OTP expires, is single-use, and is rate-limited.
- OTP values are never logged or stored in plaintext.
- Email verification does not automatically approve an organization.
- Verification history and reviewer actions are retained.
- Unconfigured SMS integration does not falsely mark a phone as verified.

### Login and recovery
- Valid users can log in.
- Invalid login messages do not reveal which credential was incorrect.
- Password reset uses provider-managed secure flow.
- Open redirects are blocked.
- Suspended/restricted users cannot access disallowed operations.
- Correct portal routing uses server-trusted roles and status.

### Privileged accounts
- Admin/Super Admin accounts are invite-only.
- Privileged accounts cannot access protected admin functions without required MFA.
- Role elevation is authorized and audited.
- Invitation tokens expire, are single-use, and cannot be replayed.
- Recovery/bypass actions are restricted and audited.

### Security and privacy
- Rate limits cover all sensitive endpoints.
- Server-side authorization works when UI checks are bypassed.
- RLS policies prevent cross-user and cross-organization access.
- Sensitive tokens and personal documents do not appear in logs.
- Account and consent changes create appropriate audit events.
- Auth flows work over HTTPS in staging/production.

### UX
- English, Bengali, and Hindi authentication flows render correctly.
- Forms are keyboard accessible and responsive.
- Errors are clear, actionable, and non-enumerating.
- Password managers and paste work.
- Loading, retry, expired-link, and provider-outage states are handled.

---

## 22. Implementation sequence

1. Inspect existing auth provider setup, repository routes, profile schema, RBAC, and session integration.
2. Document provider capabilities and limitations, including email verification, mobile OTP, MFA, OAuth, session revocation, and pricing.
3. Confirm account-type registration policy and status model.
4. Create profile, consent, invitation, verification, and audit migrations.
5. Implement server-side registration and safe account initialization.
6. Implement email verification and password recovery.
7. Implement mobile OTP only after an approved provider is configured.
8. Implement login, logout, secure session handling, and trusted portal routing.
9. Implement internal invitation-only onboarding.
10. Implement mandatory MFA for privileged roles.
11. Implement organization/representative verification queue integration.
12. Add anti-abuse, rate limits, monitoring, and security alerts.
13. Build responsive multilingual UI and transactional email templates.
14. Test all state transitions, RLS, authorization, recovery, and abuse controls.
15. Deploy to staging and complete UAT before production activation.

Do not enable paid SMS, email, CAPTCHA, or identity-verification services without owner approval.

---

## 23. Claude Code execution prompt

> You are implementing the Authentication, Registration, and Verification module for Youthasia Consultancy Services (YCS).
>
> First inspect the existing repository and report the current auth provider, Supabase configuration, session model, profiles schema, RBAC integration, route structure, email setup, and environment variable names. Do not expose secret values and do not replace working auth infrastructure without explaining the need.
>
> Follow `05-authentication-registration-and-verification.md` and the master YCS blueprint. Use Supabase Auth as the planned identity provider only after verifying the current repository configuration and provider capabilities. Authentication and authorization must remain separate.
>
> Support enabled public account types: Candidate, Employer, Corporate Client, Recruitment Partner, and Training Institution. International Employer registration must remain disabled until explicit readiness approval. YCS Staff and all Admin roles must be invitation-only. Never expose a public staff/admin signup route.
>
> Treat account type as onboarding metadata, never as a permission grant. Create accounts with safe default roles and pending/restricted states as appropriate. Fetch roles and account status from trusted server-side sources. Never trust role, admin, verification, or redirect values supplied by the client.
>
> Implement email verification, password reset, login/logout, secure session handling, and optional OAuth only where configured. Implement mobile OTP only after an approved provider is configured; never simulate successful verification. Enforce expiry, single-use behavior, attempt limits, and rate limiting. Never log OTPs, passwords, raw tokens, or secret values.
>
> Require MFA for privileged Admin and Super Admin accounts using a supported and verified method. Do not silently bypass MFA. Build a tightly controlled, audited recovery process.
>
> Implement invitation-only internal onboarding with expiring single-use tokens, secure token storage, intended-email matching, server-authorized role assignment, and audit logging. Implement organization and representative verification as separate workflows from email verification.
>
> Use server-side validation, secure cookies/session patterns, anti-enumeration responses, CSRF protection where applicable, rate limits, audit events, and Supabase RLS as defense in depth. Never expose service-role credentials to the browser.
>
> Support English, Bengali, and Hindi. Use the YCS Royal Blue, Royal Gold, and Heritage Ivory design system. Make forms responsive and accessible, including keyboard operation, visible focus, clear error states, and password-manager compatibility.
>
> Work in small phases. Before each phase, list the files and migrations to be changed. Add tests for registration, verification, login, reset, invitation, MFA, account states, role tampering, rate limits, and RLS. Run type checks, linting, tests, and security checks; fix failures.
>
> Do not deploy to production, enable paid services, send real bulk messages, or change production auth settings without explicit owner approval. At completion, report implemented features, outstanding provider configuration, environment variable names (never values), risks, and exact verification commands.

---

## 24. Decisions requiring owner confirmation

Before production, confirm:

- Which account types are enabled for public registration at launch.
- Whether candidate mobile verification is mandatory or optional.
- Approved SMS/OTP provider, pricing, delivery regions, and data terms.
- Whether Google sign-in is enabled.
- MFA method for privileged accounts and whether MFA is required for all internal staff.
- Session idle/absolute timeout values by role.
- Employer, partner, and training-institution verification checklist.
- Invitation expiry period and who may invite each internal role.
- Account retention, closure, and deletion policy.
- Final consent wording and privacy notice, reviewed by qualified professionals.
- Transactional email provider/domain configuration and delivery monitoring.

Use conservative defaults until decisions are approved. Do not collect unnecessary data while decisions are pending.

---

## 25. Final implementation principles

1. Authentication proves identity; RBAC governs permissions.
2. Account type never grants privileged access.
3. Internal staff and administrators are invitation-only.
4. Email, mobile, organization, identity, and account approval are separate verification dimensions.
5. Privileged accounts require MFA.
6. Verification and account status transitions are server-controlled and audited.
7. Minimize personal data and protect private documents.
8. Never simulate an unconfigured verification provider.
9. Secure recovery is part of authentication, not an afterthought.
10. Production activation requires tested configuration and owner approval.

**End of Document 05.**
