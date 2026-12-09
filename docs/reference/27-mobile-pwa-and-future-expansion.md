# 27. Mobile App, PWA & Future Expansion
## Youthasia Consultancy Services (YCS)

**Document ID:** YCS-PRODUCT-027  
**Status:** Product & Technical Roadmap  
**Initial strategy:** Responsive web application → Progressive Web App (PWA) → Native mobile apps when justified  
**Initial market:** West Bengal, India → Metro cities → Pan-India  
**Initial languages:** English, Bengali and Hindi  
**Initial currency:** INR

---

## 1. Purpose

This document defines the YCS mobile experience, Progressive Web App (PWA) strategy and longer-term product expansion roadmap.

YCS should not build separate mobile applications before the core web platform is stable. The initial priority is a high-quality responsive website and role-based web portals that work well on mobile browsers. A PWA can then provide installability and selected app-like capabilities. Native Android/iOS applications should be considered when usage, device capabilities, offline requirements or business value justify the additional development and maintenance cost.

The platform must remain a single coherent business system. Mobile experiences should use the same authentication, permissions, business rules, APIs and data governance as the web platform.

## 2. Product principles

1. **Mobile-first usability:** Core workflows must work on small screens.
2. **One source of truth:** Web, PWA and native clients use the same backend domain rules.
3. **API-first integration:** Mobile clients must not bypass server-side validation or authorization.
4. **Progressive enhancement:** Add installability, notifications and offline support only where they improve real workflows.
5. **Privacy by design:** Do not cache sensitive records or documents unnecessarily on shared devices.
6. **Low-bandwidth resilience:** Optimize images, scripts and data requests for variable network quality.
7. **Accessible interaction:** Touch targets, keyboard support, screen-reader semantics and readable layouts.
8. **Cost discipline:** Avoid maintaining multiple clients before the business case exists.
9. **Platform consistency:** Android, iOS and desktop should present consistent permissions and business states.
10. **Human oversight:** Recruitment, payroll, finance and administrative decisions remain governed by authorized human roles.

## 3. Mobile user groups and priorities

| User group | Priority mobile workflows |
|---|---|
| Candidate/job seeker | Registration, profile, CV upload, job search, applications, interview updates |
| Employer | Enquiries, vacancy status, shortlist review, interview feedback |
| Recruiter | Candidate search, application review, calls/follow-ups, interview scheduling |
| YCS staff | Announcements, tasks, attendance, leave requests, assigned work |
| HR | Employee records, attendance review, leave and onboarding tasks |
| Finance | Invoice/payment status, approval queues and reports with restricted access |
| Training participant | Course details, schedule, attendance, assessment status |
| Partner | Referral submission, referral status and commission summary |
| Admin | Approvals, support queue, operational dashboard and urgent alerts |

Do not force every desktop workflow into a mobile layout. Prioritize the tasks that are frequent, time-sensitive and practical on a phone.

## 4. Responsive web foundation

Responsive web design is the first mobile deliverable.

### 4.1 Layout requirements

- Use fluid layouts and responsive breakpoints.
- Avoid fixed-width content that causes horizontal overflow.
- Use mobile navigation with clear access to login, registration and key public pages.
- Keep forms short and divide long forms into logical steps.
- Preserve entered form data safely when moving between steps.
- Use mobile-friendly file selection and upload progress.
- Make tables scrollable or convert them into compact cards where appropriate.
- Use responsive dashboard cards and charts.
- Ensure dialogs, dropdowns and date pickers work with touch.
- Keep critical actions visible without obstructing content.
- Respect safe areas on devices with display cutouts.

### 4.2 Mobile performance

- Optimize image dimensions and formats.
- Lazy-load non-critical media.
- Reduce JavaScript bundle size.
- Avoid excessive animation.
- Use caching only where freshness and authorization rules permit.
- Paginate long lists.
- Reduce unnecessary API polling.
- Provide loading, retry and offline states.
- Test on representative lower-end devices and slower network conditions.

### 4.3 Mobile acceptance criteria

- Candidate can register, verify, complete a profile and apply for a job on a phone.
- Employer can review an authorized vacancy/application workflow.
- Recruiter can complete essential review and scheduling tasks.
- Staff can access announcements and basic attendance workflows.
- No key action is hidden behind hover-only interaction.
- Forms, upload controls and dialogs are operable by touch.
- No ordinary page requires horizontal scrolling for its primary content.

