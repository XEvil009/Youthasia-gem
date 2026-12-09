# 03 — Public Website Sitemap and Homepage
## Youthasia Consultancy Services (YCS)

**Document ID:** YCS-DOC-03  
**Filename:** `03-public-website-sitemap-and-homepage.md`  
**Version:** 1.0  
**Status:** Public website structure and UX specification  
**Primary audience:** Candidates, employers, corporate clients, partners, training institutions

---

## 1. Purpose

This document specifies the public-facing YCS website: sitemap, navigation, homepage section order, page templates, responsive behavior, calls to action, content rules, and acceptance criteria.

The public website must function as both:
1. A premium corporate brand and service-information website.
2. A clear entry point into YCS candidate, employer, partner, and enquiry workflows.

It must not expose internal operational data or privileged portal functionality.

Related specifications:
- `01-project-overview-and-business-requirements.md`
- `02-brand-design-system-and-ux.md`
- `04-cms-blog-seo-and-content.md`
- `05-authentication-registration-and-verification.md`
- `07-candidate-portal-and-profile.md`
- `09-employer-and-corporate-portals.md`

## 2. Public Website Goals

- Explain who YCS is and what services it actually provides.
- Help candidates discover approved vacancies and register.
- Help employers understand services and submit hiring requirements.
- Present industries, recruitment process, training, and approved company information.
- Generate structured enquiries for YCS staff.
- Establish trust through accurate information, transparent processes, and privacy notices.
- Support English, Bengali, and Hindi.
- Provide a fast, accessible, mobile-first experience.

### 2.1 Primary conversion paths

**Candidate:** Homepage → Jobs → Job detail → Register/Login → Apply.

**Employer:** Homepage → For Employers / Services → Enquiry or registration → Verification and follow-up.

**Corporate client:** Homepage → Corporate Solutions → Contact / Request a Consultation.

**Partner:** Homepage → Partners → Partner enquiry / registration.

**Training learner:** Homepage → Training → Programme detail → Registration/enquiry.

Do not force every visitor through account creation just to read public service information or contact YCS.

## 3. Sitemap

### 3.1 Main public routes

| Route | Page | Purpose |
|---|---|---|
| `/` | Home | Main brand and conversion landing page |
| `/about` | About YCS | Approved company profile, mission, approach |
| `/services` | Services | Service catalogue |
| `/services/[slug]` | Service Detail | Individual service information |
| `/industries` | Industries | Supported industry categories |
| `/industries/[slug]` | Industry Detail | Industry-specific workforce and recruitment information |
| `/jobs` | Jobs | Published job search and filters |
| `/jobs/[slug]` | Job Detail | Approved vacancy information and application CTA |
| `/for-job-seekers` | For Job Seekers | Candidate journey, benefits, guidance |
| `/for-employers` | For Employers | Employer journey, services, hiring enquiry |
| `/corporate-solutions` | Corporate Solutions | Corporate and workforce service overview |
| `/recruitment-process` | Recruitment Process | Candidate and employer process explanation |
| `/training` | Training | Available training programmes |
| `/training/[slug]` | Training Detail | Programme details and enquiry/registration |
| `/partners` | Partners | Partner programme overview |
| `/blog` | Blog | Published articles |
| `/blog/[slug]` | Blog Article | Article detail |
| `/faq` | FAQ | Frequently asked questions |
| `/contact` | Contact | Contact details and enquiry form |
| `/login` | Login | Account sign-in |
| `/register` | Register | External account registration entry |
| `/privacy-policy` | Privacy Policy | Approved privacy notice |
| `/terms` | Terms | Approved terms of use |
| `/cookie-policy` | Cookie Policy | Cookie and tracking information |
| `/accessibility` | Accessibility | Accessibility statement/contact |
| `/404` | Not Found | Helpful not-found experience |

Routes may be adjusted to match the existing application architecture, but route naming must remain consistent and SEO-friendly.

### 3.2 Portal routes are separate

Portal pages are not part of the public marketing sitemap. Examples:
- `/candidate/...`
- `/employer/...`
- `/partner/...`
- `/staff/...`
- `/admin/...`

Protect these routes with server-side authentication and authorization. A visitor must not gain access by manually entering a URL.

### 3.3 Navigation hierarchy

**Primary navigation:**
- Home
- About
- Services
- Industries
- Jobs
- Training
- Blog
- Contact

**Audience shortcuts / CTA area:**
- For Employers
- For Job Seekers
- Login
- Register

