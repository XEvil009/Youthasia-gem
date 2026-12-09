# 18 — Notifications & External Integrations
## Youthasia Consultancy Services (YCS)

**Document type:** Product, functional, technical and implementation specification  
**Status:** Implementation blueprint  
**Initial market:** West Bengal, India; progressive Pan-India expansion  
**Initial languages:** English, Bengali and Hindi  
**Initial currency:** INR  
**Architecture:** Modular monolith, API-first, provider-adapter pattern  
**Related documents:** Project Overview, Brand/UX, Authentication, RBAC, Candidate Portal, Jobs & Recruitment, Employer Portal, Interview & Matching, Staffing, HR & Payroll, Training, Partner Management, CRM/Support, Finance, Legal & Compliance, Admin Governance, Database Schema, API Contracts, Security & Privacy, DevOps, Testing, Backup & Monitoring.

---

## 1. Purpose

Build a centralized notification and integration platform that enables YCS to communicate reliably with candidates, employers, corporate clients, employees, partners, trainers and internal administrators.

The module must support in-app notifications and email in the MVP, with progressive support for WhatsApp Business messaging, SMS, web push, calendar/video services, cloud storage, payment events, social platforms and external business systems.

The platform must be:
- Event-driven, with notifications triggered by business events.
- Role-aware and recipient-aware.
- Consent-aware and preference-aware.
- Provider-independent through adapters.
- Secure, auditable and observable.
- Resilient to provider outages, throttling and delivery failures.
- Cost-conscious, with explicit approval before paid services are activated.

A notification being queued or accepted by a provider is not proof that a person read or acted on it. Store delivery and engagement states separately.

## 2. Scope and rollout

### 2.1 MVP
- In-app notification center.
- Transactional email.
- Email templates and localization.
- Notification preferences.
- Event-to-notification rules for core YCS workflows.
- Delivery queue and retry handling.
- Provider webhook processing.
- Notification history and delivery status.
- Admin notification templates and basic operational dashboard.
- Secure integration settings and secrets management.
- Basic calendar event links where useful.

### 2.2 Progressive capabilities
- WhatsApp Business Platform integration.
- SMS/OTP provider integration where required.
- Web push notifications.
- Advanced notification scheduling and digest delivery.
- Calendar provider OAuth integration.
- Video meeting provider integration.
- Cloud file provider integrations.
- CRM/HRMS/ERP/accounting integrations.
- Social media publishing/analytics using official APIs.
- Public REST API, webhooks, API keys and developer portal.
- Integration health dashboards and usage analytics.
- Multi-provider routing and failover where justified.

### 2.3 Excluded or restricted
- Bulk unsolicited marketing.
- Scraping social platforms or messaging services.
- Automated WhatsApp messaging outside approved business-platform rules.
- Sending sensitive documents as ordinary email attachments.
- Storing provider passwords or API secrets in frontend code.
- Claiming delivery or read status without provider evidence.
- Activating paid providers without owner approval.
- Building unsupported integrations through reverse-engineered/private APIs.

## 3. Communication channels

| Channel | MVP / phase | Primary use |
|---|---|---|
| In-app | MVP | Account, application, recruitment and operational alerts |
| Email | MVP | OTP, password reset, application and business communication |
| WhatsApp Business | Progressive | Approved templates, service updates and two-way support |
| SMS | Progressive | Time-sensitive transactional alerts where justified |
| Web push | Progressive | Browser notifications with explicit permission |
| Mobile push | Future | Native/PWA push where platform support permits |
| Calendar | Progressive | Interview and meeting invitations |
| Video meeting | Progressive | Interview/consultation links |
| Social platforms | Progressive | Approved publishing and analytics |
| Webhooks | MVP foundation | Secure event delivery to approved systems |
| REST API | MVP foundation | Controlled integration access |

## 4. Notification taxonomy

### 4.1 Categories
- `SECURITY`: login alerts, password changes, suspicious activity, account protection.
- `ACCOUNT`: registration, verification, profile completion and account status.
- `RECRUITMENT`: job applications, shortlist, interview, offer and placement updates.
- `EMPLOYER`: vacancy approval, candidate shortlist, recruitment progress and service updates.
- `STAFFING`: assignment, deployment, roster, attendance and workforce alerts.
- `HR`: onboarding, leave, attendance, policy acknowledgement and internal notices.
- `PAYROLL_FINANCE`: payslip availability, invoice, payment, refund and billing events.
- `TRAINING`: enrollment, schedule, attendance, assessment and completion.
- `PARTNER`: referral, verification, commission and partner activity.
- `SUPPORT`: ticket creation, response, escalation and closure.
- `LEGAL_COMPLIANCE`: contract, policy, document and compliance reminders.
- `SYSTEM`: planned maintenance, service notices and operational incidents.
- `MARKETING`: optional campaigns and newsletters, only under the approved consent model.