## 5. Progressive Web App strategy

### 5.1 PWA objectives

A PWA may provide:

- Install prompt or browser-supported installation.
- App icon and launch screen.
- Standalone display mode where supported.
- Faster repeat visits through safe caching.
- Optional web push notifications where supported and consented.
- Limited offline access to approved non-sensitive resources.
- A familiar mobile-app entry point without separate native code.

PWA capabilities vary by browser, operating system and installation state. Verify current support on target devices before promising a feature.

### 5.2 PWA implementation components

- Web App Manifest.
- Appropriate icons and theme colors.
- Service worker.
- Cache strategy.
- Offline fallback page.
- Installability checks.
- Update lifecycle and version handling.
- Push subscription management if enabled.
- Privacy-aware cache cleanup on logout.

### 5.3 Manifest planning

Illustrative manifest structure:

```json
{
  "name": "Youthasia Consultancy Services",
  "short_name": "YCS",
  "description": "Recruitment and workforce solutions platform",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#F5F0E6",
  "theme_color": "#101D3A",
  "icons": [
    {
      "src": "/icons/icon-192.png",
      "sizes": "192x192",
      "type": "image/png"
    },
    {
      "src": "/icons/icon-512.png",
      "sizes": "512x512",
      "type": "image/png"
    }
  ]
}
```

This is a starting example. Validate the final manifest and icon requirements against current browser guidance.

### 5.4 Service worker responsibilities

The service worker should:

- Cache approved static assets.
- Provide an offline fallback for public content.
- Apply explicit cache rules by route and data sensitivity.
- Support safe update and activation behavior.
- Remove user-specific cached data on logout where applicable.
- Avoid caching authenticated API responses by default.
- Avoid caching private CVs, identity documents, contracts, payslips or payroll records.
- Avoid storing access tokens or sensitive session data in Cache Storage.
- Handle network failure without displaying stale private data.

### 5.5 Cache strategy

| Resource | Recommended approach | Notes |
|---|---|---|
| Versioned static assets | Cache-first | Use content-hashed filenames |
| Public logo and approved media | Cache-first or stale-while-revalidate | Keep update behavior predictable |
| Public service/blog pages | Network-first or controlled revalidation | Avoid stale legal/policy content |
| Public job listings | Network-first or short-lived cache | Job status can change |
| Authenticated dashboard API | Network-only by default | Avoid private response caching |
| CVs and identity files | Network-only with authorization | No offline cache by default |
| Payroll and finance records | Network-only by default | Highly restricted |
| Offline fallback page | Cache-first | Contains no private data |

The selected caching policy must be tested for logout, account switching, revoked access and changed permissions.

## 6. Offline behavior

Offline functionality must be limited and explicit.

### 6.1 Suitable offline content

Potentially suitable:

- Public homepage shell.
- Public service information.
- Public contact details.
- Offline help page.
- Previously loaded non-sensitive static resources.

### 6.2 Not suitable for default offline caching

Do not cache by default:

- Candidate private profile data.
- CVs and identity documents.
- Employer confidential records.
- Recruiter notes and evaluation.
- Employee personal records.
- Attendance corrections awaiting approval.
- Payroll and bank details.
- Invoices and financial records.
- Admin or Super Admin data.
- Access tokens, OTPs or authentication secrets.

### 6.3 Offline form behavior

If a future workflow supports offline drafts:

- Make the feature explicit to the user.
- Store only the minimum necessary data.
- Encrypt local data where supported and appropriate.
- Define device/shared-device risk.
- Set an expiry and deletion policy.
- Require re-authentication before synchronization.
- Revalidate permissions and business rules on the server.
- Detect conflicts and ask for review rather than silently overwriting.
- Do not queue payments, payroll approvals or high-risk administrative actions for blind background submission.

## 7. Push notifications

### 7.1 Potential notification events

- Application status changes.
- Interview scheduling, rescheduling or cancellation.
- Employer vacancy updates.
- Candidate profile/document action required.
- Staffing assignment and shift reminders.
- Attendance or timesheet reminders.
- Training schedule updates.
- Support ticket replies.
- Invoice/payment status updates.
- Security alerts and mandatory account notices.

### 7.2 Consent and preference

- Explain notification purpose before requesting permission.
- Request browser/device permission only after a meaningful user action.
- Allow users to manage non-essential notification categories.
- Preserve mandatory security and account notices according to policy.
- Store push subscription metadata securely.
- Remove invalid or expired subscriptions.
- Support unsubscribe and device removal.
- Avoid sensitive details in lock-screen notification text.