On smaller screens, use an accessible mobile menu. Do not overcrowd the primary navigation with every audience-specific link.

## 4. Global Website Shell

### 4.1 Header

The header should contain:
- Approved YCS logo or clearly labelled development placeholder.
- Primary navigation.
- Language selector (English, বাংলা, हिन्दी).
- Login link.
- Register CTA.
- Optional “For Employers” CTA where space allows.
- Mobile menu control.

Behavior:
- Sticky header may be used after evaluating mobile viewport space.
- Active route must be visually indicated.
- Header must remain keyboard accessible.
- Dropdowns must work by keyboard and touch.
- Avoid layout shift when the header changes state.
- Do not make login/register controls inaccessible behind hover-only behavior.

### 4.2 Footer

Recommended footer groups:

**Brand**
- Approved logo.
- Tagline.
- Short approved company description.

**Explore**
- About.
- Services.
- Industries.
- Jobs.
- Training.
- Blog.

**For Users**
- For Job Seekers.
- For Employers.
- Partners.
- Contact.

**Policies**
- Privacy Policy.
- Terms.
- Cookie Policy.
- Accessibility.

**Contact**
- Only approved business email, phone, address, and social links.

Footer requirements:
- Dynamic current year.
- Copyright statement approved by YCS.
- Back-to-top control.
- Social icons only for verified official profiles.
- No invented contact details or social accounts.

### 4.3 Global floating actions

Potential actions:
- WhatsApp contact, only after official number and account are configured.
- Back to top.
- Quick contact.
- Live chat, only when a real supported service is configured.

Rules:
- Avoid covering form controls or mobile navigation.
- Provide accessible labels.
- Respect consent and channel policies.
- Do not display a fake live-chat availability indicator.

## 5. Homepage — Required Section Order

The homepage uses a hybrid custom layout combining corporate structure, luxury editorial styling, modern digital components, and restrained interactive details.

Required section order:

1. Header & Navigation
2. Hero
3. About YCS
4. Services
5. Industries
6. Featured Jobs
7. For Employers
8. For Job Seekers
9. Recruitment Process
10. Why Choose YCS
11. Training
12. International Recruitment — future/inactive
13. Statistics & Achievements
14. Client & Partner Showcase
15. Testimonials & Success Stories
16. Related Blog Articles
17. Contact & Enquiry
18. FAQ
19. Footer

The CMS may allow authorized content managers to hide or reorder selected sections, but core navigation, legal links, and critical disclosures must not be removed by an ordinary content editor.

## 6. Homepage Section Specifications

### 6.1 Header & Navigation

**Purpose:** Provide brand recognition and direct access to key journeys.

**Content:**
- Logo.
- Main navigation.
- Language selector.
- Login and registration.
- Employer CTA.

**Interactions:**
- Desktop dropdowns where needed.
- Mobile drawer/menu.
- Active route state.
- Keyboard and touch support.

**Acceptance:** Header works at all breakpoints, has no overlapping content, and exposes the correct navigation links.

### 6.2 Hero

**Purpose:** Explain YCS's workforce and recruitment value proposition immediately.

**Content structure:**
- Short eyebrow label (optional).
- Main headline.
- Supporting description.
- Primary CTA: “Explore Jobs” or equivalent approved action.
- Secondary CTA: “Hire Talent” or “Contact YCS”.
- Approved hero image/video/illustration.
- Optional short trust statement only if verified.

**Visual treatment:**
- Royal Blue foundation.
- Restrained Royal Gold accent.
- Premium typography.
- Strong text contrast.
- Responsive media crop.

**Behavior:**
- Static hero is the default.
- A small slider may be used only if multiple genuinely distinct messages are approved.
- Video may be used selectively on a specific page; do not autoplay sound.
- Avoid heavy animation and excessive carousel movement.

**Acceptance:** The headline and primary CTA are visible without requiring excessive scrolling on common devices. Hero media must not block page rendering.

### 6.3 About YCS

**Purpose:** Introduce the organization and its operating philosophy.

**Content:**
- Short company introduction.
- Mission and vision, once approved.
- Approach to candidates and employers.
- CTA to About page.

**Rules:** Do not invent founding date, history, registration, scale, or achievements.

### 6.4 Services

**Purpose:** Help visitors identify the service relevant to their need.

**Presentation:**
- Premium service cards.
- Short description.
- Relevant icon/image.
- “Learn more” link.
- Optional featured service treatment.