### 4.2 Priority
- `CRITICAL`: account security or urgent operational protection.
- `HIGH`: important workflow action or deadline.
- `NORMAL`: standard transactional update.
- `LOW`: informational update.
- `MARKETING`: optional promotional content.

Security alerts and mandatory service notices must not be disabled through ordinary marketing preferences. Their legal basis and delivery channels must be reviewed.

## 5. Event-driven notification architecture

### 5.1 Flow

1. A business module completes a state-changing action.
2. The module writes its business data and an outbox event in the same database transaction.
3. A background worker claims the event.
4. The notification rules engine determines recipients, category, channels and template.
5. User preferences, consent, locale and channel eligibility are evaluated.
6. A notification record and delivery jobs are created.
7. Channel adapters submit messages to providers.
8. Provider responses and webhooks update delivery state.
9. Failures are retried or moved to a dead-letter queue.
10. Admins can inspect delivery health without seeing unnecessary personal content.

### 5.2 Transactional outbox
Use a transactional outbox to avoid the dual-write problem between business data and notification events.

Recommended fields:
- Event UUID.
- Event type and schema version.
- Aggregate type and ID.
- Tenant/organization ID where applicable.
- Minimal payload.
- Occurred timestamp.
- Processing status.
- Retry count and next retry time.
- Correlation ID.
- Created and processed timestamps.

Do not place passwords, OTP values, access tokens, full identity numbers or document contents in event payloads.

### 5.3 Event naming
Use stable namespaced events, for example:
- `auth.user_registered`
- `auth.email_verified`
- `auth.password_reset_requested`
- `security.new_login_detected`
- `candidate.application_submitted`
- `candidate.application_status_changed`
- `recruitment.interview_scheduled`
- `recruitment.interview_rescheduled`
- `recruitment.offer_issued`
- `employer.job_submitted`
- `employer.job_approved`
- `staffing.assignment_created`
- `staffing.shift_changed`
- `hr.leave_decision_recorded`
- `payroll.payslip_published`
- `finance.invoice_issued`
- `finance.payment_succeeded`
- `finance.refund_updated`
- `training.session_changed`
- `partner.referral_status_changed`
- `support.ticket_updated`
- `legal.contract_expiry_approaching`
- `legal.document_review_required`
- `compliance.task_overdue`
- `system.maintenance_scheduled`

Events must be versioned when their payload schema changes incompatibly.

## 6. Notification lifecycle and delivery states

### 6.1 Notification states
`CREATED`, `QUEUED`, `SCHEDULED`, `PROCESSING`, `PARTIALLY_SENT`, `SENT`, `FAILED`, `CANCELLED`, `EXPIRED`.

### 6.2 Channel delivery states
`PENDING`, `SUBMITTED`, `ACCEPTED_BY_PROVIDER`, `DELIVERED`, `READ`, `BOUNCED`, `REJECTED`, `FAILED`, `SUPPRESSED`, `UNKNOWN`.

Only use `READ` when a provider supplies a reliable read receipt and its use is permitted. Email open tracking is not a reliable proof of reading and should not be treated as such.

### 6.3 Idempotency
- Each delivery job must have a deterministic idempotency key.
- Duplicate events must not send duplicate messages.
- Provider webhook events must be deduplicated.
- Retried jobs must reuse the original logical delivery ID.
- Financial notifications must be triggered from verified payment state, not from browser redirects.

## 7. Recipient resolution and preference engine

### 7.1 Recipient types
- Individual user.
- Candidate.
- Employee.
- Employer user.
- Corporate organization contact.
- Partner user.
- Trainer/student.
- Internal staff member.
- Admin role or authorized department group.

### 7.2 Recipient resolution
Rules must resolve recipients from authoritative business records. Examples:
- Candidate application update → application owner.
- Employer vacancy update → authorized employer users.
- Interview invite → candidate and assigned interview participants.
- Staff assignment update → assigned worker and authorized manager.
- Invoice notification → billing contacts with permission.
- Compliance task → assigned owner and escalation roles.

Do not send to every user in an organization by default. Use explicit recipient lists or approved role-based routing.

### 7.3 Preferences
Users may configure:
- In-app enabled.
- Email enabled for eligible categories.
- WhatsApp enabled for eligible categories.
- SMS enabled for eligible categories.
- Push enabled.
- Quiet hours and timezone.
- Digest preference for non-urgent messages.
- Marketing consent separately.

Preference evaluation must distinguish:
1. Mandatory/security communication.
2. Transactional service communication.
3. Optional marketing communication.