Example: show “You have an update about an application” rather than displaying confidential recruiter feedback.

### 7.3 Delivery reliability

- Use event IDs and deduplication.
- Retry transient failures with bounded backoff.
- Record delivery state.
- Avoid sending duplicate notifications on repeated webhook/event processing.
- Provide an in-app notification history as the authoritative user-facing record where appropriate.
- Do not treat push delivery as proof that a user read a message.

## 8. Mobile authentication and security

- Use the same server-side authentication and authorization rules as the web platform.
- Prefer secure, platform-supported session handling.
- Protect cookies and tokens using appropriate secure storage mechanisms for the chosen client.
- Do not store secrets in source code or ordinary local storage.
- Revoke sessions on logout and follow account-security policy.
- Require stronger authentication for privileged actions.
- Support MFA for Admin and Super Admin.
- Apply rate limits and suspicious-login controls.
- Do not trust device-reported role or permissions.
- Re-check permissions on every protected API request.
- Provide clear session-expiry behavior.
- Avoid exposing private information in app-switcher previews where platform controls allow mitigation.

Biometric unlock, if introduced in a native app, should unlock a securely managed local session credential; it must not replace server-side authentication or authorization.

## 9. File upload and camera workflows

Potential mobile use cases:

- Candidate CV upload from device storage.
- Employer/company document submission.
- Staff document upload.
- Training assignment upload.
- Camera capture of permitted documents where legally and operationally appropriate.

Requirements:

- Explain which document is requested and why.
- Accept only approved file types and sizes.
- Validate uploads server-side.
- Use private storage and authorized downloads.
- Show progress, retry and failure states.
- Avoid saving sensitive files to public device galleries unless explicitly requested and safe.
- Do not use camera or file access without user action and permission.
- Provide a secure deletion/replacement workflow.
- Consider malware scanning before staff access.

## 10. Native mobile app decision

Native Android/iOS development is a later investment, not an automatic next step after PWA.

### 10.1 Reasons to consider native apps

- Significant recurring mobile usage.
- Strong need for device-specific capabilities.
- Reliable push and background behavior requirements.
- Complex camera/document capture.
- Offline-first workflows with approved security controls.
- Field workforce workflows that benefit from device integration.
- Clear business value that exceeds development and maintenance costs.

### 10.2 Reasons to defer

- Core workflows are still changing rapidly.
- Mobile web/PWA meets user needs.
- Insufficient capacity to maintain multiple app releases.
- No measurable demand for native capabilities.
- Backend APIs and authorization contracts are not stable.
- Additional store-review, release and support overhead is not justified.

### 10.3 Technology options

Potential options include:

- React Native.
- Flutter.
- Native Android (Kotlin).
- Native iOS (Swift).

Select only after a technical and commercial comparison. Consider team skills, accessibility, plugin ecosystem, release lifecycle, device support, security, performance and total cost of ownership.

## 11. Native app architecture

If approved later:

```text
Android App / iOS App
        |
 Secure API Client
        |
 API Gateway / Versioned REST API
        |
 YCS Domain Services
        |
 PostgreSQL / Auth / Private Storage
        |
 Email / Payment / Notifications
```

Requirements:

- Use versioned API contracts.
- Share business rules on the server.
- Avoid duplicating sensitive business logic in mobile clients.
- Use typed API models.
- Handle API errors consistently.
- Support session expiry and revocation.
- Implement secure local storage.
- Use certificate/network security controls appropriate to the platform.
- Protect deep links and app links.
- Use signed, short-lived file access.
- Keep mobile app permissions minimal.
- Add crash reporting with PII redaction.
- Support staged releases and rollback/disable strategy where available.

## 12. Mobile app modules

### 12.1 Candidate app

Potential screens:

1. Welcome and language selection.
2. Sign up / login / verification.
3. Candidate dashboard.
4. Profile completion.
5. Education and experience.
6. Skills and preferences.
7. CV and document manager.
8. Job search and filters.
9. Job details.
10. Apply and application confirmation.
11. Application tracking.
12. Interview schedule.
13. Notifications.
14. Support and account settings.

### 12.2 Employer app

Potential screens:

