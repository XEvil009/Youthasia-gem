# 01 — Project Overview and Business Requirements
## Youthasia Consultancy Services (YCS)

**Document ID:** YCS-DOC-01  
**Filename:** `01-project-overview-and-business-requirements.md`  
**Version:** 1.0  
**Status:** Foundational business requirements  
**Initial market:** West Bengal, India  
**Initial languages:** English, Bengali, Hindi  
**Initial currency:** INR

---

## 1. Purpose and Product Definition

This document establishes the business context, product boundaries, operating model, user groups, service catalogue, high-level workflows, MVP scope, and implementation rules for the YCS website and internal operations platform.

YCS is building a **business-owned public website and internal business operations platform**. It is not initially a third-party SaaS product or an unrestricted marketplace for independent agencies. Future multi-organization, partner, plugin, and API capabilities must be introduced only through approved product decisions.

The platform must help YCS:
- Present a credible, premium, accessible public website.
- Receive and manage candidate, employer, corporate, partner, and training enquiries.
- Operate recruitment and staffing workflows.
- Maintain candidate, client, employee, job, application, and placement records.
- Support basic HR, attendance, payroll preparation, invoicing, and payment tracking.
- Manage content, documents, notifications, support, and reports.
- Establish a secure, maintainable foundation for progressive expansion.

This is a business specification, not authorization to invent missing policies, legal claims, prices, credentials, statistics, or operational decisions.

## 2. Business Identity and Positioning

| Item | Requirement |
|---|---|
| Official name | Youthasia Consultancy Services |
| Short name | YCS |
| Tagline | “Building Workforce, Shaping Tomorrow.” |
| Business category | Recruitment Agency & Workforce Solutions |
| Brand direction | Royal Luxury, premium, professional, trustworthy, heritage-inspired |
| Initial market | West Bengal, India |
| Expansion | West Bengal → selected Indian metro cities → Pan-India |
| International operations | Future phase; disabled until jurisdiction-specific readiness is approved |

Brand communication must emphasize trust, professional accountability, transparent processes, respectful treatment, reliable service, and privacy-conscious data handling.

**Content integrity:** Never fabricate client logos, partnerships, certifications, licences, awards, office locations, placement counts, success rates, employee counts, years of experience, testimonials, or geographic coverage. Use clearly marked placeholders during development. Publish claims only after an authorized YCS representative verifies and approves them. Do not promise guaranteed jobs, interviews, salaries, or hiring outcomes.

## 3. Business Objectives and Success Measures

### Primary objectives
1. Establish a professional YCS web presence.
2. Generate qualified candidate and employer enquiries.
3. Govern job publication and applications.
4. Improve recruitment pipeline visibility and record keeping.
5. Support staffing and workforce administration.
6. Reduce repetitive work through safe, auditable automation.
7. Provide authorized staff with a unified operational workspace.
8. Protect confidential candidate, employee, client, and financial data.

### Measurable outcomes
The platform should report:
- Enquiries by type and source.
- Candidate registrations and profile completion.
- Employer registrations and verification status.
- Jobs submitted, approved, published, paused, expired, and closed.
- Applications by job and workflow stage.
- Interviews scheduled and completed.
- Shortlists, selections, and placements.
- Staffing assignments and attendance.
- Support ticket volumes and resolution times.
- Invoice status and payment reconciliation.
- Availability, errors, and security events.

Do not invent target values. Management must approve numerical targets. Reports must distinguish production data, estimates, and test data.

## 4. Services Catalogue

Initial service categories:
1. **Staffing Solutions:** temporary, permanent, and contract staffing.
2. **Executive Search:** senior-level and leadership recruitment.
3. **IT & Technical Recruitment:** IT, engineering, technical, and specialist roles.
4. **General Workforce Solutions:** skilled, semi-skilled, and unskilled workforce coordination, subject to applicable law.
5. **HR Outsourcing & Consulting:** HR process support within an agreed client scope.
6. **Payroll & Workforce Management:** payroll administration support, attendance coordination, workforce records, and reporting according to contractual responsibility.
7. **Training & Skill Development:** programme information, learner registration, trainer coordination, assessment, and fee records where applicable.
8. **Custom Services:** admin-managed categories and descriptions, subject to approval.

