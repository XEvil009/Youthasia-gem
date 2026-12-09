# 15 — Support, CRM & Lead Management
## Youthasia Consultancy Services (YCS)

**Document type:** Product, functional, technical and implementation specification  
**Status:** Implementation blueprint  
**Initial market:** West Bengal, India → selected metro cities → Pan-India  
**Initial currency:** INR  
**Architecture:** Modular monolith, API-first, role-based access control  
**Related documents:** Project Overview, Authentication & Verification, RBAC, Candidate Portal, Job & Recruitment, Employer & Corporate Portals, Interview & Matching, Staffing, Training, Partner Management, Payments & Accounting, Notifications, Admin Governance, Database Schema, API Contracts, Security & Privacy.

---

## 1. Purpose

Build a unified Support, CRM & Lead Management module for YCS to capture enquiries, manage prospective business relationships, coordinate follow-ups and provide structured customer support.

The module has three connected but distinct domains:

1. **Lead Management:** captures and qualifies potential candidates, employers, corporate clients, partners, training learners and business opportunities.
2. **CRM:** maintains business contacts, organizations, relationship history, tasks, communication records and sales/service pipeline.
3. **Support/Helpdesk:** manages customer and internal support tickets from submission to resolution.

The module must connect to Candidate, Employer, Recruitment, Staffing, Training, Partner, Finance and Notification modules without duplicating their source-of-truth records.

## 2. MVP scope

### 2.1 Lead Management
- Lead capture from website forms, contact channels and authorized internal users.
- Lead categories and configurable source tracking.
- Lead assignment to authorized staff.
- Basic pipeline and status transitions.
- Follow-up tasks, due dates and reminders.
- Qualification, conversion and rejection reasons.
- Duplicate detection and merge/relink workflow.
- Basic notes, tags and attachments.
- Lead search, filters and reports.
- CSV export for authorized roles with audit logging.

### 2.2 CRM
- Contact and organization relationship records.
- Link to canonical candidate, employer, partner or training records.
- Interaction timeline and communication history.
- Tasks, reminders and internal notes.
- Basic sales/service pipeline.
- Account ownership and team visibility.
- Contact preferences and consent metadata.
- Relationship dashboard and reports.

### 2.3 Support
- Public contact/enquiry submission.
- Authenticated ticket submission from dashboards.
- Ticket reference number and confirmation.
- Categories, priority, assignment and status.
- Internal and customer-visible replies.
- Attachments with private storage.
- SLA target metadata and overdue indicators.
- Ticket history, reopen and escalation.
- Feedback after resolution.
- Admin support dashboard and reports.

### 2.4 Not included in MVP
- Full marketing automation platform.
- Predictive lead scoring or automated decisions.
- AI-generated outbound campaigns.
- Bulk unsolicited email/WhatsApp messaging.
- Complex sales forecasting.
- Omnichannel call-centre telephony.
- Advanced chatbot that makes commitments on behalf of YCS.
- External CRM synchronization without a reviewed integration plan.

## 3. Domain boundaries and source of truth

Do not treat this module as the owner of every person or organization record.

| Domain | Source of truth | CRM/Lead module role |
|---|---|---|
| User identity and login | Authentication | Read verified identity reference |
| Candidate profile and CV | Candidate Portal | Link to candidate record |
| Employer and company users | Employer Portal | Link to employer organization |
| Job and application | Recruitment | Link to job/application |
| Staffing requirement and deployment | Staffing | Link to staffing request |
| Learner and course enrollment | Training | Link to training records |
| Partner profile and referral | Partner Management | Link to partner/referral |
| Invoice, payment and ledger | Finance | Link to financial reference/status |
| Support ticket | Support module | Own ticket lifecycle |
| Lead | Lead module | Own pre-conversion lead lifecycle |
| CRM interaction | CRM | Own relationship activity timeline |

When a lead converts, link it to the canonical domain record. Avoid copying the full candidate or employer profile into the CRM database.

## 4. Lead categories and sources

### 4.1 Lead categories
- General enquiry.
- Job seeker/candidate enquiry.
- Employer enquiry.
- Corporate staffing requirement.
- Recruitment service enquiry.
- Executive search enquiry.
- HR outsourcing/payroll enquiry.
- Training learner enquiry.
- Training institution/provider enquiry.
- Partner/agency enquiry.
- International business enquiry (future, disabled until compliance readiness).
- Other configurable category.