1. Employer login.
2. Company dashboard.
3. Company verification status.
4. Vacancy requests.
5. Job status and approvals.
6. Authorized candidate shortlist.
7. Interview feedback.
8. Recruitment progress.
9. Invoices and payment status.
10. Support and account settings.

### 12.3 Internal YCS staff app

Potential screens:

1. Staff login and MFA.
2. Assigned tasks.
3. Announcements.
4. Attendance.
5. Leave/HR requests.
6. Recruitment assignments.
7. Staffing/field assignments.
8. Notifications.
9. Support and profile.

Sensitive HR, finance and admin screens must remain restricted by role and organization policy.

## 13. App store and distribution readiness

Before public native release:

- Establish YCS-controlled developer accounts.
- Verify current store registration requirements and fees.
- Prepare privacy policy and support contact.
- Complete data-safety/privacy disclosures accurately.
- Document permissions and their purpose.
- Prepare app icon, screenshots and store descriptions.
- Test store-specific authentication and payment policies.
- Review account deletion requirements.
- Establish release signing and key custody.
- Use staged rollout where supported.
- Maintain a process for urgent security updates.
- Keep app content and claims accurate.

Store policies and fees change. Verify current official requirements before submission. Do not assume that website payment rules and app-store payment rules are identical.

## 14. Internationalization and global expansion

### 14.1 Language roadmap

Initial:
- English.
- Bengali.
- Hindi.

Progressive future:
- Other Indian languages based on market demand and translation readiness.
- International languages when entering new countries.

Requirements:

- Store translation keys separately from business data.
- Avoid hardcoded UI text.
- Support Unicode and appropriate fonts.
- Handle locale-aware dates, numbers and currency.
- Allow longer translated labels without layout failure.
- Human-review legal, payroll and contractual translations.
- Maintain a language owner and review date for critical content.

### 14.2 Currency and localization

Initial currency: INR.

Future capability may include:

- Multi-currency display and transactions.
- Country-specific currency formatting.
- Exchange-rate source and timestamp.
- Currency conversion records.
- Country-specific tax and invoice rules.
- Local date/time formats.
- Country-specific address and phone formats.

Do not treat display currency conversion as an accounting conversion. Financial records must preserve the original transaction currency and the approved accounting conversion details.

## 15. Geographic and regulatory expansion

Expansion sequence:

1. West Bengal.
2. Major Indian metro cities.
3. Pan-India.
4. International markets only after separate readiness approval.

Before entering a new state/country, assess:

- Recruitment and staffing licensing.
- Employment and labor requirements.
- Payroll and statutory contributions.
- Tax and invoicing.
- Privacy and data protection.
- Data residency and cross-border transfers.
- Consumer and platform obligations.
- Immigration and overseas recruitment rules where applicable.
- Contract and dispute jurisdiction.
- Language and accessibility needs.
- Local support and operational capability.

International recruitment must remain inactive until all required country-specific legal, licensing, contract, immigration and operational requirements are reviewed and approved by qualified professionals.

## 16. Future product capabilities

Possible future modules, subject to business validation:

- Dedicated candidate mobile app.
- Employer mobile app.
- Internal staff/field workforce app.
- Advanced PWA push and offline capabilities.
- AI-assisted candidate/job recommendations with human oversight.
- Advanced talent CRM and talent pools.
- Workforce scheduling and shift management.
- Learning Management System (LMS).
- Digital signing integrations.
- Advanced partner portal and commission settlement.
- Multi-currency financial reporting.
- Public developer API and webhooks.
- Approved third-party integration marketplace.
- Advanced business intelligence and data warehouse.
- Multi-region infrastructure.
- Custom organization modules.

Do not add features solely because they are technically possible. Every expansion requires a defined user problem, business owner, cost estimate, risk assessment and acceptance criteria.

## 17. Feature flags and progressive rollout

Use feature flags to control future capabilities.

Requirements:

- Flags are server-controlled for protected functionality.
- Sensitive feature flags cannot be changed by ordinary users.
- Use role, environment and approved rollout percentage where supported.
- Default risky or unapproved features to disabled.
- Record who changed a flag and when.
- Provide a kill switch for unstable integrations.
- Do not use feature flags as a substitute for authorization.
- Remove obsolete flags after the rollout is complete.

Example feature identifiers:

```text
pwa_install_prompt
pwa_push_notifications
candidate_mobile_beta
employer_mobile_beta
staff_mobile_attendance
ai_candidate_recommendations
multi_currency
international_recruitment
advanced_partner_commissions
```