### International recruitment — future only
International recruitment may be displayed as a future capability or enquiry category only when approved. Do not activate operational workflows or represent YCS as licensed in any foreign jurisdiction until qualified review confirms applicable licences, registrations, immigration processes, employment arrangements, contracts, and country-specific obligations.

Services should be CMS-managed. Each service may have a name, slug, summary, detailed description, category, image/icon, display order, visibility, enquiry CTA, SEO metadata, and draft/review/published/archived status. Only authorized users may publish content.

## 5. Account Types and User Groups

| Account type | Purpose | Registration |
|---|---|---|
| Job Seeker / Candidate | Profile, job search, applications, status tracking | Public |
| Employer / Company | Hiring requirements, approved vacancies, candidate workflow | Public, verified/reviewed |
| Corporate Client | Service enquiries, contracts, workforce requests, billing | Reviewed or invitation |
| International Employer | Future country-specific access | Disabled until approved |
| Recruitment Partner / Agency | Referrals and permitted commission information | Reviewed and approved |
| Training Institution | Approved training programmes and learner coordination | Reviewed or invitation |
| YCS Staff / Employee | Internal operational tasks | Invite-only |
| Administrator | Assigned platform management | Invite-only, role-controlled |
| Super Admin | Privileged platform governance | Restricted, invite-only |

Account states should include Pending Verification, Pending Approval, Active, Suspended, Rejected, Deactivated, and Archived where retention rules permit. State transitions must be validated and audited.

Internal staff and administrator accounts must never be created through unrestricted public registration. Privileged access requires stronger authentication and audit logging.

## 6. Geographic, Language, and Currency Strategy

### Geographic rollout
- Phase 1: West Bengal, India.
- Phase 2: Kolkata, Delhi, Mumbai, Bengaluru, Chennai, and Hyderabad.
- Phase 3: Pan-India.
- Future: international markets only after country-specific compliance approval.

Store location data in structured fields (country, state/province, city, locality, postal code), not only free-text addresses.

### Languages
Launch: English, Bengali, Hindi. Architect for additional Indian and foreign languages without duplicating business logic. Preserve the original language of user-generated content. Legal and contractual translations require qualified human review.

### Currency
Launch with INR for accounting, billing, and payment records. Design for future multi-currency support using explicit currency codes, amount precision, exchange-rate source and timestamp, and reporting currency. Never silently convert amounts.

## 7. Industries and Job Classification

YCS intends to serve multiple industries. Industry categories must be admin-manageable rather than restricted to a hard-coded list.

**Job categories:** Permanent, Temporary, Contract, Full-time, Part-time, Freelance, Internship, Seasonal.

**Experience levels:** Fresher, Entry, Junior, Mid-level, Senior, Manager, Director, Executive/C-suite.

**Work modes:** On-site, Remote, Hybrid, Field-based.

**Workforce classifications:** Skilled, Semi-skilled, Unskilled, Professional, Technical, Non-technical, Executive. Authorized admins may add classifications and custom fields without breaking historical records.

**Compensation formats:** Monthly, Annual CTC, Hourly, Daily wage, Project-based, Negotiable/Not disclosed. Always label the period and currency. Do not represent gross pay or CTC as take-home pay.

## 8. Operating and Commercial Model

### Initial operating model
Launch with a **Staffing Agency Model**, supported by recruitment and placement workflows. Later phases may add Recruitment Agency, Staffing, Workforce Outsourcing, and Managed Workforce models.

Never assume YCS is the employer of record for every engagement.

### Contractual responsibility record
For each client engagement, record the signed agreement’s responsibility allocation, including where applicable:
- Legal employer / employer of record.
- Worksite and day-to-day supervision.
- Recruitment and selection.
- Offer and employment documentation.
- Attendance and timesheet approval.
- Payroll calculation and disbursement.
- Statutory deductions and contributions.
- Workplace safety and grievance handling.
- Termination, exit, and final settlement.
- Data-controller / processor responsibilities.

These responsibilities must come from the approved contract and professional review, not from a generic service label.