### 4.2 Lead sources
- Public website contact form.
- Candidate registration.
- Employer registration.
- Job application.
- Training registration.
- Partner referral.
- Phone call manually logged by authorized staff.
- Email enquiry manually logged or captured through an approved integration.
- WhatsApp enquiry manually logged or captured through an approved API.
- Social media enquiry manually logged or captured through approved APIs.
- Walk-in/offline enquiry.
- Campaign/landing page.
- Internal referral.
- Other configurable source.

Store source metadata such as campaign, landing page, referral reference and capture timestamp where lawful and useful. Do not store unnecessary tracking data.

## 5. Lead lifecycle

### 5.1 Default statuses
`NEW` → `UNDER_REVIEW` → `ASSIGNED` → `CONTACTED` → `QUALIFIED` → `CONVERTED`.

Alternative terminal or exception statuses:
- `UNQUALIFIED`
- `REJECTED`
- `DUPLICATE`
- `ON_HOLD`
- `LOST`
- `CLOSED`

Use controlled transitions. Record actor, timestamp, reason and previous/new status for every transition.

### 5.2 Lead workflow
1. Lead arrives through a form, referral or authorized staff entry.
2. Server validates required fields and anti-abuse checks.
3. System checks likely duplicates.
4. Lead enters `NEW`.
5. Authorized lead manager reviews category, source and completeness.
6. Lead is assigned to a staff member/team.
7. Assigned staff records contact attempts and next action.
8. Lead is qualified or marked unqualified with a reason.
9. Qualified lead is converted to the relevant canonical module record or opportunity.
10. Lead is closed with an outcome and linked record reference.

### 5.3 Conversion examples
- Candidate enquiry → candidate account/profile.
- Employer enquiry → verified employer organization/onboarding.
- Staffing enquiry → staffing request/opportunity.
- Training enquiry → learner or institution record.
- Partner enquiry → partner application.
- Corporate service enquiry → CRM account/opportunity and approved proposal workflow.

Conversion must be idempotent: repeated requests must not create duplicate canonical records.

### 5.4 Lead assignment
MVP supports manual assignment and reassignment. Optional simple rules may be added later, such as category/team mapping, but automatic assignment must not be assumed.

Assignment fields:
- Assigned team.
- Assigned user.
- Assigned at.
- Assignment reason.
- Due date/first-response target.
- Reassignment history.

Only authorized managers can assign or reassign. Staff can view records within their granted scope.

## 6. Lead capture forms

### 6.1 Public forms
Create category-specific forms with shared fields:
- Name.
- Email and/or mobile, based on enquiry needs.
- Enquiry category.
- Subject.
- Message.
- Preferred contact channel/time (optional).
- City/state (only where relevant).
- Consent/privacy acknowledgement.
- Attachment (optional, restricted types and size).

Use separate forms or conditional fields for candidate, employer, corporate, partner and training enquiries. Do not expose internal lead fields or staff assignment controls publicly.

### 6.2 Form security
- Server-side validation and normalization.
- Rate limiting and bot protection (e.g. Cloudflare Turnstile where configured).
- CSRF protections as appropriate to the framework.
- Input length limits and safe rendering.
- File extension, MIME and signature checks.
- Private attachment storage.
- No public file URLs.
- Avoid collecting Aadhaar, PAN, bank details or other sensitive identifiers in general contact forms.
- Do not treat a form submission as verified identity or contractual acceptance.
- Provide a clear privacy notice and consent choice where required.

### 6.3 Form confirmation
After successful submission:
- Show a neutral confirmation.
- Generate a non-sequential reference number.
- Explain expected next steps without promising a response time unless an approved service target exists.
- Send confirmation through an approved channel if contact details are provided.
- Do not reveal whether a submitted email/mobile already exists in the database.

## 7. CRM accounts, contacts and relationships

### 7.1 CRM organization/account
A CRM account represents a business relationship or prospective organization. It may link to an Employer Portal organization or another canonical organization record.

Fields:
- Account reference.
- Display/legal name.
- Organization type and industry.
- Website and business contact channels.
- Address/region.
- Relationship owner and team.
- Account status.
- Linked canonical organization reference.
- Tags and notes.
- Last interaction and next follow-up.

### 7.2 CRM contact
A CRM contact represents a person contacted for business or support purposes. It may link to a registered user, candidate, employer user, partner user or training contact.

