# YCS MASTER BLUEPRINT
## Youthasia Consultancy Services — Website & Business Operations Platform

**Brand:** Youthasia Consultancy Services (YCS)  
**Tagline:** “Building Workforce, Shaping Tomorrow.”  
**Document type:** Master Project Blueprint  
**Audience:** YCS project owner, product/design team, developers, QA, operations, Claude Code  
**Instruction language:** Hybrid English + Bengali  
**Initial market:** West Bengal, India  
**Initial currency:** INR  
**Initial languages:** English, Bengali, Hindi  
**Architecture:** Modular Monolith + API-First  
**Delivery model:** MVP First + Hybrid Progressive Launch  
**Development workflow:** Claude Code Agentic Development + GitHub + Automated Testing + Human Review + Controlled Deployment  
**Status:** Requirements baseline compiled from the discovery decisions. Items explicitly marked Future are not launch capabilities.

---

# 1. Executive Summary

YCS is building a professional recruitment and workforce-solutions website and internal business operations platform. It is not merely a brochure website or a public job board. It combines a public corporate website, candidate and employer portals, internal staff operations, partner management, recruitment workflows, staffing/workforce administration, basic HR and payroll, billing, legal/document management, analytics, support and administration.

The platform will launch progressively. The first release should deliver a functional MVP across the selected core modules, while keeping the architecture modular and secure enough for later expansion. All features must be classified as **MVP**, **Post-Launch**, or **Future**. A future feature must not be shown as active or available until it has been implemented, tested and approved.

YCS will initially operate in West Bengal, then expand to selected Indian metro cities and Pan-India. International recruitment is planned for a later phase and must remain inactive until country-specific legal, licensing, contractual and operational readiness has been verified.

## 1.1 Product goals

1. Establish a premium, trustworthy public brand presence for YCS.
2. Allow candidates to register, maintain profiles and apply for verified jobs.
3. Allow employers and corporate clients to submit recruitment and staffing requirements.
4. Give YCS recruiters tools to manage vacancies, candidates, interviews and placements.
5. Support basic staffing deployment, attendance, HR administration and payroll workflows.
6. Support billing, payments, invoices and financial records.
7. Give partners a controlled registration, referral and commission-tracking experience.
8. Provide secure internal dashboards and Super Admin controls.
9. Keep all sensitive records protected by role-based permissions and auditable access.
10. Support progressive feature, geographic, language and technology expansion.

## 1.2 Non-goals for initial launch

- The platform is not initially a third-party SaaS product.
- Advanced multi-tenant enterprise workspaces are not MVP scope.
- International recruitment is not active at launch.
- A native mobile app is not the first delivery target; responsive web comes first.
- Advanced AI recruitment, autonomous hiring decisions and advanced workflow builders are not MVP scope.
- The MVP should not be over-engineered into microservices.

---

# 2. Business Profile and Operating Model

## 2.1 Business type

Recruitment Agency & Workforce Solutions.

## 2.2 Service portfolio

Selected services:

- Staffing Solutions: temporary, permanent and contract employees.
- Executive Search: CEO, director, manager and senior-level recruitment.
- IT & Technical Recruitment: developers, engineers and IT specialists.
- General Workforce Solutions: office staff, factory workers, security, hospitality and field workers.
- International Recruitment: future capability; inactive at launch.
- HR Outsourcing & Consulting.
- Payroll & Workforce Management.
- Training & Skill Development.
- Custom Services.

## 2.3 Customer and account categories

The system supports eight account categories:

1. **Job Seekers / Candidates** — registration, profile/CV, job search, applications, interviews and status tracking.
2. **Employers / Companies** — company profile, vacancies, recruitment requests and candidate coordination.
3. **Corporate Clients** — bulk hiring, staffing, workforce outsourcing and HR/payroll service requirements.
4. **International Employers** — future account type; activation requires country-specific checks.
5. **Recruitment Partners / Agencies** — partner profile, referrals, collaboration and commission tracking.
6. **Training Institutions** — institution profile, training enquiries and selected training operations.
7. **Internal YCS Staff / Employees** — recruiters, HR managers, account managers and operations staff.
8. **Administrators** — Admin, Super Admin and authorized department managers.

Internal staff and administrator accounts are invitation-controlled by authorized YCS administrators. They must not use unrestricted public self-registration.

## 2.4 Geographic rollout

- Phase 1: West Bengal.
- Phase 2: selected metro cities — Kolkata, Delhi, Mumbai, Bengaluru, Chennai and Hyderabad.
- Phase 3: Pan-India.
- Later: international markets after legal and operational approval.

Location models must support country, state, city, district/region, worksite and branch as appropriate. Do not hard-code Kolkata-only assumptions into the database.

## 2.5 Operating model

Initial model: **Staffing Agency Model**.

Later approved expansion:
- Recruitment Agency Model.
- Staffing Agency Model.
- Workforce Outsourcing Model.
- Managed Workforce Model.

Employment status, employer-of-record responsibility, supervision, payroll obligations, deployment conditions and contractual liability must be explicitly represented in the applicable service agreement. The software must not assume YCS is the employer of record for every placement.

## 2.6 Revenue model

Initial:
- Placement Fee.

Planned progressive revenue streams:
- Monthly Staffing Margin / service charge.
- Contract-Based Revenue.
- Payroll & HR Management Fee.
- Recruitment Service Packages.
- Executive Search Fee.
- Training Revenue.
- International Recruitment Fee, only where lawful and approved.
- Partner Commission Model.
- Employer/Corporate service subscriptions or retainers.

---

# 3. Scope Classification and Delivery Phases

Every feature in the backlog must carry one of these labels:

- **MVP:** required for the first controlled launch.
- **Post-Launch:** approved for implementation after MVP stabilization.
- **Future:** architecture may anticipate it, but it is not active.
- **Blocked / Requires Approval:** cannot proceed until legal, provider, budget or owner approval is obtained.

## 3.1 Release stages

1. Internal Testing.
2. Closed Beta.
3. Public Beta.
4. Official Public Launch.
5. Post-launch optimization and progressive expansion.

## 3.2 Development stages

- Stage 0: repository, environments, design system, security baseline and project documentation.
- Stage 1: MVP public website, authentication, core portals and recruitment workflows.
- Stage 2: staffing, HR, payroll, billing, partner, training and support modules.
- Stage 3: integration, analytics, monitoring, hardening, UAT and production readiness.
- Stage 4: progressive post-launch features.
- Stage 5: future national/global expansion and advanced architecture only when justified.

## 3.3 MVP breadth

The user selected all 20 MVP module groups. “All modules in MVP” means each must have a usable basic implementation, not that every advanced feature described in the wider roadmap must be delivered at launch.