### Potential revenue streams
- Placement fees.
- Staffing margins and contract revenue.
- HR and payroll service fees.
- Executive search fees.
- Training revenue.
- Partner commission under approved agreements.
- Employer/corporate packages, subscriptions, or retainers.
- Lawful international recruitment revenue in a future approved phase.

Support configurable fee rules and invoice line items. Do not hard-code rates or assume candidates must pay recruitment fees. Management must approve fee policy and obtain legal review before activation.

## 9. Product Scope and MVP

### Product surfaces
1. Public marketing website.
2. Candidate portal.
3. Employer and corporate portal.
4. Recruitment and staffing workspace.
5. Internal staff workspace.
6. Partner and training interfaces.
7. Admin and Super Admin console.
8. Shared backend, database, storage, notifications, and integrations.

### MVP module groups

All 20 module groups are included at a **basic usable level**. Inclusion does not mean every advanced feature must ship at launch.

| # | Module | MVP baseline |
|---:|---|---|
| 1 | Public Website & CMS | Responsive pages, service content, contact/enquiry forms, basic CMS |
| 2 | Registration/Login/Verification | Role-aware accounts, secure login, email/mobile verification baseline |
| 3 | Candidate Dashboard/Profile | Candidate profile, CV/document upload, profile status |
| 4 | Job Portal/Applications | Approved jobs, job details, applications and status |
| 5 | Employer Dashboard/Company Management | Company profile, verification, hiring enquiry and job requests |
| 6 | Recruitment/Candidate Management | Candidate records, pipeline stages, shortlist, notes |
| 7 | Basic Staffing | Workforce records and client/worksite assignment |
| 8 | Basic Payroll | Salary components, attendance inputs, review and payslip records |
| 9 | Basic HR | Employee records, leave/attendance baseline, documents, announcements |
| 10 | Admin/Super Admin | User, content, approval, configuration, audit controls |
| 11 | Legal/Document Management | Secure document records, access control, expiry reminders baseline |
| 12 | Notifications/Communication | In-app and transactional email baseline |
| 13 | Payment/Invoice/Billing | Payment integration baseline, invoices, payment status |
| 14 | Basic Analytics/Reporting | Role-based summaries and operational reports |
| 15 | Support/Helpdesk | Ticket creation, assignment, status, responses |
| 16 | Partner Management | Registration, review, referral tracking baseline |
| 17 | Training Management | Programmes, trainers, learner registration, fee records |
| 18 | Basic Automation | Safe event-triggered notifications and reminders |
| 19 | Basic Organization Management | YCS profile, departments, teams, member roles |
| 20 | Basic Security/Backup/Monitoring | RBAC, RLS, audit, security baseline, tested backup, monitoring |

### Future / not required as advanced launch features
- Public third-party SaaS tenancy and self-service tenant provisioning.
- Multi-level partner networks and automated settlements.
- Full advanced LMS.
- Autonomous AI hiring decisions or automatic rejection.
- Microservices decomposition without demonstrated need.
- Public plugin marketplace.
- Multi-cloud orchestration.
- International payroll, tax, immigration, or recruitment execution.
- Native mobile apps.
- Advanced multi-currency accounting.
- Complex workflow designer and unrestricted automation builder.

### Release stages
1. Internal Testing.
2. Closed Beta with invited users.
3. Public Beta with clear limitations and support.
4. Official Launch after production gates and owner approval.

Do not expose incomplete financial, payroll, identity, or sensitive-document workflows publicly merely to meet a launch date.

## 10. High-Level Workflows

### Candidate
Website visit → registration → contact verification → profile completion → approved job search → application → acknowledgement → recruiter review → shortlist → interview → employer decision → offer/placement record → follow-up and policy-based data retention.

### Employer
Enquiry/account → company and representative details → verification → hiring/workforce requirement → service and commercial review → contract/responsibility approval → vacancy authorization → job approval → sourcing/screening → shortlist → interview → selection → placement → billing and follow-up.

### Job publication
`Draft → Pending Review → Approved → Published → Paused / Expired / Closed`

Rejected jobs must retain a reason. Only authorized users may approve or publish. Each job must have an accountable employer/client source and recorded authorization. A recruiter may act for an employer only where authorization is documented.