**Initial categories:** Staffing Solutions, Executive Search, IT & Technical Recruitment, General Workforce Solutions, HR Outsourcing & Consulting, Payroll & Workforce Management, Training & Skill Development, Custom Services.

**Rules:** Only show services approved as available. International recruitment must remain inactive or clearly marked as future-only until formally approved.

### 6.5 Industries

**Purpose:** Show the industries YCS is prepared to serve.

**Presentation:**
- Image or icon cards.
- Industry name and concise description.
- Featured industry highlights.
- Search/filter only if the catalogue becomes large.
- Industry detail pages.

**Rules:** Industry list is CMS/database-driven and admin-manageable. Do not imply experience or client coverage without evidence.

### 6.6 Featured Jobs

**Purpose:** Connect candidates with current approved opportunities.

**Job card fields:**
- Job title.
- Employer/company display name, subject to publication permission.
- Location.
- Employment type.
- Work mode.
- Salary range and period, only if approved for publication.
- Posted date or closing date where appropriate.
- “View Job” CTA.

**Data rules:**
- Fetch only Published, approved, non-expired jobs.
- Respect job visibility and employer disclosure settings.
- Never render test jobs in production.
- Do not fabricate vacancy counts or salary information.
- If no jobs are available, show a useful empty state and a safe registration/notification CTA.

**Acceptance:** Each card links to the correct job detail route and the server rechecks publication status.

### 6.7 For Employers

**Purpose:** Convert employer visitors into qualified hiring enquiries.

**Content:**
- Employer-focused headline.
- Concise service explanation.
- Benefits supported by actual service capability.
- “Submit Hiring Requirement” CTA.
- “Explore Employer Services” link.
- Optional approved visual.

**CTA behavior:** Route to employer enquiry or employer registration. Do not imply an employer account is verified immediately after sign-up.

### 6.8 For Job Seekers

**Purpose:** Explain how candidates can use YCS services and apply to vacancies.

**Content:**
- Career/opportunity headline.
- Candidate process summary.
- Profile and CV guidance.
- “Browse Jobs” CTA.
- “Create Candidate Profile” CTA.
- Genuine success stories only where approved.

**Rules:** Do not promise employment or guaranteed placement.

### 6.9 Recruitment Process

Provide separate process summaries:

**Candidate journey:** Register → Complete Profile → Find Jobs → Apply → Interview → Receive Updates.

**Employer journey:** Submit Requirement → Verification/Review → Vacancy Approval → Candidate Shortlist → Interview → Selection.

Link to a detailed Recruitment Process page. Make it clear that exact steps may vary by role and client agreement.

### 6.10 Why Choose YCS

**Purpose:** Explain service principles and differentiators.

Possible themes:
- Structured recruitment workflow.
- Clear communication.
- Role-specific sourcing.
- Workforce coordination.
- Privacy-conscious handling.
- Accountable service processes.

Each claim must reflect actual operational capability. Avoid unsupported superlatives such as “No. 1”, “best in India”, or guaranteed success rates.

### 6.11 Training

Show currently approved training programmes:
- Programme title.
- Brief description.
- Delivery mode/location where confirmed.
- Eligibility or prerequisites where approved.
- Registration/enquiry CTA.

If no programme is currently open, show an informative “No active programmes” state rather than fabricated courses.

### 6.12 International Recruitment — Future Section

This section must be hidden by default or clearly labelled “Future capability — not currently available”.

Do not:
- Accept operational recruitment applications for foreign placements.
- Publish destination-country job offers without authorization.
- Claim visa, immigration, or overseas placement guarantees.
- Activate country-specific workflows before legal and management approval.

The CMS should include an explicit feature flag and publication approval requirement.

### 6.13 Statistics & Achievements

Display only verified, approved metrics. Examples of possible future metrics:
- Completed placements.
- Active employer clients.
- Current job opportunities.
- Training participants.

If verified data is unavailable, hide the section or replace it with non-numeric service principles. Never use fabricated counters or animated placeholder statistics on production pages.

### 6.14 Client & Partner Showcase

- Display only approved client/partner names and logos.
- Obtain documented permission where required.
- Do not imply endorsement beyond the actual relationship.
- If no approved logos exist, use a neutral explanatory section instead.

### 6.15 Testimonials & Success Stories