MVP groups:
A. Public Website & CMS  
B. Registration, Login & Verification  
C. Candidate Dashboard & Profile  
D. Job Portal & Job Applications  
E. Employer Dashboard & Company Management  
F. Recruitment & Candidate Management  
G. Basic Staffing Management  
H. Basic Payroll Management  
I. Basic HR Management  
J. Admin & Super Admin Panel  
K. Legal & Document Management  
L. Notifications & Communication  
M. Payment, Invoice & Billing  
N. Basic Analytics & Reporting  
O. Customer Support & Helpdesk  
P. Partner Management  
Q. Training Management  
R. Basic Automation  
S. Basic Organization Management  
T. Basic Security, Backup & Monitoring

Critical security, privacy, legal review, data integrity and recoverability are release gates, not optional add-ons.

---

# 4. Brand, Design and Experience Direction

## 4.1 Brand identity

- Official name: Youthasia Consultancy Services.
- Short name: YCS.
- Tagline: “Building Workforce, Shaping Tomorrow.”
- Personality: Royal, Premium, Professional, Trustworthy, Heritage-Inspired.
- Direction: Royal Luxury.
- Logo direction: premium emblem and elegant typography; final logo artwork must be approved separately.

Suggested initial palette (design tokens remain configurable):
- Royal Blue: `#101D3A`
- Royal Gold: `#D4AF37`
- Heritage Ivory: `#F5F0E6`

## 4.2 Public website visual system

Hybrid Corporate + Luxury + Futuristic:
- Professional corporate structure.
- Luxury visual identity.
- Futuristic interactive elements.
- Premium UX.

Homepage layout is custom hybrid:
- Classic Corporate.
- Modern SaaS.
- Luxury Editorial.
- Futuristic Interactive.

Do not use a generic template without adapting it to YCS's brand and page structure.

## 4.3 Typography

- Headings: elegant royal serif.
- Body: readable sans-serif.
- Buttons: premium semi-bold.
- Special labels: restrained accent typography.
- English, Bengali and Hindi font coverage must be tested. Bengali/Hindi readability and correct line-height take priority over decorative typography.

## 4.4 UI component style

Selected visual directions:
- Luxury floating cards.
- 3D cards.
- Glassmorphism.
- Neumorphism.
- Royal borders and gold accents.
- Image-based premium cards.
- 3D royal-gold icons.

These are a design vocabulary, not a requirement to apply every effect everywhere. Performance, contrast, usability and consistency take priority.

## 4.5 Responsive and accessibility

- Fully responsive: mobile, tablet, laptop, desktop and large screens.
- Basic accessibility in MVP: readable type, sufficient contrast, labels, keyboard usability, clear navigation and validation.
- Progressive target: WCAG 2.2 AA, screen-reader support, ARIA, focus management and accessibility testing.
- Reduced-motion support is required for animation-heavy UI.
- Custom cursor is desktop-only and must not replace standard keyboard/touch behavior.

## 4.6 Animation and loading

- Smooth page transitions.
- 3D effects and luxury motion graphics where appropriate.
- Custom cursor effects on desktop.
- Performance-based adaptive animations.
- Loading screen: short Royal Blue & Gold 3D logo animation, never a long blocking delay.
- Error/empty states: 3D illustration style with clear actionable text.

---

# 5. Sitemap and Navigation Architecture

Account-based navigation and permissions apply throughout.

## 5.1 Public Website

- Home
- About YCS
- Services
- Service detail pages
- Industries
- Industry detail pages
- Jobs / Job Search
- Job detail
- For Employers
- For Job Seekers
- Recruitment Process
- Why Choose YCS
- Training & Skill Development
- International Recruitment (future page; clearly marked inactive or hidden until approved)
- Blog / Related Articles
- Contact & Enquiry
- FAQ
- Login
- Registration
- Legal pages

## 5.2 Authentication

- Login
- Role-specific registration entry
- Email verification
- Mobile verification
- OTP verification
- Password reset/recovery
- 2FA challenge
- Account approval / pending verification state
- Terms and privacy consent

## 5.3 Candidate Portal

- Candidate Dashboard
- My Profile
- Education & Qualifications
- Work Experience
- Skills & Languages
- Resume/CV Builder
- Resume Uploads
- Portfolio & Projects
- Job Preferences
- Profile Visibility
- Job Search
- Saved Jobs / Saved Searches
- My Applications
- Application Detail & Status
- Interview Schedule
- Documents
- Notifications
- Privacy Settings
- Account Activity
- Help & Support

## 5.4 Employer Portal

- Employer Dashboard
- Company Profile
- Business Verification
- Branches
- Company Users
- Roles & Permissions
- Job Vacancies
- Create/Edit Vacancy
- Recruitment Requests
- Candidate Management
- Shortlists
- Interview Coordination
- Contracts
- Billing & Payments
- Communication
- Notifications
- Help & Support

## 5.5 Corporate Client Portal

- Corporate Dashboard
- Organization Profile
- Staffing Requirements
- Bulk Recruitment Requests
- Workforce/Deployment Overview
- Contract Management
- Billing & Payment History
- Authorized Users
- Communication
- Support

## 5.6 Internal Staff Portal

- Staff Dashboard
- Assigned Tasks
- Candidate & Recruitment Workspace
- Job/Employer Workspace (permission-gated)
- Interview Calendar
- Staffing & Deployment
- Employee Records
- Attendance
- HR Administration
- Internal Announcements
- Documents
- Basic Reports
- Profile & Account Settings

## 5.7 Partner Portal

- Partner Dashboard
- Partner Profile
- Verification Status
- Referral Links
- Referral Records
- Commission Tracking
- Communication & Support
- Account Activity

## 5.8 Training Institution Portal

- Institution Profile
- Training Program Information
- Training Enquiries
- Student Registration (selected basic workflow)
- Trainer Management (selected)
- Offline Training Management
- Assessment & Examination
- Training Fees & Payments

## 5.9 Admin & Super Admin

- Admin Dashboard
- User Accounts
- Account Approval & Verification
- Candidate Management
- Employer & Company Management
- Job Approval & Management
- Recruitment Operations
- Staffing & Workforce
- Payroll Approval
- HR Management
- Partner Management
- Training Management
- Support Tickets
- CMS & Public Website
- Notifications
- Payments, Invoices & Accounting
- Legal & Documents
- Analytics & Reports
- Organizations
- Feature & Module Management
- Activity Logs & Audit Trail
- Security Monitoring
- Backup & Recovery Controls
- System Settings

## 5.10 Legal & Support

- Terms & Conditions
- Privacy Policy
- Cookie Policy
- Candidate Consent
- Employer Agreements
- Staffing Contracts
- Recruitment Service Agreements
- Document Signing / verification flows
- Support ticket entry
- FAQ and help content

---

# 6. Homepage Specification

The homepage contains all selected 18 content sections plus header and footer. CMS should eventually control visibility and order.

## 6.1 Header and navigation

- Fully custom Royal Navigation.
- Royal Blue & Gold styling.
- Premium typography.
- Custom dropdowns and elegant hover interactions.
- Brand-matched icons.
- Sticky and responsive desktop/mobile behavior.
- Separate Login and Registration CTAs.
- Mobile navigation must be keyboard and touch accessible.