Do not suppress mandatory security or legally required messages solely because a user disabled marketing. Do not send optional marketing without a valid consent/permission basis.

### 7.4 Quiet hours
- Store IANA timezone, not only UTC offset.
- Apply quiet hours to eligible non-urgent categories.
- Critical security alerts can bypass quiet hours under approved policy.
- Avoid delaying interview or operational alerts past their useful deadline.
- Show the scheduled delivery time in the user's local timezone where possible.

## 8. Localization and template management

### 8.1 Supported languages
Launch:
- English (`en`)
- Bengali (`bn`)
- Hindi (`hi`)

Later: additional Indian and international languages through translation packs.

### 8.2 Template fields
- Template code and version.
- Event type.
- Channel.
- Locale.
- Subject and body.
- Approved variable schema.
- Required/optional classification.
- Status: draft, review, approved, active, retired.
- Reviewer and approval timestamp.
- Provider-specific metadata.
- Created/updated timestamps.

### 8.3 Template rules
- Use allowlisted variables, not arbitrary runtime object interpolation.
- Escape untrusted user-generated content.
- Validate required variables before queueing.
- Preview each locale and channel.
- Maintain version history.
- Require approval before activation.
- Keep email HTML accessible and responsive.
- Include a plain-text email alternative.
- Use consistent YCS brand identity.
- Avoid exposing confidential hiring, legal or financial details in subject lines.

### 8.4 Translation governance
- Maintain one source-language template and reviewed translations.
- Human review is required for legal, financial, security and consent-related messages.
- If a translation is missing, use a configured fallback locale and record that fallback.
- Never silently machine-translate legal terms and present them as legally reviewed.

## 9. Email integration

### 9.1 Provider
Use Resend as the initial transactional email provider, subject to current pricing, account eligibility, domain verification, terms and owner approval. Keep the adapter provider-independent.

### 9.2 Email categories
- Email verification/OTP.
- Password reset.
- New login/security alert.
- Application confirmation and status updates.
- Interview invitation/reschedule/cancellation.
- Employer vacancy and recruitment updates.
- Contract/document reminders.
- Invoice and payment notifications.
- Support ticket updates.
- Training and partner updates.
- Approved newsletters and marketing.

### 9.3 Domain configuration
When YCS custom domain is configured:
- Verify sending domain.
- Configure SPF.
- Configure DKIM.
- Configure DMARC with a monitored rollout.
- Use a dedicated transactional sender/subdomain if appropriate.
- Configure bounce and complaint webhooks.
- Keep sender identity and reply-to addresses controlled.

Suggested addresses, only after domain setup:
- `info@...`
- `contact@...`
- `jobs@...`
- `support@...`
- `notifications@...`

Never invent or hardcode a domain before it is confirmed.

### 9.4 Email security
- OTP and reset links must be short-lived and single-use.
- Never include passwords or raw access tokens in ordinary logs.
- Avoid sending sensitive documents as attachments.
- Use authenticated links to view private content.
- Rate-limit verification and reset email requests.
- Handle bounces and complaints to protect sender reputation.

## 10. WhatsApp Business integration

### 10.1 Integration model
Use the official WhatsApp Business Platform or an approved provider. Do not automate consumer WhatsApp accounts or use unofficial scraping/browser automation.

### 10.2 Use cases
- Candidate application status.
- Interview reminders and approved schedule updates.
- Employer recruitment progress.
- Support conversations.
- Document/contract reminders with secure portal links.
- Opt-in service updates.
- Approved promotional messages only with the required consent and template category.

### 10.3 Requirements
- Obtain and record appropriate opt-in.
- Store consent source, timestamp, purpose and policy version.
- Respect opt-out and provider policy.
- Use approved message templates when required.
- Apply conversation-window and template rules according to current platform policy.
- Validate phone numbers and country codes.
- Provide a clear support/contact route.
- Keep message content minimal.
- Link to authenticated YCS pages for private data.
- Process delivery, read and failure webhooks.
- Protect webhook signatures and deduplicate events.

### 10.4 Controls
- Per-user and per-organization rate limits.
- Template approval status.
- Cost estimates and usage reporting.
- Provider quality/error monitoring.
- Opt-out suppression list.
- Admin kill switch.
- No bulk messaging to scraped or purchased contact lists.

## 11. SMS integration

SMS is a progressive channel, not a mandatory launch dependency.

Use only a reputable provider with suitable India coverage and current regulatory support. Verify applicable sender IDs, template registration, DLT or other telecom requirements with the provider and qualified professionals before production use.

Use cases:
- Critical service updates.
- Interview reminders where email/in-app is insufficient.
- OTP only if the authentication design selects SMS as a supported factor.