- Use genuine feedback.
- Obtain permission for public display.
- Apply moderation and privacy checks.
- Do not expose personal contact details or sensitive employment information.
- Allow removal or correction requests according to policy.
- Do not create AI-generated testimonials presented as real people.

### 6.16 Related Blog Articles

Show a small number of recently published, approved articles:
- Cover image.
- Category.
- Title.
- Short excerpt.
- Published date.
- Read article link.

Only published content should be indexed and displayed.

### 6.17 Contact & Enquiry

Provide clear enquiry paths:
- General enquiry.
- Job seeker enquiry.
- Employer/hiring requirement.
- Corporate service enquiry.
- Partner enquiry.
- Training enquiry.

Form fields should be purpose-specific and minimal. Suggested common fields:
- Name.
- Email or phone.
- Enquiry category.
- Message.
- Consent acknowledgement where required.

Do not request identity documents, passwords, OTPs, bank details, or unnecessary sensitive information through the public contact form.

**Submission behavior:**
- Validate client-side and server-side.
- Apply bot protection and rate limiting.
- Store the enquiry securely.
- Show a reference number if the backend supports it.
- Notify the authorized YCS team.
- Send acknowledgement only when configured.
- Never expose internal routing or staff notes to the visitor.

### 6.18 FAQ

- Use accessible accordion components.
- Group questions by Candidates, Employers, Services, Jobs, Training, and General.
- Keep answers approved and current.
- Avoid legal or payroll guarantees.
- Link to relevant detail pages.

### 6.19 Footer

Use the global footer structure in Section 4.2. Ensure policy links and contact information are accurate and visible.

---

## 7. Required Detail Page Templates

### 7.1 About page

Recommended sections:
1. Page hero.
2. Company overview.
3. Mission and vision (approved).
4. Values and service principles.
5. How YCS works.
6. Approved leadership/team information, if available.
7. CTA for candidates and employers.
8. Contact section.

### 7.2 Services listing page

Sections:
1. Page hero and introduction.
2. Service category grid.
3. Service selection guidance.
4. How engagement begins.
5. FAQ.
6. Enquiry CTA.

### 7.3 Service detail page

Sections:
1. Service title and summary.
2. Who the service is for.
3. Scope and deliverables.
4. Process.
5. Required client information, if approved.
6. Related services.
7. FAQ.
8. Enquiry CTA.

Do not publish a service detail page if the service is not approved for launch.

### 7.4 Industries listing/detail pages

Listing page:
- Intro.
- Dynamic industry cards.
- Search/filter if needed.
- Employer enquiry CTA.

Detail page:
- Industry overview.
- Relevant role categories.
- Recruitment/workforce support scope.
- Related published jobs, if any.
- Employer enquiry CTA.

Avoid claims of industry specialization without evidence.

### 7.5 Jobs listing page

Required controls:
- Keyword search.
- Location filter.
- Industry/category filter.
- Employment type.
- Work mode.
- Experience level.
- Salary filter only if data quality and publication policy support it.
- Sort by newest or relevant supported ordering.
- Pagination or accessible incremental loading.
- Clear filters action.

Job listing states:
- Loading.
- Results.
- No results.
- Error.
- Expired/closed job route.
- Sign-in required for application, if applicable.

Search must be server-backed and validate all query parameters.

### 7.6 Job detail page

Recommended content:
- Job title.
- Employer display name, if approved.
- Location and work mode.
- Employment type.
- Compensation and period, if disclosed.
- Posted and closing dates.
- Job summary.
- Responsibilities.
- Required skills and qualifications.
- Experience requirements.
- Benefits, only if confirmed.
- Required application documents.
- Application CTA.
- Related jobs.

The server must confirm the job remains published and available before allowing application. Closed or expired jobs must not accept new applications unless an authorized exception is implemented.

### 7.7 For Job Seekers page

Sections:
1. Candidate hero.
2. How to get started.
3. Profile and CV preparation guidance.
4. Job discovery and application process.
5. Interview preparation resources, if approved.
6. Candidate FAQ.
7. Browse jobs and register CTAs.

### 7.8 For Employers page

Sections:
1. Employer hero.
2. Hiring challenges and YCS service approach.
3. Available recruitment/staffing services.
4. Engagement workflow.
5. Employer onboarding and verification explanation.
6. Hiring requirement form.
7. Employer FAQ.
8. Consultation CTA.

### 7.9 Corporate Solutions page