All future-only capabilities must remain disabled until approved.

## 18. API readiness for mobile

Before building native clients:

- Stabilize `/api/v1` contracts.
- Document endpoints with OpenAPI.
- Use consistent pagination and error formats.
- Add request validation.
- Apply rate limits.
- Use idempotency for retryable high-impact operations.
- Version breaking changes.
- Support token/session revocation.
- Audit sensitive operations.
- Enforce server-side RBAC and organization boundaries.
- Add mobile-specific API integration tests.
- Define compatibility policy for older app versions.

Do not create a separate weaker authorization path for mobile.

## 19. Mobile analytics and privacy

Collect only data needed to improve product reliability and usability.

Potential aggregate metrics:

- Mobile web sessions.
- PWA installation events.
- App version and crash rate.
- Screen performance.
- Workflow completion rate.
- Notification delivery outcomes.
- Offline/online transition frequency.

Rules:

- Respect consent and applicable privacy requirements.
- Avoid collecting CV content, identity data, message content or precise location by default.
- Do not collect contacts, photos or location unless a specific approved feature needs it.
- Explain permission requests in context.
- Provide a way to manage optional analytics preferences.
- Restrict access to analytics.
- Apply retention limits and redaction.
- Do not use analytics as an automated hiring decision mechanism.

## 20. Mobile QA and acceptance criteria

Test:

- Android and iOS browsers supported by YCS.
- PWA installation and removal.
- Service-worker update behavior.
- Cache cleanup on logout and account switching.
- Network loss and reconnection.
- Low-bandwidth performance.
- Form submission retry and duplicate prevention.
- File upload interruption and recovery.
- Push permission granted/denied/revoked.
- Notification privacy on lock screens.
- Session expiry and re-authentication.
- Device font scaling and accessibility.
- Deep links and external links if native apps exist.
- API compatibility across supported app versions.

Acceptance criteria for the responsive/PWA phase:

1. Core candidate and employer journeys work on mobile browsers.
2. Public pages are responsive and accessible.
3. PWA manifest and installability are validated on supported browsers.
4. Offline behavior is explicit and does not expose private data.
5. Logout removes user-specific cached content where applicable.
6. Push notifications are consent-based and privacy-aware if enabled.
7. No privileged action relies only on client-side checks.
8. Mobile performance is measured on representative devices.
9. Known browser limitations are documented.
10. PWA functionality can be disabled safely if it causes issues.

## 21. Mobile release and maintenance

For PWA:

- Version static assets.
- Test service-worker updates.
- Provide a safe cache invalidation strategy.
- Monitor install and error metrics.
- Document browser compatibility.
- Keep offline content minimal.

For native apps:

- Maintain development, beta and production distribution tracks.
- Protect signing credentials.
- Test upgrades from supported previous versions.
- Use staged rollout where available.
- Monitor crash and API compatibility.
- Maintain a minimum supported version policy.
- Plan urgent security updates.
- Keep app-store metadata and privacy disclosures current.

## 22. Roadmap

### Phase 1 — Responsive web (MVP)

- Responsive public website.
- Mobile-friendly candidate and employer portals.
- Mobile recruiter/admin essentials.
- Optimized forms and document upload.
- Touch-friendly navigation and dashboards.
- Mobile accessibility and performance checks.

### Phase 2 — PWA

- Manifest and icons.
- Service worker and controlled static caching.
- Offline public fallback.
- Installability testing.
- Safe update lifecycle.
- Optional push notifications after consent and compatibility review.

### Phase 3 — Mobile workflow refinement

- Improve candidate application experience.
- Improve recruiter review and interview workflows.
- Improve staff attendance and task workflows.
- Add mobile-specific dashboards and shortcuts based on usage evidence.

### Phase 4 — Native app feasibility

- Measure mobile usage and user demand.
- Identify device-specific requirements.
- Compare React Native, Flutter and native options.
- Estimate development, support, security and store costs.
- Approve or defer native development.

### Phase 5 — Native app release, if approved

- Build candidate app first if evidence supports it.
- Add employer/staff apps only when justified.
- Implement secure mobile sessions and push.
- Complete privacy, store and security review.
- Use controlled beta and staged production rollout.

### Phase 6 — Global and advanced expansion

- Additional languages and currencies.
- Country-specific legal/financial frameworks.
- Advanced mobile/offline workflows.
- Enterprise integrations and global infrastructure where justified.