### Staffing
`Client Requirement → Contract/Scope Review → Workforce Request → Sourcing → Selection → Engagement Documentation → Onboarding → Worksite Assignment → Attendance/Timesheet → Payroll/Invoice Review → Follow-up → Exit`

Preserve the signed agreement’s responsibility allocation. Attendance, payroll, and invoice records require approval states and audit history.

### Leads
Sources: general contact, candidate enquiry, employer enquiry, corporate request, staffing requirement, partner enquiry, training enquiry.

Lifecycle: `New → Under Review → Assigned → Contacted → Qualified → Converted / Rejected`

Record source, timestamp, owner, status changes, and relevant consent. Do not collect unnecessary sensitive information in public forms.

## 11. Core Business Requirements

- **BR-001 Public website:** responsive multilingual public pages for approved YCS information, services, industries, jobs, and contact.
- **BR-002 Role-aware accounts:** support the account types in Section 5; restrict public registration to approved external categories.
- **BR-003 Verification:** configurable verification and approval before restricted functionality.
- **BR-004 Candidate records:** profiles, qualifications, experience, skills, preferences, applications, and controlled documents.
- **BR-005 Job governance:** create, review, approve, publish, pause, expire, close, and audit jobs.
- **BR-006 Recruitment pipeline:** review, shortlist, interview, feedback, selection, and placement records.
- **BR-007 Employer/client management:** company profiles, authorized contacts, verification, requirements, contracts, service history, billing references.
- **BR-008 Workforce administration:** employee records, assignments, attendance, timesheets, leave, exit.
- **BR-009 Payroll preparation:** configurable inputs, review, approval, payslip records, payment status, subject to law and employer responsibility.
- **BR-010 Finance:** invoices, payment references, expenses, summaries, reconciliation, access controls.
- **BR-011 Partner management:** registration, review, referral attribution, basic commission records under approved agreements.
- **BR-012 Training:** programmes, trainers, learners, assessments, fee records.
- **BR-013 Support:** tickets, categories, priorities, assignment, status, internal notes, user-visible replies.
- **BR-014 CMS:** authorized page, service, blog, banner, media, metadata, publication management.
- **BR-015 Notifications:** workflow notifications through configured channels, respecting consent and preferences.
- **BR-016 Reporting:** role-based dashboards and exports constrained by permissions.
- **BR-017 Auditability:** log sensitive administrative, financial, recruitment, and access-control actions.
- **BR-018 Data protection:** minimization, purpose limitation, access controls, secure storage, retention/deletion processes.
- **BR-019 Expansion:** add modules, languages, locations, currencies, and integrations without unnecessary rewrites.
- **BR-020 Ownership:** YCS retains control of source repository, production credentials, database, domain, hosting, payment accounts, and business data.

## 12. Non-Functional Requirements

### Security
- Enforce authorization on the server; hiding UI controls is not security.
- Use least-privilege RBAC and database RLS where appropriate.
- Require stronger authentication for administrators and privileged staff.
- Rate-limit authentication, public forms, and sensitive endpoints.
- Protect against injection, XSS, CSRF where applicable, SSRF, insecure direct object references, and file-upload abuse.
- Keep secrets in approved secret management/environment configuration; never commit them.
- Never log passwords, OTPs, tokens, payment credentials, or unnecessary personal data.
- Audit privileged actions.

### Privacy and files
- Collect only data required for a stated purpose.
- Explain collection purposes and record consent/version where consent is the legal basis.
- Keep identity and employment documents private by default.
- Use authenticated or time-limited file access.
- Define retention, deletion, correction, export, and access-request procedures.
- Scope file visibility by role, organization, assignment, and purpose.
- Validate file type, size, and content; add malware scanning where feasible before production.

### Reliability and performance
- Define production availability objectives before launch.
- Automate critical production backups and test restoration.
- Document RPO/RTO, incident ownership, and escalation.
- Monitor health, errors, API/database latency, and actionable alerts.
- Optimize mobile-first use and constrained networks using image optimization, lazy loading, code splitting, caching, and pagination.
- Monitor Core Web Vitals; avoid excessive animation and oversized bundles.