Sections:
1. Corporate hero.
2. Service scope.
3. Workforce and HR support overview.
4. Engagement and contract review process.
5. Reporting and communication approach.
6. Corporate enquiry CTA.

Do not imply that every service is available in every location.

### 7.10 Recruitment Process page

Separate candidate and employer process timelines. Include expected actions and explain that timing varies by role, employer, and verification requirements. Do not promise fixed placement times.

### 7.11 Training listing/detail pages

Listing:
- Active approved programmes.
- Category and delivery mode filters where useful.
- Upcoming schedule only when confirmed.

Detail:
- Programme overview.
- Learning objectives.
- Trainer details, if approved.
- Duration and schedule, if confirmed.
- Eligibility and prerequisites.
- Fees and refund policy, only after approval.
- Registration/enquiry CTA.

### 7.12 Partner page

Sections:
- Partner programme overview.
- Eligible partner categories.
- Registration/review process.
- High-level referral process.
- Contact/registration CTA.

Do not publish commission rates or promise earnings without an approved agreement and policy.

### 7.13 Contact page

- Approved contact channels.
- Address and map only if verified and approved.
- Business hours only if confirmed.
- Enquiry form.
- Privacy notice link.
- Success/error states.

### 7.14 Legal pages

Privacy, Terms, Cookie Policy, and Accessibility pages must use approved, versioned content. Do not generate final legal text from assumptions. Use draft placeholders until qualified review and management approval.

---

## 8. Search, SEO, and Sharing

- Use readable, stable slugs.
- Give each public page a unique title and meta description.
- Use canonical URLs.
- Generate sitemap.xml and robots.txt appropriately.
- Add Open Graph/social metadata.
- Use structured data only when the page content qualifies.
- Use JobPosting structured data only for valid, published job pages and keep it synchronized with job status.
- Remove or update expired job pages according to the SEO policy.
- Prevent indexing of login, registration, candidate, employer, staff, and admin private routes.
- Do not expose private data in page metadata, URLs, structured data, or social previews.
- Provide localized metadata where translated pages are available.
- Ensure search engines see useful server-rendered public content.

SEO implementation details are specified further in Document 04.

---

## 9. Content Management Requirements

Public content should be manageable through an authorized CMS.

Content entities may include:
- Pages.
- Page sections.
- Navigation items.
- Services.
- Industries.
- Jobs (sourced from recruitment module; not independently duplicated).
- Training programmes.
- Blog articles.
- FAQs.
- Testimonials.
- Client/partner showcase entries.
- Banners and media.
- Legal/policy content.

CMS controls should include:
- Draft, review, approved, published, scheduled, archived.
- Role-based authoring and approval.
- Preview before publication.
- Version history and restore.
- SEO fields.
- Locale/translation status.
- Publication dates and author attribution.

Do not duplicate live operational job data into manually maintained static homepage text.

---

## 10. Analytics and Consent

Track only approved, necessary events. Potential events:
- Public page views.
- Job search and filter use.
- Job detail views.
- Registration CTA clicks.
- Enquiry form starts/submissions.
- Employer CTA clicks.
- Training enquiry submissions.

Rules:
- Do not send candidate CV content, private profile data, contact details, or sensitive form values to analytics.
- Non-essential tracking must wait for valid consent where required.
- Provide a way to change or withdraw cookie preferences.
- Avoid dark patterns in consent dialogs.
- Use aggregate reporting where possible.

---

## 11. Security and Privacy Boundaries

- Public APIs must validate input, rate-limit, and apply bot protection where appropriate.
- Public pages may display only explicitly publishable fields.
- Private portal records must never be embedded in public page payloads.
- Server-side authorization is mandatory for all portal and admin routes.
- Contact and registration forms must not reveal whether a private account exists.
- File uploads from public forms should be disabled unless a specific approved workflow requires them.
- Protect against spam, scraping, and enumeration without blocking legitimate access.
- Keep secrets and internal configuration out of client bundles.

---

## 12. Responsive and Accessibility Requirements

- Mobile-first layouts with no unintended horizontal overflow.
- Accessible mobile navigation and dropdowns.
- Semantic heading structure.
- Keyboard-operable controls and visible focus.
- Correct labels and error messages.
- Meaningful alternative text for informative images.
- Reduced-motion support.
- Adequate contrast.
- Screen-reader-friendly accordions, dialogs, and forms.
- Test English, Bengali, and Hindi text at all target widths.
- Target WCAG 2.2 AA progressively.

---

## 13. Suggested Frontend Route Structure