Controls:
- Message length and encoding awareness.
- Country-specific routing.
- Delivery receipts.
- Rate limits and abuse prevention.
- Cost monitoring.
- Consent and preference handling.
- Avoid sensitive personal or financial information.

## 12. Web push and browser notifications

Progressive capability:
- Request permission only after explaining value.
- Never show repeated permission prompts.
- Store push subscription securely.
- Support subscription expiry and revocation.
- Use service worker with minimal payload.
- Do not include sensitive candidate, payroll or legal details in lock-screen text.
- Provide notification settings and unsubscribe controls.
- Respect browser and operating-system permission state.

## 13. Calendar and interview integrations

### 13.1 MVP
- Generate downloadable `.ics` calendar invitations where appropriate.
- Include interview title, time, timezone, duration, location or approved meeting link.
- Include organizer and attendee information only as authorized.
- Support reschedule and cancellation updates.

### 13.2 Progressive OAuth integration
Potential providers:
- Google Calendar.
- Microsoft Outlook/Calendar.

Requirements:
- Use official OAuth authorization flows.
- Request minimum scopes.
- Encrypt refresh tokens.
- Support disconnect/revoke.
- Handle token refresh and revoked access.
- Do not request full mailbox access for calendar-only features.
- Store external event IDs and sync status.
- Avoid duplicate calendar events with idempotency keys.

## 14. Video meeting integrations

Potential providers include Google Meet, Microsoft Teams and other approved services.

Requirements:
- Create meeting only after an authorized user action or approved workflow.
- Use provider OAuth/API and current terms.
- Store meeting URL in protected records.
- Show links only to authorized participants.
- Do not expose meeting links on public job pages.
- Handle cancellation, rescheduling and provider failure.
- Provide manual meeting-link fallback.
- Do not record interviews by default.
- If recording/transcription is later introduced, require explicit legal/privacy review, participant notice and access/retention controls.

## 15. Cloud storage and document integrations

Possible integrations:
- Supabase Storage.
- Cloudflare R2.
- Approved enterprise cloud storage providers in future.

Requirements:
- Keep YCS document registry as the canonical metadata source.
- Use private object storage for candidate, employee, employer and legal files.
- Use signed URLs with short expiry.
- Validate upload metadata and file content.
- Log access and sharing.
- Do not sync private documents to a third party without an approved purpose and data-processing review.
- Provide a controlled provider migration path.

## 16. Payment and finance integrations

Razorpay is the initial payment provider from the Finance specification.

Notification triggers must originate from verified server-side payment events:
- Payment succeeded.
- Payment failed.
- Refund initiated/updated/completed.
- Invoice issued/overdue.
- Subscription status changed, if subscriptions are enabled.

Requirements:
- Verify webhook signatures.
- Deduplicate provider event IDs.
- Reconcile payment state with the Finance module.
- Never treat a client-side redirect as proof of payment.
- Never include card/bank secrets in notifications.
- Do not expose full transaction-sensitive information to unauthorized recipients.
- Financial notifications must link to authenticated invoice/payment pages.

## 17. Social media integrations

Platforms may include Facebook, Instagram, LinkedIn, X, Telegram and Google Business Profile, depending on official API access and YCS business requirements.

### 17.1 MVP
- Public profile links.
- Click-to-contact links.
- Admin-managed social links and share metadata.

### 17.2 Progressive
- Approved post publishing.
- Scheduled content.
- Supported comments/messages management.
- Basic analytics.
- Campaign link tracking where lawful and consented.

### 17.3 Rules
- Use official APIs and approved scopes.
- Respect platform terms, rate limits and user permissions.
- No scraping or credential sharing.
- Encrypt OAuth tokens and support revocation.
- Keep a content approval workflow.
- Do not auto-publish legal, hiring or sensitive claims without human approval.
- Clearly distinguish organic content from paid campaigns in internal reporting.

## 18. External business systems and developer integrations

Future integration categories:
- CRM.
- HRMS.
- ERP.
- Accounting software.
- E-signature providers.
- Identity/business verification services.
- Job distribution boards.
- Learning management systems.
- Analytics and support platforms.

Integration process:
1. Business owner defines use case and data scope.
2. Security/privacy review evaluates provider and data transfer.
3. Legal review checks contract, processing terms and jurisdiction.
4. Admin approves provider and cost.
5. Technical owner configures credentials and scopes.
6. Integration is tested in sandbox/staging.
7. Production access is approved.
8. Monitoring, rotation and incident response are enabled.

Do not connect a provider simply because an API exists. Verify availability, pricing, data location, retention, security, terms and support.

## 19. Integration adapter architecture