### Accessibility and maintainability
- Use semantic, keyboard-accessible interfaces, visible focus, labels, useful validation, accessible dialogs, adequate contrast, and reduced-motion support.
- Progress toward WCAG 2.2 AA.
- Use TypeScript, consistent linting/formatting, domain-separated business logic, versioned migrations, documented APIs, and automated tests.
- Avoid premature microservices; begin with a modular monolith and API-first boundaries.

## 13. Preferred Technology Direction

| Layer | Preferred direction | Implementation note |
|---|---|---|
| Web | Next.js, React, TypeScript | App Router; use server/client components appropriately |
| Styling | Tailwind CSS + custom components | Central design tokens |
| Backend | Next.js API and/or Cloudflare Workers | Choose after runtime compatibility review |
| Database | Supabase PostgreSQL | Migrations, indexes, RLS, backups |
| Authentication | Supabase Auth | Server-side authorization remains mandatory |
| Storage | Supabase Storage and/or Cloudflare R2 | Private access and lifecycle controls |
| Email | Resend | Transactional email; SPF/DKIM/DMARC |
| Payments | Razorpay | Server verification, webhook validation, reconciliation |
| Edge/security | Cloudflare | CDN, DNS, security as appropriate |
| Development | GitHub, Claude Code, VS Code, Docker | Private repository and protected secrets |

Verify current provider documentation, terms, pricing, quotas, data regions, and runtime compatibility before production decisions.

### Architecture principles
- Modular monolith first; API-first domain boundaries.
- Business rules and privileged data access remain server-side.
- Validate every trust boundary.
- Use database transactions for multi-step financial/workflow changes.
- Use idempotency for payment and webhook processing.
- Add background jobs only when needed.
- Split services only when scale, reliability, team ownership, or deployment needs justify the operational cost.

## 14. Governance and Decision Rights

YCS management approval is required before production activation of:
- Public company particulars and marketing claims.
- Service availability and descriptions.
- Commercial rates, fees, commissions, and refund rules.
- Contract templates and responsibility allocation.
- Job publication and employer authorization policy.
- Candidate/employee data collection and retention.
- Payroll rules, deductions, overtime, and statutory calculations.
- International recruitment.
- Production payment processing.
- Public launch and major releases.

### Claude Code implementation rules
1. Read this document and relevant module specifications before coding.
2. Inspect the repository before changing files.
3. Preserve existing working functionality unless change is required.
4. Never invent policies, legal wording, credentials, API keys, provider IDs, prices, statistics, or real customer data.
5. Use clearly labelled placeholders for unknown configuration.
6. Ask for clarification when a decision affects legal compliance, money, sensitive personal data, access control, or production infrastructure.
7. Implement server-side authorization and validation.
8. Add migrations and tests for schema or business-rule changes.
9. Never perform destructive database operations without explicit approval and a verified backup.
10. Keep secrets out of source control and logs.
11. Report changed files, migrations, tests, limitations, and manual configuration.
12. Do not claim completion unless implementation and tests support the claim.

## 15. Compliance and Professional Review

This specification is **not legal, tax, accounting, immigration, or employment advice**. Before production, obtain qualified professional review of requirements relevant to actual operations, which may include Indian labour and employment laws, state-specific registrations, wages/overtime/leave/social-security, payroll, GST/TDS, recruitment and staffing obligations, contractual employer/client responsibilities, privacy and personal-data protection, website terms, electronic records, payment-provider terms, and country-specific rules before international activity.

The platform may support compliance records and workflows; it must not be represented as automatically guaranteeing legal compliance.

## 16. MVP Acceptance Criteria