Adapt this structure to the repository rather than blindly replacing an existing application:

```text
app/
  [locale]/
    page.tsx
    about/page.tsx
    services/page.tsx
    services/[slug]/page.tsx
    industries/page.tsx
    industries/[slug]/page.tsx
    jobs/page.tsx
    jobs/[slug]/page.tsx
    for-job-seekers/page.tsx
    for-employers/page.tsx
    corporate-solutions/page.tsx
    recruitment-process/page.tsx
    training/page.tsx
    training/[slug]/page.tsx
    partners/page.tsx
    blog/page.tsx
    blog/[slug]/page.tsx
    faq/page.tsx
    contact/page.tsx
    privacy-policy/page.tsx
    terms/page.tsx
    cookie-policy/page.tsx
    accessibility/page.tsx
components/
  public/
    site-header.tsx
    mobile-navigation.tsx
    site-footer.tsx
    hero-section.tsx
    service-card.tsx
    industry-card.tsx
    job-card.tsx
    faq-accordion.tsx
    enquiry-form.tsx
  shared/
    language-switcher.tsx
    breadcrumb.tsx
    section-heading.tsx
    empty-state.tsx
    loading-state.tsx
```

The route structure is illustrative. Confirm the selected internationalization strategy and current Next.js version before implementation.

---

## 14. Public Website Acceptance Criteria

- Every route in the approved sitemap resolves correctly.
- Header, navigation, language selector, and footer work across supported breakpoints.
- Homepage sections appear in the specified order unless an authorized CMS configuration changes the order.
- All CTA links lead to the correct public or account workflow.
- Featured jobs come only from approved published job records.
- International recruitment is hidden or marked future-only and cannot accept operational applications.
- Statistics, testimonials, logos, contact details, and business claims are verified and approved.
- Contact forms validate, rate-limit, protect against bots, store submissions securely, and show clear feedback.
- Private portal content is not exposed in public pages or metadata.
- Public pages have unique SEO metadata and appropriate indexability.
- Expired jobs are not shown as active and cannot accept applications.
- English, Bengali, and Hindi layouts are checked.
- Keyboard navigation, focus, contrast, reduced motion, and screen-reader semantics are tested.
- Loading, empty, error, not-found, and permission states are implemented.
- No critical performance or security issue remains before production launch.

---

## 15. Claude Code Implementation Prompt

> Read `03-public-website-sitemap-and-homepage.md`, `01-project-overview-and-business-requirements.md`, and `02-brand-design-system-and-ux.md` before implementation.
>
> Inspect the current repository, routes, layout components, internationalization setup, CMS/data layer, and existing design system. Preserve working code and propose a migration plan before significant restructuring.
>
> Implement the public website using the approved YCS design tokens and reusable components. Build the global header, responsive navigation, language selector, footer, homepage sections in the specified order, and the required public page templates. Use server-rendered public content where appropriate.
>
> Connect jobs, services, industries, training programmes, FAQs, testimonials, and other dynamic content to their authorized data sources. Do not hard-code live operational data or invent content. Only display approved, published records. Never show private candidate/employer data on public pages.
>
> Keep international recruitment inactive by default. Do not fabricate statistics, clients, logos, testimonials, contact information, legal wording, or business credentials. Use clearly labelled placeholders where content is not yet approved.
>
> Implement secure enquiry forms with server-side validation, rate limiting, bot protection, consent handling where required, and clear success/error states. Do not collect unnecessary sensitive data.
>
> Implement SEO metadata, canonical URLs, sitemap/robots behavior, and valid JobPosting structured data only for eligible published vacancies. Prevent indexing of private portal routes.
>
> Test responsive layouts, English/Bengali/Hindi text, keyboard navigation, accessibility, empty/error states, and core CTA journeys. Report changed files, routes completed, data dependencies, tests, unresolved content decisions, and production blockers.

---

## 16. Open Decisions

Confirm before final production release:
- Approved logo and brand assets.
- Official contact information and social profiles.
- Final About YCS copy and approved mission/vision.
- Which services are available at launch.
- Approved industries and job categories.
- Homepage hero headline and media.
- Whether any real jobs are ready for publication.
- Whether verified statistics, client logos, or testimonials are available.
- Approved training programmes and schedules.
- Contact-form routing and response ownership.
- Legal page text and reviewer.
- Cookie/analytics provider and consent configuration.
- Public launch language and translation review.

**End of Document 03.**