Fields:
- Contact reference.
- Name and business role.
- Email/mobile, with visibility controls.
- Preferred contact channel.
- Organization/account reference.
- Linked canonical user/entity reference.
- Contact consent/preferences.
- Relationship owner.
- Status and source.

Use canonical identity references where available. Apply duplicate review before creating a second contact.

### 7.3 Relationship hierarchy
- One account may have multiple contacts.
- A contact may be linked to one or more accounts only when the business relationship justifies it.
- One lead may be linked to an account/contact.
- Interactions and tasks can relate to an account, contact, lead, ticket or opportunity.
- A converted lead retains its history and points to the canonical record.

### 7.4 CRM pipeline
MVP pipeline stages:
`NEW_OPPORTUNITY`, `DISCOVERY`, `NEEDS_CONFIRMED`, `PROPOSAL_PREPARATION`, `PROPOSAL_SENT`, `NEGOTIATION`, `WON`, `LOST`, `ON_HOLD`.

Only use a pipeline for actual business opportunities, not every support enquiry. Staffing and recruitment service requests should be linked to their owning operational modules.

Opportunity fields:
- Opportunity reference.
- Account/contact.
- Service category.
- Description and requirements.
- Estimated value (optional; INR).
- Expected close date (optional).
- Stage and probability (manual, optional).
- Owner/team.
- Next action and due date.
- Linked proposal/contract reference.
- Won/lost reason.
- Audit history.

Do not present estimates as booked revenue. Finance remains the source of truth for actual revenue.

## 8. Interaction timeline and tasks

### 8.1 Interaction types
- Phone call.
- Email.
- Meeting.
- WhatsApp conversation.
- Social message.
- Website form.
- Internal note.
- Document sent/received.
- Follow-up.
- Other configurable event.

Fields:
- Related account/contact/lead/opportunity/ticket.
- Type, direction and timestamp.
- Actor.
- Summary.
- Outcome.
- Next action.
- Visibility (`INTERNAL` or `CUSTOMER_VISIBLE` where supported).
- External provider reference, if integrated.

Do not automatically copy full private email or messaging content into CRM. Store only what is needed and permitted. Use provider references and restricted access where possible.