## 23. Acceptance criteria

The mobile and expansion strategy is accepted when:

1. Responsive mobile support is treated as a launch requirement.
2. Core mobile workflows are documented by user role.
3. PWA capabilities and browser limitations are documented.
4. Service-worker caching rules exclude sensitive private data by default.
5. Logout and account-switching cache behavior is tested.
6. Push notification consent and privacy requirements are defined.
7. Mobile clients use the same server-side authorization as web.
8. Native development is subject to a documented feasibility decision.
9. API versioning and compatibility requirements are documented.
10. Global expansion features remain disabled until approved.
11. Mobile QA covers network, device, accessibility and privacy behavior.
12. Every future module has a business owner, cost estimate and acceptance criteria.

## 24. Claude Code execution prompt

```text
You are implementing the mobile-responsive and PWA foundation for the
Youthasia Consultancy Services (YCS) platform.

First inspect the current Next.js application, routes, layouts, authentication,
API contracts, design system, service-worker setup and responsive behavior.

NON-NEGOTIABLE RULES:
1. Responsive web is the first priority. Do not start a native app project.
2. Do not add PWA caching for private authenticated API responses by default.
3. Never cache CVs, identity documents, payroll records, contracts or private
   employer/recruiter data for offline use by default.
4. Do not store access tokens, OTPs or secrets in Cache Storage or ordinary
   browser local storage.
5. Do not request notification, camera, file or location permission without
   a clear user action and approved purpose.
6. Do not weaken server-side authorization for mobile layouts or clients.
7. Do not invent browser support, app-store requirements, provider features or costs.
8. Keep future-only features disabled unless explicitly approved.
9. Do not introduce a paid dependency or service without owner approval.
10. Preserve existing desktop functionality and design-system consistency.

STAGE A — READ-ONLY DISCOVERY
- Inspect responsive layouts and mobile navigation.
- Identify critical candidate, employer, recruiter and staff mobile workflows.
- Inspect forms, file uploads, tables and dashboards.
- Check existing manifest/service worker/cache behavior.
- Identify private routes and sensitive data types.
- Check API readiness and authorization boundaries.
- Produce a mobile usability and PWA gap report.
- Do not modify files.

STAGE B — APPROVAL
- Present proposed UI changes and PWA scope.
- Explain cache strategy and privacy risks.
- List browser/device assumptions.
- Identify any required dependencies or provider setup.
- Wait for approval.

STAGE C — IMPLEMENTATION
After approval:
- Improve responsive layouts for approved critical workflows.
- Ensure touch-friendly controls, forms and navigation.
- Add or correct PWA manifest and icons if approved.
- Add a minimal service worker with explicit cache allowlists.
- Add a public offline fallback.
- Ensure private API responses and sensitive documents are not cached.
- Ensure user-specific cache is cleared on logout/account switch where applicable.
- Add safe update behavior.
- Add notification consent flow only if approved and supported.
- Keep all privileged operations server-authorized.
- Document browser support and known limitations.

STAGE D — VALIDATION
- Run lint, typecheck, tests and production build.
- Test representative mobile viewport sizes.
- Test PWA installability on supported browsers.
- Test offline and reconnection behavior.
- Test logout, account switching and revoked access.
- Inspect browser storage for sensitive cached data.
- Test notification permission denied/revoked behavior if implemented.
- Confirm desktop workflows remain functional.
- Report tests not run and why.

DELIVERABLES
1. Mobile workflow and responsive audit.
2. Files changed.
3. PWA manifest/service-worker explanation.
4. Cache allowlist and denylist.
5. Privacy and permission behavior.
6. Browser/device test results.
7. Known limitations.
8. Native-app feasibility questions for future review.
9. Manual owner actions required.

Do not claim the PWA is secure or fully supported across devices without
documented tests on the selected target browsers.
```

## 25. Important notes

- PWA and native capabilities differ by browser, operating system and store policy. Verify current official documentation before implementation.
- Native app distribution, push services, monitoring and backend usage may create recurring costs.
- Sensitive data must not be cached offline by default.
- Location-based workforce features require a clear business purpose, transparent notice, appropriate consent/legal basis and restricted access.
- International recruitment, multi-currency accounting and cross-border data processing require separate legal and operational approval.
- This document is a product and technical roadmap, not legal advice.

---

**End of Document 27 — Mobile App, PWA & Future Expansion**