Use provider adapters behind stable internal interfaces.

Suggested interfaces:
- `EmailProvider.send(message)`
- `WhatsAppProvider.sendTemplate(message)`
- `SmsProvider.send(message)`
- `PushProvider.send(subscription, payload)`
- `CalendarProvider.createEvent(event)`
- `CalendarProvider.updateEvent(event)`
- `CalendarProvider.cancelEvent(event)`
- `VideoProvider.createMeeting(request)`
- `StorageProvider.createUploadIntent(request)`
- `StorageProvider.createDownloadLink(request)`
- `PaymentProvider.verifyWebhook(request)`
- `SocialProvider.publish(content)`

Each adapter must:
- Validate input.
- Return normalized results.
- Map provider errors to internal error codes.
- Support timeouts and bounded retries.
- Avoid logging secrets or full message bodies.
- Expose health/latency metrics.
- Support sandbox/test mode where available.
- Be independently replaceable.

Do not leak provider-specific response formats into core business modules.

## 20. Queueing, retries and failure handling

### 20.1 Queue requirements
- Durable job storage.
- Worker concurrency limits.
- Per-provider rate limits.
- Priority queues for critical alerts.
- Scheduled delivery.
- Retry with exponential backoff and jitter.
- Dead-letter queue.
- Manual retry after investigation.
- Idempotent processing.
- Queue age and throughput metrics.

### 20.2 Retry policy
Retry only transient failures such as temporary provider errors, network timeouts and rate limits. Do not repeatedly retry invalid addresses, rejected templates, revoked credentials or permanent policy failures.

### 20.3 Failure states
Record:
- Internal error code.
- Provider error code (safe subset).
- Retryable flag.
- Attempt count.
- Next retry time.
- Final failure time.
- Resolution note.

### 20.4 Fallback
- If email fails, show in-app status where possible.
- Do not automatically switch to SMS/WhatsApp unless the user has a valid channel permission/consent and the event policy allows it.
- If a calendar API fails, provide an `.ics` fallback.
- If video meeting creation fails, allow an authorized user to enter a manual link.
- If a provider is down, pause or degrade the affected integration without blocking unrelated YCS workflows.

## 21. Webhooks

### 21.1 Inbound webhook security
- Verify provider signature using raw request body and configured secret.
- Validate timestamp/replay window where provider supports it.
- Deduplicate provider event IDs.
- Apply request size limits.
- Reject malformed payloads.
- Store only the minimum payload/evidence needed.
- Do not trust webhook data until signature verification succeeds.
- Process asynchronously after durable receipt.

### 21.2 Outbound webhooks
Future external customer/partner integrations may subscribe to approved events.

Requirements:
- Per-tenant webhook endpoints.
- HTTPS only.
- Endpoint verification.
- Signed payloads using HMAC or equivalent.
- Timestamp and replay protection.
- Secret rotation.
- Event allowlists.
- Retry and dead-letter handling.
- Delivery logs and manual replay with permission.
- Rate limits and endpoint disable controls.
- No sensitive payload by default; send references and require authenticated API retrieval.

## 22. API and database model

Use REST under `/api/v1`. The following schema is a logical baseline; reconcile with Document 20 and existing tables before migration.

### 22.1 Notifications
**`notification_events`**
- `id`, `event_type`, `schema_version`
- `aggregate_type`, `aggregate_id`
- `organization_id`, `correlation_id`
- `payload_minimal`, `occurred_at`
- `processing_status`, `created_at`, `processed_at`

**`notifications`**
- `id`, `recipient_user_id`, `organization_id`
- `category`, `priority`, `title`, `body`
- `action_url`, `locale`
- `read_at`, `expires_at`, `created_at`

**`notification_deliveries`**
- `id`, `notification_id`, `channel`
- `provider`, `provider_message_id`
- `delivery_status`, `attempt_count`
- `last_error_code`, `next_attempt_at`
- `submitted_at`, `delivered_at`, `read_at`
- `idempotency_key`

**`notification_preferences`**
- `id`, `user_id`, `category`
- `in_app_enabled`, `email_enabled`
- `whatsapp_enabled`, `sms_enabled`, `push_enabled`
- `quiet_hours_start`, `quiet_hours_end`, `timezone`
- `updated_at`

**`notification_suppressions`**
- `id`, `user_id` or normalized destination reference
- `channel`, `reason`, `source`
- `created_at`, `expires_at`

### 22.2 Templates
**`notification_templates`**
- `id`, `template_code`, `event_type`, `channel`, `locale`
- `version`, `subject`, `body_text`, `body_html`
- `variables_schema`, `status`
- `approved_by`, `approved_at`, `created_at`