### 8.2 Task management
Task fields:
- Title and description.
- Related entity.
- Assigned user/team.
- Priority.
- Due date/time and timezone.
- Status (`OPEN`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`).
- Completion note.
- Reminder settings.
- Created by and timestamps.

Support manual task creation and follow-up reminders. Recurring tasks and complex automation can be future enhancements.

### 8.3 Follow-up controls
- Dashboard for overdue and due-soon tasks.
- Daily task summary for authorized staff.
- Notification on assignment and due-date changes.
- Escalation to manager based on configured policy.
- Record completed, skipped or rescheduled follow-ups.
- Do not send automatic external messages without approved templates, consent and channel rules.

## 9. Support/helpdesk ticket management

### 9.1 Ticket channels
- Public website support/contact form.
- Candidate dashboard.
- Employer/corporate dashboard.
- Partner dashboard.
- Training dashboard.
- Internal staff portal.
- Approved email-to-ticket integration (future/optional).
- Approved messaging integration (future/optional).

### 9.2 Ticket categories
- Account and login.
- Verification/documents.
- Candidate profile.
- Job/application.
- Interview.
- Employer services.
- Staffing/workforce.
- Payroll/payslip (restricted routing).
- Training.
- Partner/referral.
- Payment/invoice.
- Website/technical issue.
- Privacy/data request.
- Complaint or grievance.
- Other.

Sensitive categories such as payroll, privacy requests and grievances must be assigned to authorized queues with restricted visibility.

### 9.3 Ticket fields
- Ticket ID and public reference.
- Requester user/contact reference.
- Requester account type.
- Category and subcategory.
- Subject and description.
- Priority.
- Status.
- Assigned team and agent.
- Related lead/account/candidate/application/job/invoice reference.
- Created, first-response, updated and resolved timestamps.
- Resolution category and summary.
- Customer satisfaction score (optional).
- SLA policy reference.
- Reopen count.

### 9.4 Ticket statuses
`NEW`, `OPEN`, `IN_PROGRESS`, `WAITING_FOR_CUSTOMER`, `WAITING_FOR_INTERNAL_TEAM`, `ESCALATED`, `RESOLVED`, `CLOSED`.

Reopening a closed ticket must create an event and preserve previous resolution history.

### 9.5 Priority levels
- Low.
- Normal.
- High.
- Urgent.

Priority must reflect impact and urgency, not user status or personal characteristics. Define escalation rules internally. Do not claim 24/7 support unless the business actually operates it.

### 9.6 Ticket workflow
1. Requester submits ticket.
2. System validates and creates ticket reference.
3. Ticket is routed to an authorized queue.
4. Agent reviews and assigns ownership.
5. Agent replies publicly or adds internal note.
6. If needed, ticket waits for requester or another internal team.
7. Agent records resolution and sends customer-visible summary.
8. Ticket becomes resolved, then closed under the configured policy.
9. Requester may provide feedback or reopen within the allowed workflow.

### 9.7 Replies and attachments
- Separate customer-visible replies from internal notes at the data and UI layers.
- Make visibility explicit before posting.
- Sanitize rich text and prevent stored XSS.
- Store attachments in private storage.
- Scan uploads where supported.
- Provide short-lived signed download URLs after authorization.
- Do not email sensitive attachments by default.

### 9.8 SLA management
MVP supports configurable target metadata:
- First response target.
- Next response target.
- Resolution target.
- Business hours/calendar.
- Pause conditions (e.g. waiting for requester).
- Breach and escalation events.

SLA timers must use a defined timezone and business calendar. If no operational SLA has been approved, display “target not configured” rather than inventing a promise.

## 10. Internal support dashboard

Core views:
- My open tickets.
- Unassigned queue.
- Team queue.
- High/urgent tickets.
- Waiting for customer.
- Overdue SLA.
- Recently resolved.
- Search by ticket reference.
- Category and date filters.

Ticket detail layout:
- Requester summary and permitted account links.
- Ticket subject, category, priority and status.
- Conversation timeline.
- Internal notes panel clearly separated.
- Assignment and escalation controls.
- Related records.
- Attachments.
- Audit/history.
- Resolution and feedback.

Managers need workload and queue visibility. Access to sensitive tickets must be explicitly permissioned.

## 11. Customer portal UX

Candidate, employer, partner and training users should see a consistent support experience:
- Help Centre/FAQ link.
- Create ticket.
- My tickets.
- Ticket status and reference.
- Customer-visible conversation.
- Upload permitted attachments.
- Reply or provide requested information.
- Reopen/feedback where allowed.

Users must not see internal notes, internal assignment details, risk signals or other customers’ tickets.

## 12. Data model

Use UUID primary keys, UTC timestamps, foreign keys, explicit status codes, indexes and audit events. Use soft deletion only where appropriate; financial and audit records must not be silently deleted.

### 12.1 Lead tables

**`leads`**
- `id`
- `lead_reference` (unique, non-sequential public reference)
- `lead_category`
- `source_type`
- `source_reference` (nullable)
- `campaign_reference` (nullable)
- `contact_id` (nullable)
- `account_id` (nullable)
- `subject`
- `description`
- `status`
- `priority`
- `assigned_team_id`
- `assigned_user_id`
- `first_contacted_at`
- `qualified_at`
- `converted_entity_type`
- `converted_entity_id`
- `unqualified_reason_code`
- `created_at`, `updated_at`, `created_by`

**`lead_events`**
- `id`, `lead_id`
- `event_type`
- `from_status`, `to_status`
- `actor_user_id`
- `reason_code`
- `public_note`, `internal_note`
- `created_at`

**`lead_sources`**
- `id`, `source_code`, `name`, `is_active`
- `configuration_json`
- `created_at`, `updated_at`

### 12.2 CRM tables

**`crm_accounts`**
- `id`, `account_reference`
- `display_name`, `legal_name`
- `industry_id`, `organization_type`
- `website_url`
- `canonical_entity_type`, `canonical_entity_id`
- `owner_user_id`, `owner_team_id`
- `status`
- `created_at`, `updated_at`

**`crm_contacts`**
- `id`, `contact_reference`
- `first_name`, `last_name`
- `business_title`
- `email_normalized` (restricted)
- `phone_normalized` (restricted)
- `preferred_channel`
- `canonical_entity_type`, `canonical_entity_id`
- `owner_user_id`
- `consent_metadata`
- `status`
- `created_at`, `updated_at`

**`crm_account_contacts`**
- `id`, `account_id`, `contact_id`
- `relationship_type`
- `is_primary`
- `valid_from`, `valid_until`

**`crm_opportunities`**
- `id`, `opportunity_reference`
- `account_id`, `primary_contact_id`
- `service_category`
- `description`
- `estimated_value` (`NUMERIC`, nullable)
- `currency` (INR at launch)
- `stage`
- `expected_close_date`
- `owner_user_id`, `owner_team_id`
- `canonical_request_type`, `canonical_request_id`
- `won_lost_reason`
- `created_at`, `updated_at`

**`crm_interactions`**
- `id`
- `related_entity_type`, `related_entity_id`
- `interaction_type`, `direction`
- `occurred_at`
- `actor_user_id`
- `summary`
- `outcome`
- `visibility`
- `provider_reference`
- `created_at`

**`crm_tasks`**
- `id`
- `related_entity_type`, `related_entity_id`
- `title`, `description`
- `assigned_user_id`, `assigned_team_id`
- `priority`, `status`
- `due_at`, `timezone`
- `completed_at`, `completion_note`
- `created_by`, `created_at`, `updated_at`

### 12.3 Support tables

**`support_tickets`**
- `id`, `ticket_reference`
- `requester_user_id` (nullable)
- `requester_contact_id` (nullable)
- `requester_account_type`
- `category`, `subcategory`
- `subject`, `description`
- `priority`, `status`
- `assigned_team_id`, `assigned_user_id`
- `related_entity_type`, `related_entity_id`
- `sla_policy_id`
- `first_response_at`, `resolved_at`, `closed_at`
- `reopen_count`
- `created_at`, `updated_at`

**`support_messages`**
- `id`, `ticket_id`
- `sender_user_id` (nullable for controlled system events)
- `message_type`
- `body`
- `visibility` (`CUSTOMER_VISIBLE`, `INTERNAL`)
- `created_at`, `edited_at`
- `edited_by`

**`support_attachments`**
- `id`, `ticket_id`, `message_id`
- `storage_object_id`
- `file_name`, `mime_type`, `size_bytes`
- `uploaded_by`, `created_at`

**`support_ticket_events`**
- `id`, `ticket_id`
- `event_type`
- `from_status`, `to_status`
- `actor_user_id`
- `reason`
- `event_metadata`
- `created_at`

**`support_categories`**
- `id`, `category_code`, `label_key`
- `parent_id`
- `allowed_account_types`
- `restricted_role_policy`
- `is_active`

**`support_sla_policies`**
- `id`, `name`
- `first_response_minutes`
- `next_response_minutes`
- `resolution_minutes`
- `business_calendar_id`
- `is_active`

**`support_feedback`**
- `id`, `ticket_id`, `requester_user_id`
- `rating`
- `comment`
- `created_at`

### 12.4 Shared supporting tables
- `crm_tags`, `crm_entity_tags`
- `lead_attachments`
- `crm_account_notes`
- `crm_contact_preferences`
- `lead_assignment_history`
- `crm_task_events`
- `support_queue_members`
- `support_ticket_watchers` (optional)
- `domain_audit_events`

Avoid arbitrary polymorphic references without validation. Where possible use explicit foreign keys or a controlled entity-reference service that validates entity type and access.

## 13. API design

Use REST endpoints under `/api/v1`. Validate all input server-side and enforce authorization per record.

### 13.1 Public lead endpoints
- `POST /public/enquiries`
- `POST /public/employer-enquiries`
- `POST /public/partner-enquiries`
- `POST /public/training-enquiries`
- `GET /public/enquiries/{reference}/status` only if a secure status lookup design is approved; otherwise use authenticated portal access.

Avoid public endpoints that reveal whether a person or company already exists.

### 13.2 Lead endpoints
- `GET /admin/leads`
- `POST /admin/leads`
- `GET /admin/leads/{leadId}`
- `PATCH /admin/leads/{leadId}`
- `POST /admin/leads/{leadId}/assign`
- `POST /admin/leads/{leadId}/transition`
- `POST /admin/leads/{leadId}/convert`
- `GET /admin/leads/{leadId}/events`

### 13.3 CRM endpoints
- `GET /crm/accounts`
- `POST /crm/accounts`
- `GET /crm/accounts/{accountId}`
- `PATCH /crm/accounts/{accountId}`
- `GET /crm/contacts`
- `POST /crm/contacts`
- `GET /crm/contacts/{contactId}`
- `PATCH /crm/contacts/{contactId}`
- `GET /crm/opportunities`
- `POST /crm/opportunities`
- `PATCH /crm/opportunities/{opportunityId}`
- `POST /crm/interactions`
- `GET /crm/timeline/{entityType}/{entityId}`
- `POST /crm/tasks`
- `PATCH /crm/tasks/{taskId}`

### 13.4 Support endpoints
- `POST /support/tickets`
- `GET /support/my-tickets`
- `GET /support/my-tickets/{ticketId}`
- `POST /support/my-tickets/{ticketId}/messages`
- `POST /support/my-tickets/{ticketId}/attachments`
- `POST /admin/support/tickets/{ticketId}/assign`
- `POST /admin/support/tickets/{ticketId}/transition`
- `POST /admin/support/tickets/{ticketId}/messages`
- `POST /admin/support/tickets/{ticketId}/internal-notes`
- `POST /admin/support/tickets/{ticketId}/escalate`
- `POST /admin/support/tickets/{ticketId}/resolve`
- `POST /support/tickets/{ticketId}/feedback`

### 13.5 API standards
- Shared Zod schemas or existing validation convention.
- Consistent error response format and safe error messages.
- Pagination and bounded result sizes.
- Rate limits for public forms and ticket creation.
- Idempotency for lead conversion and other create operations vulnerable to retries.
- Optimistic concurrency for conflicting updates.
- Audit events for assignment, conversion, sensitive changes, export and ticket visibility.
- OpenAPI documentation and contract tests.
- Do not trust user-supplied owner IDs, role names or related entity IDs.

## 14. Security and privacy

### 14.1 Access control
- Apply RBAC and record-level ownership/team scope.
- A staff member sees only assigned/team records unless broader access is granted.
- Support requesters see only their own tickets or tickets explicitly shared with their organization.
- Internal notes must be inaccessible through customer APIs, exports and notification templates.
- Restricted ticket categories require additional permissions.
- Finance/payroll-related tickets must not expose salary or payment records to general support staff.

### 14.2 Data protection
- Collect only necessary contact information.
- Store consent/purpose metadata where applicable.
- Restrict contact exports and log them.
- Mask phone/email in broad list views where practical.
- Private attachments, signed URLs and malware scanning.
- Define retention and deletion schedules.
- Support correction/access/deletion requests subject to applicable legal retention requirements.
- Redact secrets, OTPs, tokens, passwords and sensitive personal data from logs.
- Do not use CRM data for unrelated marketing without an appropriate lawful basis and user preference handling.

### 14.3 Application security
- Server-side authorization for every read/write.
- RLS as defense in depth where using Supabase.
- Secure cookies and session management.
- Rate limiting, anti-automation and abuse detection.
- Safe rich-text rendering and output encoding.
- File upload validation and private object storage.
- Audit log for privileged actions.
- Backup and restore aligned with the central platform policy.

## 15. Notifications and automation

Use the central notification module.

Events:
- Lead received and assigned.
- Lead follow-up due/overdue.
- Lead status or owner changed.
- Lead qualified, converted or closed.
- Ticket received and assigned.
- Public reply received.
- Ticket waiting for requester.
- Ticket escalated, resolved or reopened.
- SLA threshold/breach.
- Task assigned, due or overdue.

MVP automation:
- Send internal assignment notification.
- Send user submission confirmation.
- Create follow-up task manually.
- Send configured reminders.
- Escalate overdue items according to an approved policy.

Do not send unsolicited bulk marketing. External email/WhatsApp notifications require valid contact preferences, consent where required, approved templates and opt-out handling. Security and essential service notices may follow separate policy.

## 16. Search, filters and reporting

### 16.1 Search
- Lead reference, subject, category and permitted contact fields.
- CRM account/contact name and reference.
- Opportunity reference, account and stage.
- Ticket reference, subject, category and permitted requester fields.
- Search results must honor row-level access and field-level privacy.

### 16.2 Filters
- Date range.
- Lead category/source/status/owner/team.
- CRM account type/industry/owner/status.
- Opportunity stage/service/owner/expected close.
- Ticket status/category/priority/queue/agent/SLA state.
- Overdue tasks and due dates.

### 16.3 MVP reports
Lead:
- Leads by source/category/status.
- New vs qualified vs converted.
- Assignment and response turnaround.
- Conversion counts by category and time period.
- Duplicate/unqualified reasons.

CRM:
- Accounts by industry/status.
- Open opportunities by stage and owner.
- Follow-up completion and overdue tasks.
- Interaction activity.

Support:
- Tickets by category/status/priority.
- First response and resolution time.
- SLA target attainment.
- Reopen rate.
- Agent/team workload.
- Customer feedback distribution.

Metrics must have documented definitions and use real system data. Do not present lead estimates as revenue or fabricate performance.

## 17. Admin configuration

Authorized administrators can configure:
- Lead categories and sources.
- Lead status transitions and reason codes.
- Assignment teams and access scope.
- Form fields and required-field rules.
- Duplicate matching thresholds and review policy.
- CRM tags and opportunity stages.
- Support categories and restricted queues.
- Priority and SLA policies.
- Notification templates.
- Retention policy references.

Changes to forms or categories should be versioned where historical interpretation depends on them. Critical configuration changes require reason and audit trail.

## 18. UX, accessibility and localization

- Initial languages: English, Bengali and Hindi.
- Use translation keys and locale-aware date/time/number formatting.
- Store timestamps in UTC; render in the user’s selected timezone.
- Initial financial display uses INR.
- Responsive design for mobile, tablet and desktop.
- Accessible forms, labels, keyboard navigation, focus handling and status announcements.
- Tables should have clear headers and mobile-friendly alternatives.
- Do not rely on color alone for priority/status.
- Provide loading, empty, validation, permission-denied and error states.
- Keep internal notes visually distinct from customer-visible replies.
- Confirm before destructive or irreversible actions.
- Use the established YCS Royal Blue/Gold design system without sacrificing contrast or readability.

## 19. Testing and acceptance criteria

### 19.1 Unit tests
- Lead status transition rules.
- Lead qualification and conversion validation.
- Duplicate detection normalization.
- CRM task due-date and timezone behavior.
- Opportunity stage validation.
- Ticket status/reopen rules.
- SLA timer and pause calculations.
- Permission and field-visibility policies.

### 19.2 Integration tests
- Public form → lead creation → confirmation.
- Lead assignment → notification → follow-up task.
- Lead conversion → canonical candidate/employer/partner/training record.
- Duplicate lead review and controlled merge/relink.
- CRM timeline linking across permitted entities.
- Ticket creation → assignment → public reply → resolution.
- Internal note remains private.
- Restricted ticket category authorization.
- Attachment upload and signed download.
- Reports respect role scope.

### 19.3 Security tests
- Candidate A cannot view Candidate B’s tickets.
- Partner A cannot access Partner B’s leads or referrals.
- Staff without permission cannot view internal notes.
- Public forms cannot enumerate existing accounts.
- Unauthorized staff cannot export restricted contact data.
- Client cannot set lead owner, ticket priority override or internal status directly.
- Stored XSS and malicious upload tests pass.
- Rate limiting blocks abusive submissions without exposing account existence.

### 19.4 Acceptance criteria
The MVP is accepted when:
1. Public enquiries create validated leads with unique references.
2. Authorized staff can review, assign, qualify, convert and close leads.
3. Lead history preserves status and assignment events.
4. Duplicate matches are flagged for authorized review.
5. CRM accounts and contacts link to canonical records without duplicating them.
6. Interactions and follow-up tasks are visible to authorized users.
7. Support users can create and track their own tickets.
8. Support agents can assign, reply, add internal notes and resolve tickets.
9. Internal notes are never visible to customers.
10. Attachments remain private and authorization-checked.
11. SLA targets are configurable and never fabricated.
12. Reports and exports enforce RBAC and record export events.
13. Core flows work on mobile and keyboard navigation.
14. Lint, typecheck, integration, security and production build checks pass.

## 20. Phased implementation

### Phase 1 — Lead capture
- Lead categories and sources.
- Public enquiry forms.
- Validation, anti-spam and confirmation.
- Admin lead queue.
- Manual assignment and status history.

### Phase 2 — CRM basics
- Accounts and contacts.
- Canonical entity links.
- Interaction timeline.
- Tasks and follow-up reminders.
- Basic opportunity pipeline.

### Phase 3 — Support desk
- Ticket forms and customer ticket list.
- Agent queue and assignment.
- Public replies and private notes.
- Attachments, status workflow and feedback.
- Basic SLA metadata and escalation.

### Phase 4 — Reporting and hardening
- Dashboards and export.
- Duplicate review improvements.
- Restricted support queues.
- Notification refinements.
- RLS/security testing, UAT and staff training.

### Future enhancements
- Approved email-to-ticket integration.
- WhatsApp Business API integration.
- Calendar and meeting integrations.
- Advanced workflow automation.
- External CRM integration.
- Marketing campaign attribution with consent.
- AI-assisted summarization/classification with human review and privacy controls.
- Advanced forecasting and analytics.

## 21. Implementation instructions for Claude Code

Before coding:
1. Inspect the existing repository and project documents.
2. Identify existing Auth, RBAC, Candidate, Employer, Partner, Recruitment, Training, Finance, Notification, Storage and Audit modules.
3. Map current canonical entities and avoid duplicate data models.
4. Produce a dependency-aware implementation plan.
5. Confirm the existing API, validation, UI and database conventions.

Implementation order:
1. Define lead, CRM and support domain boundaries.
2. Create migrations, indexes, constraints and status/event models.
3. Implement server-side services and authorization policies.
4. Implement public enquiry forms and lead queue.
5. Implement assignment, follow-up and conversion links.
6. Implement CRM accounts, contacts, opportunities, interactions and tasks.
7. Implement ticket creation, queues, messages, internal notes and attachments.
8. Implement SLA metadata, notifications and reporting.
9. Add localization, responsive UI and accessibility.
10. Add unit, integration, RLS, security and end-to-end tests.
11. Run lint, typecheck, tests and production build.
12. Document environment variables, migrations, permissions and operational runbooks.

### Non-negotiable engineering rules
- Use TypeScript strict mode and existing project conventions.
- Do not create duplicate candidate, employer, partner, training or finance records.
- Enforce authorization server-side on every operation.
- Derive access scope from authenticated identity and RBAC, not client input.
- Keep customer-visible messages separate from internal notes.
- Store attachments privately and issue short-lived authorized URLs.
- Use idempotency for lead conversion and retried create operations.
- Keep an append-only event history for important state transitions.
- Do not send bulk unsolicited messages.
- Do not invent SLAs, testimonials, lead scores or revenue.
- Do not seed production with fake customer data.
- Feature-flag integrations that require credentials, consent or paid services.

### Claude Code master prompt

> Implement the YCS Support, CRM & Lead Management module using this specification and the existing repository architecture. First inspect the codebase and identify reusable Auth, RBAC, Candidate, Employer, Recruitment, Staffing, Training, Partner, Finance, Notification, Storage and Audit services. Produce a concise dependency map and implementation plan before modifying files.
>
> Implement lead capture, validation, duplicate review, manual assignment, follow-up tasks, qualification and idempotent conversion to canonical records. Implement CRM accounts, contacts, opportunities, interaction timelines and tasks without duplicating canonical candidate/employer/partner records. Implement support tickets, customer-visible replies, strictly private internal notes, attachments, queues, assignment, status history, SLA metadata and feedback.
>
> Enforce server-side record-level permissions and database/RLS isolation. Public forms must be rate-limited and must not reveal whether an email, phone number or account already exists. Keep sensitive ticket categories restricted. Store files privately and use authorized short-lived downloads. Integrate notifications through the existing notification service and respect consent and channel policies.
>
> Use English, Bengali and Hindi translation keys, responsive accessible UI and the established YCS design system. Add unit, integration, RLS, security and end-to-end tests for the acceptance criteria. Run lint, typecheck, all relevant tests and production build. Report files changed, migrations, permissions, environment variables, test results, known limitations and any decisions requiring owner or professional review. Do not claim completion for unimplemented or untested functionality.

## 22. Legal, privacy and operational review

This blueprint is not legal advice. Before production launch, obtain qualified review of privacy notices, consent language, retention schedules, support/grievance procedures, marketing communications, data sharing with partners and service providers, and applicable Indian data protection and consumer/business obligations.

For recruitment, staffing, payroll, payments and employment-related tickets, route issues to authorized specialists. A general support agent must not make legal, tax, employment or payment commitments outside their delegated authority.

International enquiries may be captured as leads for review, but international recruitment or cross-border service activity must remain inactive until country-specific licensing, employment, immigration, tax, privacy and contract requirements have been reviewed and approved.

---

**End of Document 15 — Support, CRM & Lead Management**