## 6.2 Hero section

Hybrid Hero containing:
- Static premium banner and text.
- Slider for campaigns or rotating messages.
- Video hero on selected pages only.
- Interactive hero elements/animated graphics.

Recommended behavior: static hero as the reliable default; slider only where it adds value; video on selected landing pages; interactive effects progressively. Optimize for mobile and reduced motion.

## 6.3 Homepage section order

1. Header & Navigation
2. Hero Section
3. About YCS
4. Our Services
5. Industries We Serve
6. Featured Jobs
7. For Employers
8. For Job Seekers
9. Recruitment Process
10. Why Choose YCS
11. Training & Skill Development
12. International Recruitment — Future Planning
13. Statistics & Achievements
14. Client & Partner Showcase
15. Testimonials & Success Stories
16. Related Blog Articles
17. Contact & Enquiry
18. FAQ
19. Premium Footer

## 6.4 Section requirements

### About YCS
Explain company purpose, services, operating approach and trust principles. Publish only verified company facts.

### Services
Premium service cards, featured service highlights and animated showcase. Each card links to a detailed service page.

### Industries
Image-based cards, featured industries, search/filter and industry detail pages. Admin can later create custom industries, subcategories and job classifications.

### Featured Jobs
Premium job cards showing:
- Job title
- Company
- Location
- Employment type
- Salary range (if approved for display)
- Apply CTA

Only approved, published and non-expired jobs appear.

### For Employers
Royal corporate banner, employer benefits, employer registration CTA, recruitment proposal CTA and dedicated employer landing page.

### For Job Seekers
Career banner, opportunities, latest jobs, candidate benefits, registration CTA, success stories and dedicated candidate landing page.

### Recruitment Process
Separate candidate journey and employer journey.

### Why Choose YCS
Premium trust/quality showcase, key advantages, professional expertise and dedicated detail page. Do not make unverified superiority claims.

### Training
Premium training cards and available programs. Show only actual approved programs.

### International Recruitment
Future-only. Do not accept live overseas recruitment requests or imply active legal authorization before readiness approval.

### Statistics
Animated and real-time counters are allowed only when sourced from verified data. Never fabricate candidate, employer, job, placement or industry counts.

### Client & Partner Showcase
Actual client/partner logos only with permission.

### Testimonials
Text, photo and video testimonials; candidate/employer/partner reviews; ratings; verified badge; dedicated page; admin moderation. Reviews must be genuine, permissioned and traceable.

### Blog
Basic blog listing/detail, categories, author, date, image, content and SEO. Homepage shows related articles by category, industry and tags.

### Contact & Enquiry
Contact banner, contact form, contact cards, WhatsApp contact and enquiry types:
- General
- Job Seeker
- Employer
- Corporate Recruitment
- Partner
- Training

Submissions enter the admin lead workflow.

### FAQ
Compact accordion FAQ. Future expansion may add categories, search and multilingual content.

### Footer
Premium Royal Footer, copyright and brand identity, back-to-top control. Legal and contact links should be included in the final navigation configuration.

---

# 7. Registration, Authentication and User Management

## 7.1 Registration flow

Advanced registration:
1. Choose account type.
2. Enter role-specific details.
3. Verify email OTP.
4. Verify mobile OTP.
5. Create password.
6. Accept relevant Terms, Privacy and consent notices.
7. Complete profile.
8. Submit required documents where applicable.
9. Complete admin/business verification where required.
10. Activate account and route to the correct dashboard.

## 7.2 Role-specific registration

- Candidate: personal, education and experience information.
- Employer: company, business and contact-person information.
- Corporate Client: corporate details and staffing needs.
- International Employer: future, country and company checks.
- Recruitment Partner: agency/business details and documents.
- Training Institution: institution details and programs.
- Staff/Admin: invitation by authorized YCS admin only.

## 7.3 Verification

- Email OTP.
- Mobile OTP.
- Account approval.
- Employer/vendor verification.
- Identity and document verification.
- Role-specific verification requirements.

Verification must be proportionate to account type, service and risk. Collect the minimum necessary data.

## 7.4 Login methods

- Email + password.
- Email OTP.
- Google login (when configured).
- Role-based dashboard redirection.
- Password reset/recovery.
- Biometric login as a future mobile-app capability.

## 7.5 Password and 2FA

- Strong password requirements.
- Common/compromised password blocking where supported.
- Login attempt limiting.
- Account protection against brute force.
- Mandatory 2FA for Admin and Super Admin.
- Optional 2FA for Employer/Corporate and Candidate according to policy.
- Future hardware security key support (FIDO2/WebAuthn).

Do not implement account lockout in a way that allows trivial denial-of-service. Use layered rate limits and secure recovery.

## 7.6 Account features

- Basic account management.
- Role-based permissions.
- Basic profile and privacy settings.
- Account-specific dashboard.
- Basic notification preferences.
- Account activity overview.
- Help and support.
- Secure session management.
- Admin-controlled account status and verification.

Security alerts and legally/operationally mandatory notices cannot be disabled by ordinary notification preferences.

---

# 8. Candidate Portal and Recruitment

## 8.1 Candidate profile

Selected features:
- Personal profile.
- Education and qualifications.
- Work experience.
- Skills and languages.
- CV/resume builder.
- Multiple resume uploads (PDF, DOC, DOCX).
- Portfolio and projects.
- Job preferences.
- Profile visibility control.
- Profile completion score.

Protect CVs and personal documents with private storage and role-based access.

## 8.2 Job portal

Open Job Portal model:
- Candidates search and apply directly.
- YCS recruiters can source candidates independently.
- Search and filters.
- Job detail page.
- Apply workflow.
- Application history.
- Saved searches and recent searches as selected progressive features.

## 8.3 Job classification

Support:
- Employment type: Permanent, Temporary, Contract, Part-Time, Full-Time, Freelance, Internship, Seasonal.
- Experience: Fresher, Entry, Junior, Mid-Level, Senior, Manager, Director, Executive/C-Suite.
- Work mode: On-Site, Remote, Hybrid, Field-Based.
- Salary: Monthly, Annual CTC, Hourly, Daily Wage, Project-Based, Negotiable.
- Job classification: Skilled, Semi-Skilled, Unskilled, Professional, Technical, Non-Technical, Executive.
- Admin-created custom classifications.

## 8.4 Job fields

- Job Title
- Company Name
- Industry
- Job Description
- Responsibilities
- Required Skills
- Qualification
- Experience
- Employment Type
- Work Mode
- Location
- Salary Range
- Number of Vacancies
- Application Deadline
- Benefits
- Required Documents
- Admin-configured additional fields

## 8.5 Job posting authorization

Employers can submit their own vacancies. YCS recruiters may submit only with recorded employer authorization. Every vacancy passes verification and Admin approval before publication.

Suggested states:
Draft → Pending Approval → Approved → Published → Paused / Expired / Closed  
Rejected is a terminal/revisable review outcome with reason and audit history.