**`notification_template_events`**
- `id`, `template_id`, `event_type`
- `actor_id`, `event_snapshot`, `created_at`

### 22.3 Queue and provider webhooks
**`outbox_events`**
- `id`, `event_type`, `schema_version`
- `aggregate_type`, `aggregate_id`, `payload_minimal`
- `status`, `attempt_count`, `next_attempt_at`
- `correlation_id`, `created_at`, `processed_at`

**`provider_webhook_events`**
- `id`, `provider`, `provider_event_id`
- `event_type`, `signature_valid`
- `payload_minimal`, `received_at`, `processed_at`
- `processing_status`, `error_code`

**`notification_schedules`**
- `id`, `notification_id`, `scheduled_at`
- `timezone`, `status`, `created_by`

### 22.4 Integrations
**`integration_providers`**
- `id`, `provider_code`, `display_name`, `category`
- `environment`, `status`, `health_status`
- `configuration_reference`, `approved_by`, `approved_at`

**`integration_connections`**
- `id`, `provider_id`, `organization_id`
- `connection_status`, `scopes`
- `secret_reference`, `connected_by`, `connected_at`
- `last_health_check_at`, `disconnected_at`

**`integration_sync_jobs`**
- `id`, `connection_id`, `job_type`
- `status`, `attempt_count`, `next_attempt_at`
- `last_error_code`, `started_at`, `completed_at`

**`integration_audit_events`**
- `id`, `connection_id`, `actor_id`, `action`
- `safe_metadata`, `created_at`

### 22.5 Webhooks and API access
**`webhook_subscriptions`**
- `id`, `organization_id`, `endpoint_url`
- `event_allowlist`, `status`, `secret_reference`
- `created_by`, `created_at`, `last_delivery_at`

**`webhook_deliveries`**
- `id`, `subscription_id`, `event_id`
- `attempt_count`, `status`, `response_status`
- `next_attempt_at`, `created_at`, `delivered_at`

**`api_clients`**
- `id`, `organization_id`, `client_name`
- `key_hash`, `scopes`, `status`
- `created_by`, `created_at`, `last_used_at`, `expires_at`

Store secret references in a secrets manager or encrypted server-side configuration. Never store raw API keys in browser-readable tables.

## 23. API endpoints

### 23.1 User notifications
- `GET /notifications`
- `GET /notifications/unread-count`
- `POST /notifications/{id}/read`
- `POST /notifications/read-all`
- `GET /notification-preferences`
- `PUT /notification-preferences`
- `POST /notification-preferences/test-delivery`

### 23.2 Admin templates and delivery
- `GET /admin/notification-templates`
- `POST /admin/notification-templates`
- `POST /admin/notification-templates/{id}/submit-review`
- `POST /admin/notification-templates/{id}/approve`
- `POST /admin/notification-templates/{id}/activate`
- `GET /admin/notification-deliveries`
- `POST /admin/notification-deliveries/{id}/retry`
- `GET /admin/notification-queue/health`

### 23.3 Integrations
- `GET /admin/integrations`
- `POST /admin/integrations/{provider}/connect`
- `POST /admin/integrations/{id}/disconnect`
- `POST /admin/integrations/{id}/test`
- `GET /admin/integrations/{id}/health`
- `GET /admin/integrations/{id}/usage`
- `POST /webhooks/{provider}`

### 23.4 External developer API (progressive)
- `POST /developer/api-clients`
- `GET /developer/api-clients`
- `POST /developer/api-clients/{id}/rotate`
- `POST /developer/webhook-subscriptions`
- `GET /developer/webhook-deliveries`
- `POST /developer/webhook-deliveries/{id}/replay`

All endpoints require authentication, scopes, rate limits and audit controls appropriate to the operation.

## 24. Admin dashboards and operational tools

### 24.1 Notification operations
- Total queued, sent, delivered and failed.
- Delivery rate by provider/channel.
- Queue age and backlog.
- Bounce/complaint rate.
- Retry and dead-letter counts.
- Template usage and error rates.
- Cost/usage estimate where provider data is available.

### 24.2 Integration operations
- Provider connection status.
- Last successful health check.
- API latency and error rate.
- Token expiry/revocation alerts.
- Webhook delivery status.
- Usage quotas and cost warnings.
- Integration-specific kill switch.

### 24.3 Access restrictions
- Support agents can inspect delivery status but not secrets.
- Template editors cannot approve their own high-risk templates by default.
- Only authorized admins can connect/disconnect providers.
- Finance may view usage/cost reports without seeing message contents.
- Super Admin actions are audited.

## 25. Security and privacy