Controlled beta is acceptable only when:
- Public pages work on mobile, tablet, and desktop.
- English, Bengali, and Hindi foundations work for approved content.
- Public registration is restricted to permitted account types; internal accounts are invite-only.
- Authentication, verification, reset, and server-side authorization are tested.
- Candidate and employer data are isolated by access policy.
- Job publication requires authorized review and approval.
- Candidates can apply and view permitted application statuses.
- Recruitment staff can manage the basic pipeline with audit history.
- Employer requests are traceable to an authorized company contact.
- Staffing and employee records enforce role/organization boundaries.
- Payroll inputs are configurable and reviewable; legal validation is not assumed.
- Invoice/payment records are auditable and payment webhooks verified server-side.
- Sensitive files are private and access-controlled.
- Sensitive actions are logged.
- Backup restoration is tested outside production.
- Critical workflows have automated or documented manual tests.
- No unresolved critical security issue remains.
- Legal, privacy, contract, and financial policies are professionally reviewed before relevant production features are activated.
- An authorized YCS owner approves release.

## 17. Implementation Priorities

**Priority 0 — Foundation:** repository, environments, design tokens, routing, migrations, authentication, RBAC, audit baseline, error handling, logging, CI.

**Priority 1 — Public acquisition:** public website, CMS basics, service pages, contact forms, candidate/employer enquiries, multilingual foundation, SEO basics.

**Priority 2 — Recruitment core:** candidate and employer profiles, job requests, approval, job portal, applications, recruitment pipeline, interviews.

**Priority 3 — Operations:** staff workspace, staffing basics, employee records, attendance, HR documents, support, partner and training basics.

**Priority 4 — Finance and communications:** invoice records, payment integration, reconciliation, transactional notifications, reporting.

**Priority 5 — Production hardening:** security/privacy review, performance/accessibility testing, backup restore, monitoring, incident runbook, staff training, controlled release.

Do not prioritize advanced AI, public SaaS tenancy, microservices, or international operations ahead of stable core workflows.

## 18. Claude Code Master Prompt

> You are implementing the Youthasia Consultancy Services (YCS) website and internal business operations platform. First read `01-project-overview-and-business-requirements.md` and all relevant project specification files in the repository.
>
> Treat the specifications as business requirements. Do not invent missing policies, prices, legal claims, credentials, provider configuration, client data, or statistics. If a decision affects legal compliance, money, sensitive personal data, access control, or production infrastructure and is unspecified, stop and ask for clarification.
>
> Inspect the repository and report its structure, framework, dependencies, environment setup, and existing implementation. Then propose a small ordered implementation plan. Do not overwrite or delete existing work without explaining why and obtaining approval for destructive changes.
>
> Implement progressively using a modular monolith and API-first boundaries. Use TypeScript, server-side authorization, least-privilege RBAC, RLS where appropriate, validated inputs, private document storage, audit logging, versioned migrations, and tests for critical workflows. Never rely on frontend-only access checks.
>
> Keep international recruitment, advanced multi-currency accounting, public SaaS tenancy, autonomous hiring decisions, and other future capabilities disabled unless explicitly approved.
>
> After each implementation unit, report the summary, files changed, migrations, required environment variable names (never secret values), tests and results, security considerations, limitations, and next recommended task. Do not claim completion when tests or configuration are missing.

## 19. Open Decisions Register

Use placeholders until management confirms the following:

| Decision | Required confirmation |
|---|---|
| Legal business particulars | Registered entity name, address, registration and tax particulars if applicable |
| Public contact details | Approved phone, email, address, business hours |
| Service availability | Services actually offered at launch |
| Commercial policy | Placement, staffing, training, partner and other fee rules |
| Candidate fee policy | Whether any candidate-facing fee is permitted; legal review required |
| Employer verification | Required documents and approval authority |
| Candidate verification | Required data/documents and lawful purpose |
| Data retention | Periods by record type and deletion process |
| Payroll responsibility | YCS/client/other employer responsibility per engagement |
| Payroll configuration | Approved components, statutory rules, reviewer |
| Payment activation | Merchant account, webhook, refund, reconciliation policy |
| Support operations | Support contact, hours, escalation and response targets |
| Production hosting | Approved region, account owner, budget, backup plan |
| Launch approval | Authorized business approver and release checklist |

## 20. Document Control

This is the foundational business baseline for the YCS project. More detailed module specifications may refine implementation but must not silently contradict core business rules. If documents conflict, record the conflict and request an authorized decision. Changes to scope, account types, commercial model, international activation, data policy, or legal responsibilities require documented approval. Keep this file version-controlled and update its version and change notes after approved changes.

**End of Document 01.**