## 8.6 Candidate applications

Application states:
- Applied
- Under Review
- Shortlisted
- Interview Scheduled
- Selected
- Rejected
- Withdrawn

Features:
- Application dashboard.
- Status tracking.
- Interview management.
- History.
- Withdrawal.
- Notifications.
- Recruiter communication.
- Offer management.
- Document submission.
- Application analytics.

Preserve who changed a status, when and why where appropriate.

## 8.7 Candidate search and matching

Selected features:
- Advanced candidate search.
- Smart filters.
- Skill-based matching.
- AI-assisted matching.
- Resume search.
- Shortlists.
- Candidate comparison.
- Recruiter notes.
- Talent pool.
- Bulk candidate management.
- Privacy/access control.

AI is assistive only. Do not allow AI to autonomously make final hiring decisions. Use explainable criteria, bias testing, human review and appropriate consent.

## 8.8 Interviews

- Scheduling.
- Multiple rounds.
- Online meeting integrations (Google Meet, Zoom, Teams) when configured.
- Offline interviews.
- Calendar.
- Interviewer management.
- Feedback and scorecards.
- Reminders.
- Rescheduling/cancellation.
- History and reports.

---

# 9. Employer, Corporate and Recruitment Operations

## 9.1 Employer management

- Company profile.
- Business verification.
- Multiple branches.
- Multiple user accounts.
- Role and permission management.
- Job vacancy management.
- Recruitment requests.
- Candidate management.
- Contract management.
- Employer dashboard.
- Billing/payment history.
- Employer communication.

## 9.2 Recruitment workflow

Suggested high-level flow:

`Employer Enquiry → Employer Verification → Recruitment Request → Service/Contract Review → Vacancy Authorization → Job Approval → Candidate Sourcing → Screening → Shortlist → Interview → Selection/Offer → Placement → Follow-up`

Configure workflow by service type. Do not assume every recruitment engagement follows exactly the same steps.

## 9.3 CRM

Selected:
- Basic contact management.
- Customer/client profiles.
- Communication history.
- Follow-up reminders.
- Automated follow-ups.

Respect consent, opt-outs and contact preferences.

## 9.4 Lead management

Forms selected:
- Contact.
- Job seeker registration.
- Employer enquiry.
- Corporate recruitment request.
- Staffing requirement.
- Partner registration.
- Training enquiry.

Lead workflow:
`New → Under Review → Assigned → Contacted → Qualified → Converted / Rejected`

Includes submission dashboard, lead status, spam/bot protection, analytics/reports and export/data management. Custom form builder and automated lead assignment are not initial scope.

---

# 10. Staffing, Workforce, HR and Payroll

## 10.1 Staffing and workforce management

Selected features:
- Employee database.
- Employee onboarding.
- Client assignment.
- Worksite/branch assignment.
- Deployment management.
- Attendance.
- Shift/roster management.
- Leave.
- Timesheets.
- Performance management.
- Employee documents.
- Employee exit management.
- Workforce analytics.
- Employee self-service portal.

Access must be role-specific. Client users should see only records permitted by contract and authorization.

## 10.2 Payroll

Selected initial payroll functions:
- Salary structure management (basic salary, allowances, bonuses).
- Attendance-based salary calculation.
- Overtime calculation.
- Deductions management.
- Payslip generation.
- Salary payment tracking.
- Payroll approval workflow.

Other payroll capabilities are later scope unless separately approved.

Payroll must support auditable calculations and applicable statutory requirements. No unlawful wage deductions. Tax, wage, overtime and social-security rules require qualified review.

## 10.3 Internal HR administration

- Employee records.
- Staff registration/onboarding.
- Department/designation.
- Employee roles/permissions.
- Attendance and leave.
- Task/work assignment.
- Performance evaluation.
- Internal announcements.
- Staff documents/contracts.
- Disciplinary and grievance management.
- HR reports/analytics.
- Exit and clearance.
- Internal HR dashboard.

## 10.4 Internal attendance

MVP/basic:
- Attendance records.
- Manual attendance entry.
- Present/Absent.
- Daily overview.
- Monthly report.
- Admin-controlled management.

Check-in/out, QR, location-based attendance and advanced self-service are later capabilities. Do not collect precise location unless a separately approved, lawful and necessary feature requires it.

## 10.5 Internal task management

Basic:
- Task creation and assignment.
- Task description.
- Assigned staff information.
- Basic task list.

Advanced priorities, deadlines, Kanban and workload analytics are later scope.

## 10.6 Internal communication

Basic:
- Internal announcements.
- Staff notifications.
- Company updates.
- Department notices.
- Announcement history.
- Admin-controlled publishing.

Advanced chat, channels and collaborative workspaces are later.

---

# 11. Training, Partner and Support Modules

## 11.1 Training management

Selected:
- Offline training.
- Trainer management.
- Student registration.
- Assessment and examination.
- Training fees and payments.

Advanced LMS/video courses/certificates are not automatically included in MVP.

## 11.2 Partner ecosystem

Basic partner ecosystem:
- Partner registration.
- Basic profile.
- Verification and approval.
- Referral management.
- Basic commission tracking.
- Partner dashboard.
- Communication and support.

Advanced multi-level networks, custom commission rules, automated settlements, agency/vendor management and regional partner networks are future scope.

## 11.3 Customer support

Selected:
- Support ticket system.
- Ticket priority and assignment.

Other advanced helpdesk automation and knowledge base functions are later scope. Provide ticket status and history where required for a usable workflow.

---

# 12. CMS, Content and Media

## 12.1 CMS

Selected:
- Dynamic page management.
- Section management.
- SEO management.
- Banner/promotional content.
- Content scheduling.
- Draft/review/approval workflow.
- CMS role/permission management.
- Version history and restore.

## 12.2 Blog

Basic blog:
- Listing and detail pages.
- Title, image and content.
- Categories.
- Author and date.
- Basic SEO.
- Admin management.
- Draft/Published states.

## 12.3 Media library

Basic media library:
- Upload, preview and manage images, logos, banners and documents.
- Basic organization.
- Admin access.

CDN-based delivery via Cloudflare. Advanced compression, resizing, bulk upload and DAM are future scope.

## 12.4 Content governance

- Never publish unverified claims, statistics, client logos or testimonials.
- Use draft/review/approval before publishing high-impact content.
- Keep version history and restore capability.
- Legal pages require appropriate review and approval.

---

# 13. Notifications, Messaging and External Integrations

## 13.1 Notification channels

Selected:
- In-app notifications.
- Email.
- WhatsApp.
- Push notifications.
- Automated event-based notifications.
- Role-based notifications.
- Notification history/logs.

WhatsApp and push require suitable providers, user consent and policy compliance.

## 13.2 Email

Professional and transactional email:
- Official addresses such as info@, contact@, jobs@ and support@ once custom domain is configured.
- Registration and OTP.
- Password reset.
- Application and status updates.
- Interview notices.
- Employer updates.
- Invoice/payment notifications.