- Store provider secrets in a managed secrets store or encrypted server-side secret configuration.
- Never expose secrets in client bundles, source maps, logs or API responses.
- OAuth uses state, nonce/PKCE where applicable and strict redirect URI validation.
- Encrypt refresh tokens and rotate credentials.
- Apply least-privilege OAuth scopes.
- Verify all provider webhooks.
- Rate-limit send endpoints and OTP requests.
- Protect against notification spam and account enumeration.
- Escape template variables to prevent HTML injection.
- Use safe URL allowlists for action links.
- Avoid sensitive content in lock-screen, email subject and messaging previews.
- Respect consent, opt-out and suppression records.
- Maintain provider data-processing and retention review.
- Audit template changes, provider connections, secret rotations and manual retries.
- Support incident disablement for a compromised provider connection.
- Redact personal data from logs and metrics.

## 26. Observability and service reliability

Monitor:
- Queue depth and oldest job age.
- Event processing latency.
- Delivery latency by channel/provider.
- Provider API error rate.
- Webhook verification failures.
- Retry and dead-letter queue growth.
- Email bounce and complaint signals.
- WhatsApp template rejection and quality indicators where available.
- OAuth token expiry and connection health.
- Integration cost/usage where available.

Set alerts for:
- Critical queue backlog.
- Provider outage.
- Abnormal send volume.
- Sudden bounce/complaint increase.
- Invalid webhook signature spike.
- Credential expiry/revocation.
- Repeated delivery failure.
- Unexpected spend or quota exhaustion.

Create an incident runbook with provider disablement, credential rotation, queue pause/replay and user communication steps.

## 27. Performance and cost controls

- Batch non-urgent notifications where appropriate.
- Use digests for low-priority updates only where users opt in.
- Avoid sending multiple messages for one state change.
- Apply provider-specific rate limits.
- Cache approved templates safely.
- Use asynchronous workers.
- Set per-channel budgets and usage alerts.
- Estimate cost before enabling paid channels.
- Keep development/staging separate from production credentials.
- Use provider sandbox/test modes where available.
- Require YCS owner approval for paid plans, additional message volume and new integrations.

Do not assume that a provider's free tier or pricing remains unchanged. Verify current plan, quotas, geographic availability and terms at implementation time.

## 28. Testing and acceptance criteria

### 28.1 Unit tests
- Event-to-recipient resolution.
- Category and preference evaluation.
- Consent and opt-out suppression.
- Quiet-hour and timezone calculation.
- Template variable validation and escaping.
- Locale fallback.
- Idempotency key generation.
- Retry/backoff classification.
- Provider error normalization.
- Webhook signature validation and deduplication.

### 28.2 Integration tests
- Business transaction creates outbox event.
- Worker processes event exactly once logically.
- In-app notification appears for the correct user.
- Email provider sandbox receives expected template.
- Bounce webhook updates delivery state.
- Duplicate webhook does not duplicate state changes.
- WhatsApp opt-out suppresses future optional messages.
- Calendar event creation and cancellation are idempotent.
- Payment webhook generates finance notification only after verification.
- Provider outage retries transient errors and dead-letters permanent errors.
- Integration disconnect stops future calls safely.

### 28.3 Security tests
- User cannot view another user's notifications.
- Organization user cannot access another organization's integration.
- API secrets never appear in frontend payloads or logs.
- Invalid webhook signature is rejected.
- Replay webhook is deduplicated.
- User cannot send messages to arbitrary recipients through public API.
- Unapproved template cannot be activated.
- Marketing message is blocked without required consent.
- Private meeting link is not exposed publicly.
- Rate limits prevent notification abuse.

### 28.4 Acceptance criteria
1. Core events generate correct in-app notifications.
2. Transactional email works in provider sandbox and approved production configuration.
3. Notification preferences are enforced by category and channel.
4. Optional marketing respects consent and suppression.
5. Delivery states distinguish provider acceptance from actual delivery.
6. Retries and dead-letter handling are operational.
7. Webhooks are verified and idempotent.
8. Templates are localized, versioned and approval-controlled.
9. Provider credentials are never exposed to clients.
10. Admin can monitor queues and provider health.
11. Provider outages do not block unrelated business workflows.
12. Critical notifications have a documented fallback policy.
13. Audit logs capture privileged integration actions.
14. Core tests, typecheck, lint and production build pass.

## 29. Phased implementation roadmap

### Phase 1 — Notification foundation
- Event catalogue.
- Transactional outbox.
- Background worker.
- In-app notification center.
- Email adapter and transactional templates.
- Notification preferences.
- Delivery logs, retry and dead-letter queue.
- Provider webhook foundation.

### Phase 2 — Operational communication
- Interview `.ics` invitations.
- Contract/document/compliance reminders.
- Admin template management.
- Localization for English, Bengali and Hindi.
- Queue and delivery dashboard.
- Basic integration settings and health checks.