Selected provider: Resend. Configure SPF, DKIM and DMARC when a custom domain is used.

## 13.3 WhatsApp

Selected capabilities:
- Basic WhatsApp Business contact.
- Click-to-chat.
- WhatsApp Business API.
- Automated WhatsApp notifications.
- OTP/verification messages.
- Two-way messaging.

Use approved templates where required, obtain consent and respect opt-outs. Do not send unsolicited bulk messages.

## 13.4 Social media

Selected platforms:
- Facebook
- Instagram
- LinkedIn
- X
- WhatsApp
- Telegram
- Google Business Profile

A social media management dashboard is selected for connected accounts, content planning/scheduling where APIs allow, activity overview and basic performance tracking. All platform permissions, terms and API limitations apply.

## 13.5 API integrations

Phase 1 selected:
- REST API.
- API authentication/authorization.
- Calendar integration.
- Video meeting integration.
- Cloud storage integration.
- Custom API integration.
- Developer portal.
- API usage analytics/monitoring.

Later:
- GraphQL.
- Webhooks.
- API key management.
- Advanced rate limiting.
- Third-party software integrations.
- CRM/HRMS/ERP/accounting integrations.

---

# 14. Payments, Billing and Accounting

## 14.1 Payment gateway

Selected:
- Razorpay integration.
- Custom checkout page.
- Recurring/subscription payments where approved.
- Refund/cancellation management.
- Payment history and transaction logs.

Other gateways and payment methods may be future expansion.

## 14.2 Billing and accounting

Selected:
- Automatic invoice generation.
- GST calculation/management.
- Staffing monthly billing.
- Placement fee billing.
- Subscription billing records.
- Expense management.
- Income/expense tracking.
- Financial reports/analytics.
- Payment reconciliation.
- Accounting ledger.

## 14.3 Financial controls

- Initial INR accounting.
- Future multi-currency, exchange rates and country-specific financial rules.
- Server-side payment verification.
- Idempotent payment processing.
- Auditable ledger and reconciliation.
- Permission-based financial access.
- Refund and adjustment approval.
- No storage of raw card details.
- GST/TDS and payroll tax treatment must be reviewed by a qualified professional.

---

# 15. Admin, Organization and Governance

## 15.1 Admin capabilities selected

- Super Admin dashboard.
- Role-based access control.
- User approval and verification.
- Partner management.
- Support ticket management.
- Activity logs and audit trail.
- Security/access monitoring.
- Reports and analytics.
- Backup and recovery controls.
- Feature and module management.

## 15.2 Organization management

Basic organization management:
- Organization registration/profile.
- Organization dashboard.
- Organization Admin.
- Member management.
- Basic settings.

Advanced multi-tenancy, strict enterprise workspaces and white-label capabilities are later scope. Nevertheless, secure organization data boundaries are required from the beginning.

## 15.3 Administrative governance

YCS owns and controls:
- Source code and private repository.
- Database and business records.
- Domain and hosting accounts.
- Infrastructure and integration accounts.
- Project documentation.

Super Admin has broad platform control but must still use strong authentication, least privilege where possible, approval gates and audit logs. Multiple admin accounts and role-based admin access are supported.

---

# 16. Security, Privacy and Trust

## 16.1 Selected security baseline

- SSL/TLS.
- Role-based security and permissions.
- Encryption at rest.
- Login attempt protection.
- Firewall and DDoS protection.
- Privacy and consent management.
- Vulnerability scanning/security testing.
- Fraud/suspicious activity alerts.
- Secure document upload/storage.
- Cloudflare Turnstile/invisible CAPTCHA as appropriate.
- Secure session management.
- Email OTP 2FA; mandatory for Admin/Super Admin.
- Server-side authorization and RLS.
- Audit trail and security monitoring.

## 16.2 Trust and verification

Basic:
- Email OTP.
- Mobile OTP.
- Account verification.
- Basic document verification.
- Employer/business verification.
- Identity verification.

Advanced risk scoring, fraud analytics, continuous monitoring and automated dispute workflows are later scope.

## 16.3 Privacy controls

- Consent capture and versioning.
- Data minimization.
- Purpose-based access.
- Private document storage.
- Export audit trail.
- Retention and deletion policy.
- Data subject request process where applicable.
- Secure handling of identity, CV, employment and financial data.
- No sensitive information in application logs or analytics by default.

## 16.4 Legal and compliance management

Selected legal/document capabilities:
- Terms & Conditions.
- Privacy Policy.
- Cookie Policy and consent.
- Candidate consent.
- Employer agreement.
- Staffing contract.
- Recruitment service agreement.
- Digital signing integration.
- Document verification workflow.
- Contract expiry/renewal alerts.
- Legal templates.
- Compliance checklist.
- Regulatory update management.
- Legal audit trail.
- Document version control.
- Account-wise document access.
- Data protection/privacy compliance.
- Country-specific legal framework for future international expansion.

All legal documents, contracts, policies and country-specific requirements require qualified review. This blueprint is not legal advice.

---

# 17. Analytics, Search and Feedback

## 17.1 Analytics

Selected:
- Master business dashboard.
- Website traffic analytics.
- User activity analytics.
- Real-time analytics.
- Custom KPI management.
- Role-based analytics dashboards.

Metrics must be based on verified data and access permissions. Do not expose personally identifiable information unnecessarily.

## 17.2 Search

Selected:
- Advanced search and filters.
- Recent searches.
- Saved searches.
- Real-time search.

Basic global website search also includes page/content search and a results page. Search results must respect role-based permissions and private candidate data restrictions.

## 17.3 Feedback and reputation

Selected:
- Website feedback.
- Employer reviews/ratings.
- Candidate experience reviews.
- Service quality ratings.
- Partner reviews.
- Feedback forms.
- Admin moderation.
- Verified reviews.
- Complaint/dispute feedback.
- Review response management.
- Feedback analytics.
- Review reporting and abuse detection.
- Reputation score management.
- Public testimonials and success stories.

Only genuine, permissioned and moderated feedback may be published. Do not manufacture ratings or testimonials.

---

# 18. Technical Architecture and Technology Stack

## 18.1 Approved initial stack

| Layer | Selected direction |
|---|---|
| Frontend | Next.js + React + TypeScript |
| UI styling | Tailwind CSS + custom component system |
| Backend | Next.js API / Cloudflare Workers, selected per workload |
| Database | Supabase PostgreSQL |
| Authentication | Supabase Auth |
| File storage | Supabase Storage / Cloudflare R2 |
| Email | Resend |
| Payments | Razorpay |
| CDN / DNS / security | Cloudflare |
| Container support | Docker |
| Source control | Private GitHub repository |
| Development | Local + cloud development, VS Code, Claude Code/Desktop |

Verify current service capabilities, pricing, regional availability, quotas, data-processing terms and deployment compatibility before implementation. Do not assume a free plan is production-sufficient.

## 18.2 Architecture

Initial:
- Modular Monolith.
- API-First.
- Feature/domain-based modules.
- Shared components and utilities.
- Centralized validation and error handling.
- REST API versioning.
- Centralized API client.

Future:
- Independent modules.
- Microservices only when scale/team/domain boundaries justify them.
- Plugin architecture.
- Third-party module marketplace only if separately approved.
- Distributed and multi-region infrastructure only when justified.

## 18.3 Suggested logical modules

- identity-auth
- users-profiles
- organizations
- candidates
- employers
- jobs
- applications
- recruitment
- interviews
- staffing
- workforce
- attendance
- hr
- payroll
- training
- partners
- support
- cms-content
- notifications
- payments
- billing-accounting
- legal-documents
- analytics
- audit-security
- system-admin

These are logical domains; they do not need to be separate deployable services in the MVP.

## 18.4 Frontend architecture

- Feature-based organization.
- Reusable component library.
- Design tokens.
- Separate public and portal layouts.
- App Router.
- Server/Client Components.
- SSR/SSG/ISR according to page needs.
- Central API client.
- Basic React state initially; add shared state/query tools only when complexity requires them.
- React Hook Form + Zod as the intended progressive form approach.
- Centralized errors and loading states.
- Responsive, accessible, multilingual UI.

## 18.5 Backend architecture

- Domain-oriented service layer.
- Controller/service/repository separation where appropriate.
- Centralized input validation.
- Centralized error handling.
- Server-side auth and permission checks.
- Database transactions.
- Idempotent financial operations.
- Basic background tasks initially; queues/retries progressively.
- Basic application caching initially.
- Basic API rate limiting.

## 18.6 Database strategy

- Supabase PostgreSQL.
- Modular schema.
- RLS and server-side authorization.
- Central schema documentation.
- Version-controlled migrations.
- Migration validation and rollback/recovery plan.
- Basic query optimization initially.
- Future replication/sharding/multi-region only when justified.

---

# 19. Data Architecture — Initial Entity Inventory

This is a conceptual inventory, not a final physical schema. Claude Code must produce a reviewed ER diagram, field definitions, constraints, indexes and RLS policies before implementation.

## 19.1 Identity and access

- users
- user_profiles
- account_types
- roles
- permissions
- role_permissions
- user_role_assignments
- user_sessions (metadata only; do not store raw secrets)
- verification_requests
- verification_events
- consent_records
- account_status_history
- invitations

## 19.2 Organizations and employers

- organizations
- organization_members
- organization_roles
- company_profiles
- company_branches
- business_verification_records
- employer_authorizations
- client_contracts

## 19.3 Candidate and recruitment

- candidate_profiles
- candidate_education
- candidate_experience
- candidate_skills
- candidate_languages
- candidate_preferences
- candidate_documents
- candidate_portfolios
- industries
- industry_categories
- job_categories
- job_classifications
- jobs
- job_required_skills
- job_documents
- job_approval_history
- applications
- application_status_history
- shortlists
- recruiter_notes
- talent_pools
- interviews
- interview_rounds
- interview_feedback
- offers
- placements

## 19.4 Staffing and workforce

- employees
- employee_documents
- staffing_requests
- staffing_assignments
- worksites
- shifts
- rosters
- attendance_records
- leave_requests
- timesheets
- performance_reviews
- employee_exit_records

## 19.5 HR and payroll

- departments
- designations
- staff_tasks
- announcements
- salary_structures
- salary_components
- payroll_periods
- payroll_records
- payroll_adjustments
- payslips
- salary_payment_records
- payroll_approval_history

## 19.6 Partners and training

- partners
- partner_verifications
- referral_links
- referrals
- commission_rules (future/configurable)
- commission_records
- training_institutions
- trainers
- training_programs
- student_registrations
- assessments
- training_payments

## 19.7 CMS, leads and support

- cms_pages
- cms_sections
- cms_revisions
- cms_publications
- blog_posts
- blog_categories
- media_assets
- contact_submissions
- leads
- lead_events
- support_tickets
- ticket_messages
- ticket_assignments

## 19.8 Finance and communications

- payment_transactions
- payment_webhook_events
- refunds
- invoices
- invoice_items
- expenses
- ledger_accounts
- ledger_entries
- reconciliations
- notification_events
- notification_preferences
- notification_delivery_logs
- communication_records

## 19.9 Governance and operations

- audit_logs
- security_events
- admin_actions
- feature_flags
- system_settings
- backup_records
- export_jobs
- export_audit_logs
- incident_records
- release_records

## 19.10 Data modeling rules

- Define primary keys, foreign keys, uniqueness and check constraints.
- Add created_at, updated_at and actor metadata where appropriate.
- Use explicit status enums or lookup tables with documented transitions.
- Use soft deletion only where justified; define retention and purge behavior.
- Keep audit records append-only or otherwise tamper-resistant to the extent supported.
- Avoid duplicating sensitive data across tables.
- Define organization/resource ownership boundaries.
- RLS must be tested with multiple roles and malicious cross-account access attempts.
- Do not expose internal IDs or sequential identifiers as authorization mechanisms.

---

# 20. API Design Blueprint

## 20.1 API principles

- RESTful resources.
- Versioned base path (for example `/api/v1`, subject to final route design).
- Consistent JSON request/response contracts.
- Standard error envelope.
- Pagination, sorting and filtering conventions.
- Request validation.
- Server-side authorization.
- Rate limiting.
- OpenAPI documentation.
- Idempotency for payment and retryable mutations.

## 20.2 Example logical API groups

- `/auth`
- `/users`
- `/candidates`
- `/employers`
- `/organizations`
- `/jobs`
- `/applications`
- `/recruitment`
- `/interviews`
- `/staffing`
- `/employees`
- `/attendance`
- `/hr`
- `/payroll`
- `/training`
- `/partners`
- `/support`
- `/cms`
- `/notifications`
- `/payments`
- `/invoices`
- `/analytics`
- `/admin`
- `/audit`

These are logical groupings only. Final routes must follow the API contract and permission matrix.

## 20.3 Standard response behavior

Define and document:
- Success response shape.
- Validation error shape.
- Authentication/authorization error.
- Not found.
- Conflict/state-transition error.
- Rate-limit response.
- Internal error with safe public message and correlation ID.

Never send stack traces or secrets in public API responses.

---

# 21. File and Document Management

Selected basic features:
- Upload.
- Download.
- Basic organization.
- File name/type metadata.
- Supported-format preview.
- Admin-controlled management.

Frontend:
- File selection.
- Drag/drop.
- Multiple upload where appropriate.
- Upload progress.
- File type/size validation.
- Preview.
- Secure download.
- Retry/error handling.

Backend:
- MIME and extension validation.
- File-size restrictions.
- Private storage.
- Malware scanning before processing/use.
- Metadata management.
- Role-based access.
- Activity logs.

Sensitive CV, identity, employee, contract and financial documents must never be public by default.

---

# 22. Backup, Disaster Recovery and Continuity