### Phase 3 — Messaging and scheduling
- WhatsApp Business integration.
- SMS integration if justified.
- Web push.
- Calendar OAuth.
- Video meeting integration.
- Provider usage and cost reporting.

### Phase 4 — Ecosystem integrations
- Social publishing through official APIs.
- CRM/HRMS/ERP/accounting integrations.
- External REST API and API clients.
- Outbound webhooks.
- Developer portal and integration marketplace foundation.

## 30. Implementation instructions for Claude Code

Before coding:
1. Inspect the existing repository, architecture and all relevant project specifications.
2. Identify current notification, email, auth, interview, finance, HR, support and audit services.
3. Map business events and authoritative recipient sources.
4. Confirm provider choices, account access, current pricing, quotas, terms and regional support.
5. Define event schemas and transactional outbox.
6. Define notification category, consent and preference matrix.
7. Define secret-management and webhook threat model.
8. Produce migrations and test plan before implementing provider calls.

Implementation order:
1. Create event catalogue and versioned event schemas.
2. Implement transactional outbox and worker.
3. Implement in-app notification records and user APIs.
4. Implement preferences, quiet hours and recipient resolution.
5. Implement email adapter and localized templates.
6. Implement delivery records, retries and dead-letter queue.
7. Implement provider webhook verification and deduplication.
8. Build admin template and delivery dashboards.
9. Add calendar `.ics` generation.
10. Add progressive provider adapters only after owner approval.
11. Add observability, security and integration tests.
12. Document operational runbooks and costs.

### Non-negotiable engineering rules
- Business modules must not call email/WhatsApp providers directly.
- Use outbox events and background workers for reliable delivery.
- Never send duplicate messages for a retried event.
- Never trust unverified provider webhooks.
- Never expose provider secrets to frontend code.
- Never send optional marketing without required consent.
- Never use unofficial WhatsApp or social-media automation.
- Never claim “delivered” based only on provider acceptance.
- Never include passwords, OTPs, tokens or sensitive documents in logs or message previews.
- Never create calendar/video events without authorized workflow and access controls.
- Never enable a paid provider without explicit owner approval.
- Never assume current provider pricing, free tier or API availability.
- Never block core business operations because an optional notification provider is down.

### Claude Code master prompt

> Implement the YCS Notifications & External Integrations module using this specification and the existing repository architecture. First inspect current auth, RBAC, organization, candidate, employer, recruitment, interview, staffing, HR, finance, training, partner, support and audit modules. Map authoritative event sources and recipient relationships. Reuse existing user and organization records; do not create duplicate sources of truth.
>
> Build a transactional outbox, durable background worker, event catalogue, in-app notification center, recipient resolution, category/channel preferences, quiet hours, localized versioned templates, transactional email adapter, delivery tracking, retries, dead-letter handling and verified provider webhooks. Use provider adapters so core business modules remain provider-independent.
>
> Enforce consent and suppression for optional marketing, least-privilege access, rate limits, idempotency and secret isolation. Do not expose API credentials to the browser. Do not trust client redirects as payment proof or unverified webhook payloads. Do not use unofficial social or messaging automation.
>
> Implement only the MVP provider integrations first. Treat WhatsApp, SMS, push, calendar OAuth, video, social and third-party business systems as progressive integrations requiring provider due diligence and YCS owner approval. Verify current pricing, terms, quotas and regional availability before enabling any paid service.
>
> Add unit, integration, webhook, security and end-to-end tests. Run lint, typecheck, tests and production build. Report migrations, environment variables, secrets required, provider account dependencies, costs to verify, operational runbooks and known limitations. Do not claim completion for unimplemented or untested features.

## 31. Launch checklist

- [ ] Event catalogue and ownership are documented.
- [ ] Transactional outbox and worker are durable and monitored.
- [ ] In-app notifications are permission-filtered.
- [ ] Email domain authentication is configured and tested.
- [ ] Transactional templates are reviewed in English, Bengali and Hindi.
- [ ] Marketing consent and unsubscribe/suppression are tested.
- [ ] Provider webhooks verify signatures and deduplicate events.
- [ ] Retry and dead-letter workflows are tested.
- [ ] Secrets are stored outside source code and client bundles.
- [ ] Admin roles and integration permissions are reviewed.
- [ ] Queue health and provider outage alerts are enabled.
- [ ] Paid channel budgets and owner approvals are recorded.
- [ ] Privacy and provider data-processing reviews are completed.
- [ ] Staff know how to pause a compromised integration.
- [ ] Production smoke tests pass.

---

**End of Document 18 — Notifications & External Integrations**