Selected capabilities:
- Weekly and monthly backup planning.
- Encrypted backup storage.
- Point-in-time recovery support where provider supports it.
- Disaster recovery plan.
- Restore management.
- Backup monitoring and alerts.
- Retention policy.
- Database migration management.
- Data export and portability.
- Business continuity planning.
- Basic manual backup/restore controls.
- Backup access control.
- Candidate CV, employee document and financial record backup.

**Production recommendation:** automate backups for critical database and document data. Weekly/monthly-only manual backups may not meet acceptable business recovery needs. Define RPO/RTO and perform restore tests before launch. This is a required production-readiness decision.

---

# 23. Monitoring and Observability

Selected hybrid full-stack observability:
- Basic full-stack monitoring.
- Frontend performance monitoring.
- Backend API monitoring.
- Database health monitoring.
- Real-time error tracking.
- Security event monitoring.
- Infrastructure monitoring.
- Centralized logging.
- Automated alerts and incident tracking.

Provide a central system health dashboard. Redact sensitive data from logs and error telemetry. Define alert severity, ownership, escalation and incident records.

---

# 24. Search, Data Display and Analytics UX

- Basic global content search.
- Advanced search and filters in selected business modules.
- Recent and saved searches.
- Real-time search where useful.
- Reusable tables and data grids.
- Sorting, filtering and pagination.
- Row selection and bulk actions only where permissioned.
- Export/download only for authorized roles.
- Real-time updates for application status and dashboard data where appropriate.
- Supabase Realtime for suitable database events; WebSocket for future persistent bidirectional communication where needed.
- Real-time charts and role-based dashboards.
- Priority-based alerts: critical, high, normal, informational.

Do not open unrestricted subscriptions to private database events. Authorize every realtime channel and event.

---

# 25. Internationalization and Localization

Launch languages:
- English.
- Bengali.
- Hindi.

Progressive expansion:
- Other Indian languages.
- Foreign languages during international expansion.

Requirements:
- Centralized translation files.
- Language switcher.
- Locale-aware routes where appropriate.
- Role-based language preference.
- Dynamic translation loading.
- Multilingual SEO.
- Date, time, number and currency localization.
- Correct Bengali/Hindi font rendering and line wrapping.
- Human review of important business and legal translations.

Do not rely on machine-only translations for contracts, legal policies or critical employment terms.

---

# 26. SEO and Marketing

Selected SEO features:
- Technical SEO.
- On-page SEO.
- Schema markup.
- XML sitemap.
- robots.txt.
- SEO-friendly URLs.
- Google Search Console.
- Google Analytics.
- Social integration.
- Open Graph metadata.
- Landing-page SEO.
- Local SEO.
- Blog/content marketing.
- Conversion tracking.
- Marketing campaign management.
- SEO analytics dashboard.
- Basic SEO metadata and automatic optimization.
- JobPosting structured data.

No guarantee of indexing or ranking. Structured job data must match visible, current job content and comply with search engine policies. Expired jobs must be updated/removed appropriately.

---

# 27. Performance, PWA and Mobile Roadmap

Selected performance/scalability capabilities:
- Global CDN.
- Image/asset optimization.
- Lazy loading and code splitting.
- Database query optimization.
- Caching.
- Load balancing and auto-scaling as needed.
- Background jobs/queues progressively.
- Performance monitoring.
- Error tracking/logging.
- High availability.
- Disaster recovery.
- Multi-region infrastructure later.
- Core Web Vitals.
- Stress/load testing.
- PWA support.

Mobile strategy:
1. Fully responsive website first.
2. Mobile dashboard and touch-friendly UX.
3. Push notifications as configured.
4. PWA-like experience.
5. Cross-platform mobile app (React Native or Flutter) later.
6. Biometric authentication and mobile document upload in the app phase.

Do not introduce offline behavior for sensitive workflows without a secure sync/conflict design.

---

# 28. Development Workflow, QA and Release

## 28.1 Development tools

- Local development.
- Cloud development.
- GitHub.
- Claude Code.
- Claude Desktop.
- VS Code.
- Cloudflare.
- Docker.

## 28.2 Project management

Selected:
- Basic task list.
- Kanban: To Do, In Progress, Review, Done.
- Bug/issue tracking.
- Automated progress reports.
- Development roadmap.
- Release/version management.

## 28.3 Deployment environments

- Development.
- Staging.
- Production.

## 28.4 Release controls

Selected:
- Git-based version control.
- CI/CD.
- Preview deployments.
- Manual production approval.
- Automated rollback.
- Deployment monitoring and error alerts.
- Feature flags.
- Blue-green/canary deployment where appropriate.

## 28.5 QA

Selected:
- Manual testing.
- Mobile device testing.
- Performance/load testing.
- UAT.
- Continuous QA monitoring.

Hybrid full-stack test coverage includes:
- E2E tests for registration/activation, login/dashboard, job search/application, employer recruitment, staffing/HR and payment/invoice.
- Real-time tests for notifications, status sync and dashboard updates.
- API/frontend, database, auth/RBAC, payment, recruitment, staffing/payroll and regression integration tests.

## 28.6 Release acceptance

Before public launch:
- No unresolved critical security issues.
- No known critical data-integrity failure.
- Core business workflows verified.
- Privacy and legal review complete.
- Payment sandbox tests passed; production payment activation approved.
- Backup/restore verified.
- Staging/UAT approved.
- Admin/staff training and operating procedures ready.
- Production release explicitly approved.

---

# 29. Claude Code Execution Plan

## 29.1 Operating mode

Use Hybrid Controlled Development:
- Claude plans and executes bounded tasks.
- Module-by-module delivery.
- Parallel work only for independent modules with clear interfaces.
- GitHub version control.
- Automated tests and checks.
- Human review.
- Controlled production deployment.

## 29.2 Required repository instruction

Keep `CLAUDE.md` in the repository root. It is the persistent engineering instruction file. This Master Blueprint is the product and project specification. Module-wise documents provide deeper implementation detail.

## 29.3 Claude task cycle

For each task:
1. Read `CLAUDE.md` and relevant blueprint/module docs.
2. Inspect repository and current Git status.
3. Identify dependencies and conflicts.
4. Propose implementation plan.
5. Implement a small complete increment.
6. Run lint/type/test/build checks.
7. Inspect diff and security impact.
8. Update documentation and issue status.
9. Report actual results and remaining work.
10. Stop for human approval before restricted operations.

## 29.4 Human approval required

Explicit approval is required before:
- Production deployment.
- Production DNS/domain/infrastructure changes.
- Destructive production migrations or deletion.
- Sensitive data access/export/sharing.
- Super Admin/security policy changes.
- Real charges, refunds, payouts or transfers.
- Paid provider subscriptions.
- Legal policy/contract publication.
- International recruitment activation.
- Bulk email/WhatsApp messaging.
- Deletion of repositories, backups or business records.
- Disabling security, audit, backup or monitoring controls.

Never request passwords, OTPs, private keys, recovery codes or payment credentials in chat.

---

# 30. Module-Wise Documentation Map

Create separate Markdown specifications under `/docs` or another approved documentation directory. Suggested structure:

```text
YCS/
├── CLAUDE.md
├── YCS_MASTER_BLUEPRINT.md
├── README.md
├── docs/
│   ├── 01-project-overview-and-business-requirements.md
│   ├── 02-brand-design-system-and-ux.md
│   ├── 03-public-website-sitemap-and-homepage.md
│   ├── 04-cms-blog-seo-and-content.md
│   ├── 05-authentication-registration-and-verification.md
│   ├── 06-roles-permissions-and-account-management.md
│   ├── 07-candidate-portal-and-profile.md
│   ├── 08-jobs-applications-and-recruitment.md
│   ├── 09-employer-and-corporate-portals.md
│   ├── 10-interview-and-candidate-matching.md
│   ├── 11-staffing-and-workforce-management.md
│   ├── 12-hr-attendance-and-payroll.md
│   ├── 13-training-management.md
│   ├── 14-partner-and-referral-management.md
│   ├── 15-support-crm-and-lead-management.md
│   ├── 16-payments-billing-and-accounting.md
│   ├── 17-legal-documents-and-compliance.md
│   ├── 18-notifications-and-external-integrations.md
│   ├── 19-admin-super-admin-and-governance.md
│   ├── 20-database-schema-and-erd.md
│   ├── 21-api-contracts-and-openapi.md
│   ├── 22-security-privacy-and-trust.md
│   ├── 23-analytics-search-and-reporting.md
│   ├── 24-infrastructure-deployment-and-devops.md
│   ├── 25-testing-qa-and-acceptance.md
│   ├── 26-backup-monitoring-and-incident-response.md
│   ├── 27-mobile-pwa-and-future-expansion.md
│   ├── 28-claude-code-execution-prompts.md
│   └── 29-handover-maintenance-and-roadmap.md
└── ...
```

Each module document should include:
- Purpose and scope.
- MVP vs future features.
- User stories and roles.
- Pages and UI sections.
- Data model and relationships.
- API endpoints/contracts.
- Permission matrix.
- Business rules and workflows.
- Validation and error states.
- Notifications and audit requirements.
- Security/privacy requirements.
- Acceptance criteria and test cases.
- Dependencies and implementation sequence.

This map is a documentation plan; do not claim these separate files already exist until they are created.

---

# 31. Project Budget and Cost Strategy

The owner selected a **zero-cost-first** development approach, followed by basic budget planning and progressive cost management.

## Phase 1: Zero-cost-first development

- Prefer open-source tools and suitable free tiers.
- Use GitHub free capabilities where sufficient.
- Avoid unnecessary paid subscriptions.
- Use free development tooling where available.
- Use placeholder/local services during early development where practical.

## Phase 2: Basic budget planning

Create a basic cost register for:
- Domain.
- Hosting/infrastructure.
- Database/storage.
- Email and messaging.
- Payment provider fees.
- APIs and integrations.
- AI development tools.
- Monitoring/security tools.
- Maintenance.

## Phase 3: Progressive cost management

Add:
- Phase budgets.
- Expense records.
- Usage-based cost tracking.
- Alerts.
- Cost optimization.
- ROI analysis.
- Forecasting.

Any paid service requires owner approval after checking current pricing, limits and alternatives. Do not promise zero operating cost.

---

# 32. Domain, Email and Launch Communications

## 32.1 Domain

Initial:
- Free provider subdomain for development/testing.

Later:
- Custom domain.
- DNS.
- SSL.
- Professional email.
- Redirects.

Check domain availability, trademark conflicts and ownership details before purchase.

## 32.2 Business email

Official mailboxes may include:
- info@
- contact@
- jobs@
- support@

Transactional email events:
- Registration/verification.
- Password reset.
- Job application.
- Application status.
- Interview.
- Employer workflow.
- Invoice/payment.

Configure SPF, DKIM and DMARC for the custom domain.

---

# 33. Final Delivery and Handover

The final project handover must include:

1. Complete source code.
2. Private GitHub repository and version history.
3. Database schema and ER diagram.
4. SQL and migration files.
5. API/OpenAPI documentation.
6. Installation/deployment guide.
7. Environment configuration guide (without secrets).
8. Admin and user manuals.
9. Technical architecture documentation.
10. Security and backup documentation.
11. Testing and QA reports.
12. Third-party integration documentation.
13. Maintenance/troubleshooting guide.
14. Design system and UI component documentation.
15. Complete project handover and future roadmap.

YCS must control the domain, source repository, database, hosting and provider accounts. Transfer credentials using a secure password/secret-management process, not in source code or ordinary chat.

---

# 34. Master Acceptance Criteria

The project may be declared complete only when all applicable conditions are met:

- Approved MVP requirements implemented.
- Public pages and selected portal modules delivered.
- Role-based navigation and backend permissions verified.
- Core recruitment and staffing workflows tested.
- Candidate and employer data boundaries verified.
- Payment and invoice workflows tested in sandbox and approved for production.
- Legal documents and consent flows reviewed.
- Security/privacy checks passed.
- Responsive and accessibility checks completed.
- Database migrations and recovery plan verified.
- Monitoring and alerting configured.
- Staging UAT approved.
- Documentation and handover delivered.
- Final YCS Admin/owner approval recorded.

A successful demo is not equivalent to production readiness.

---

# 35. Immediate Next Steps

1. Create a private GitHub repository controlled by YCS.
2. Add `CLAUDE.md` to the repository root.
3. Add this file as `YCS_MASTER_BLUEPRINT.md`.
4. Create the `/docs` folder and module specification files.
5. Inspect the repository and establish development/staging/production configuration.
6. Finalize brand assets and design tokens.
7. Finalize role/permission matrix and initial database ERD.
8. Break MVP into small modules and milestones.
9. Implement one vertical slice at a time.
10. Run tests and obtain human approval at each release gate.

**Do not ask Claude Code to generate the entire platform in one prompt.** Use the Master Blueprint to plan the project, module specifications to implement it, and `CLAUDE.md` to govern how Claude works.

---

# 36. Important Assumptions and Decisions Requiring Final Review

Before production, explicitly confirm:
- Final legal business identity, registrations and applicable recruitment/staffing permissions.
- Final service contracts and responsibility allocation.
- Applicable Indian employment, wage, payroll, tax and privacy obligations.
- Exact domain and brand/logo assets.
- Final design tokens and approved typography.
- Provider plans, costs, quotas and data-processing terms.
- Data retention, deletion, RPO and RTO.
- Backup automation and restore test schedule.
- Final role/permission matrix.
- Production hosting topology and database region.
- Payment provider production onboarding.
- WhatsApp/email consent and templates.
- International expansion legal readiness.

This blueprint consolidates the decisions captured during planning. Where a decision is not yet technically or legally finalized, it is marked for review rather than invented.

---

**YCS — Building Workforce, Shaping Tomorrow.**
