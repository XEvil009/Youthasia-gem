# 04 — CMS, Blog, SEO & Content Management
## Youthasia Consultancy Services (YCS)

**Document type:** Product and engineering specification  
**Filename:** `04-cms-blog-seo-and-content.md`  
**Status:** Implementation blueprint  
**Initial market:** West Bengal, India → major Indian cities → Pan-India  
**Initial languages:** English, Bengali, Hindi  
**Initial currency:** INR (not directly relevant to CMS, but retained as a platform baseline)

---

## 1. Purpose and scope

Build a secure, role-controlled content management system (CMS) for the YCS public website and approved portal content. Authorized staff must be able to manage public pages, homepage sections, navigation, service descriptions, industry pages, FAQs, blog articles, banners, media assets, SEO metadata, and selected announcements without editing application source code.

The CMS is part of the YCS internal business platform. It is not a public self-service website builder and must not expose arbitrary code execution, unrestricted HTML, or database access to content editors.

### 1.1 MVP outcomes

The MVP CMS must support:

- Dynamic public pages with reusable page sections and templates.
- Homepage section content and display ordering.
- Navigation menus and footer links.
- Services, industries, FAQs, announcements, and basic policy-page content.
- Blog categories, tags, authors, articles, featured images, and related articles.
- English, Bengali, and Hindi content records with explicit translation status.
- Draft, review, approval, publication, scheduling, and archive workflow.
- Version history, comparison where practical, and restore with audit logging.
- Media library with upload validation, metadata, alt text, and access controls.
- Per-page and per-article SEO metadata.
- XML sitemap, robots rules, canonical URLs, social preview metadata, and structured data.
- Role-based authoring and publishing permissions.
- Audit trail for content changes and publication events.

### 1.2 Out of scope for MVP

Do not build these unless separately approved:

- A drag-and-drop arbitrary website builder.
- User-authored JavaScript, CSS, iframe embeds, or unrestricted HTML.
- Public comments or an unmoderated discussion system.
- Automated AI publication without human approval.
- A translation engine that publishes machine translations without review.
- Complex digital asset management, video transcoding pipelines, or enterprise editorial workflow.
- Multi-tenant CMS for unrelated external businesses.

---

## 2. Content architecture

Use a structured, schema-driven CMS rather than storing entire pages as arbitrary HTML.

### 2.1 Content types

Create typed content models for:

1. **Page** — About, Contact, service landing pages, employer information, candidate information, FAQ landing page, policy pages, and other static or semi-static pages.
2. **Page Section** — reusable, typed sections such as hero, text-and-image, service cards, industry cards, statistics, CTA, FAQ preview, testimonial preview, and article preview.
3. **Navigation Menu** — header, footer, and optional utility navigation.
4. **Service** — service name, summary, description, eligibility or audience, CTA, icon/image, display order, and publication state.
5. **Industry** — industry name, summary, content, image, related services, and publication state. Admins may create custom industry records.
6. **FAQ** — question, answer, category, locale, display order, and publication state.
7. **Announcement/Banner** — message, destination, start/end dates, audience, and publication state.
8. **Blog Category** — name, slug, description, locale, and status.
9. **Blog Tag** — name, slug, locale, and status.
10. **Blog Article** — title, slug, excerpt, body blocks, author, category, tags, featured image, locale, publication metadata, related articles, and SEO fields.
11. **Author Profile** — approved public name, role/title, biography, and optional profile image. Do not expose staff personal contact details.
12. **Redirect** — source path, destination path, status code, reason, and activation state.
13. **Media Asset** — storage key, file metadata, alt text, caption, attribution, license/permission record, visibility, and uploader.
14. **Policy Content** — Terms, Privacy, Cookie, candidate consent and other policy pages, with mandatory legal review metadata.

Keep jobs, vacancies, candidate profiles, employer records, testimonials, and business statistics in their respective application modules. The CMS may display approved data through read-only components or server-side queries; editors must not create duplicate copies of dynamic operational data.

### 2.2 Page composition

Pages should reference approved section records or store validated typed section data. Each section must have:

- Stable ID and section type.
- Page association and display order.
- Locale.
- Structured content fields.
- Optional theme variant supported by the design system.
- Visibility and publication state.
- Optional start/end scheduling window.
- Created/updated metadata.

Support a controlled set of section types. Each section type must have a defined schema, frontend renderer, preview, and validation rules. Unknown section types must fail safely and must not break the entire page.

### 2.3 Templates

Provide reusable templates for:

- Standard content page.
- Service detail page.
- Industry detail page.
- Blog listing page.
- Blog article page.
- FAQ page.
- Contact/enquiry page.
- Legal/policy page.

Templates must follow the YCS Royal Luxury design system and responsive layout rules. Editors control content and approved layout variants, not arbitrary styling or code.

---

## 3. Editorial workflow and permissions

### 3.1 Content statuses

Use explicit statuses:

`draft → in_review → approved → scheduled → published → archived`

Also support `rejected` and `unpublished` where required.

Rules:

- A draft is visible only to authorized staff.
- Submission for review locks or snapshots the submitted revision.
- Reviewers can approve, reject with a reason, or request changes.
- Only a role with publish permission can publish or schedule content.
- Sensitive content must require a designated approver.
- Scheduled publication must be performed server-side and must re-check approval and status.
- Unpublishing must preserve history and create an audit event.
- Archiving must not silently delete content or break references.

### 3.2 Roles

Integrate with the platform RBAC system. Suggested permissions:

| Role | Create/edit drafts | Review | Approve | Publish | Manage SEO | Manage policies |
|---|---:|---:|---:|---:|---:|---:|
| Content Author | Yes | No | No | No | Basic fields | No |
| Content Editor | Yes | Yes | No, unless separately granted | No | Yes | No |
| Content Manager | Yes | Yes | Yes | Yes, if granted | Yes | Limited |
| SEO Manager | Limited | Review SEO | No | No | Yes | No |
| Legal Reviewer | Policy content | Yes | Policy approval | No by default | Limited | Yes |
| Admin | Yes | Yes | Yes | Yes | Yes | Yes |
| Super Admin | Yes | Yes | Yes | Yes | Yes | Yes |

Do not infer permissions from frontend visibility. Enforce every permission in server-side actions/API handlers and database policies. High-risk policy publication should require legal approval and an authorized publisher; a regular editor must never publish it alone.

### 3.3 Review controls

- Require review comments for rejection or requested changes.
- Show reviewer, decision, and timestamp.
- Prevent an author from approving their own high-risk policy content unless an explicitly approved governance rule permits it.
- Require a fresh approval if content changes after approval.
- Display clear warnings when an editor changes a published item; edits should create a new draft revision rather than silently altering the live version.
- Keep an immutable record of publication and approval events.

---

## 4. Versioning, history, and audit

Every meaningful content change must create a version record or revision snapshot.

Store:

- Content type and record ID.
- Version number.
- Structured content snapshot.
- Change summary/reason where provided.
- Author and timestamp.
- Review/approval references.
- Publication timestamp and publisher.
- Locale and associated translation revision.

Features:

- View version history.
- Compare selected versions where practical.
- Restore a previous version by creating a new revision based on that snapshot; do not erase intervening history.
- Audit create, edit, submit, approve, reject, schedule, publish, unpublish, archive, restore, and delete actions.
- Soft-delete content initially; permanent deletion should be restricted and governed by retention requirements.
- Log actor ID, action, entity, timestamp, and safe metadata. Never log passwords, OTPs, access tokens, private document contents, or unnecessary personal data.

---

## 5. Blog management

### 5.1 Blog listing

Provide a public blog index with:

- Featured article area (optional).
- Article cards with image, title, excerpt, category, author, and publication date.
- Pagination or cursor-based loading.
- Category and tag filters.
- Search by title and approved public content.
- Empty, loading, and error states.
- Responsive layout and accessible controls.

Do not show unpublished, scheduled, rejected, or archived articles to public visitors.

### 5.2 Article editor

Fields:

- Title.
- URL slug.
- Short excerpt.
- Body content using approved rich-text blocks.
- Primary category.
- Tags.
- Author profile.
- Featured image and alt text.
- Optional inline media.
- Locale and translation relationship.
- Related articles.
- Draft/review/publication status.
- Publication date and optional scheduled date.
- SEO title, meta description, canonical URL, and social image.
- Editorial notes (internal only).

Use a safe block editor or restricted rich-text editor. Allowed blocks may include headings, paragraphs, lists, quotes, links, tables, and approved images. Sanitize on the server and render safely. Disallow scripts, event-handler attributes, arbitrary iframes, and untrusted embeds.

### 5.3 Reading time

Calculate an approximate reading time from the plain-text article body using a documented words-per-minute assumption. Label it as an estimate. Do not let editors enter misleading values unless an authorized override is explicitly supported.

### 5.4 Comments and engagement

Public comments are not required for MVP. If introduced later, they must be disabled by default and include moderation, spam protection, abuse reporting, retention rules, and clear privacy disclosures. MVP may use controlled feedback or contact links instead.

### 5.5 Editorial standards

- Publish accurate, useful, original content.
- Identify authors accurately.
- Cite or link to reliable sources where factual claims need support.
- Do not publish fabricated employment statistics, placement numbers, client names, logos, testimonials, awards, certificates, or success stories.
- Obtain documented permission for client/partner logos, photographs, testimonials, and third-party assets.
- Avoid promises of guaranteed jobs, salaries, visas, or recruitment outcomes.
- Review employment, legal, financial, and regulatory claims before publication.

---

## 6. Multilingual content

### 6.1 Initial locales

Use locale codes consistently:

- English: `en`
- Bengali: `bn`
- Hindi: `hi`

Design the data model to add other Indian and international languages later.

### 6.2 Translation model

Each localized content item should have a stable translation group/key and its own locale-specific slug, title, body, metadata, and publication status.

Track translation state:

- Not started.
- In progress.
- Needs review.
- Approved.
- Published.
- Out of date.

When the source language changes, mark dependent translations as potentially out of date. Do not automatically overwrite a reviewed translation.

### 6.3 Language switching and SEO

- Show a language switcher only for locales with an available page translation.
- Preserve the equivalent page path when switching languages where a translation exists.
- Use `hreflang` alternate links for valid localized equivalents.
- Set the correct document language attribute.
- Use locale-aware date/number formatting.
- Use suitable Bengali and Devanagari fonts with appropriate fallback stacks.
- Human-review legal, consent, employment, and financial translations before publication.
- Do not publish machine-translated legal text as authoritative.

---

## 7. SEO requirements

SEO controls must be available to authorized editors, with sensible defaults generated by the system.

### 7.1 Per-page metadata

Support:

- SEO title.
- Meta description.
- Canonical URL.
- Index/noindex directive.
- Follow/nofollow directive where justified.
- Open Graph title, description, image, and type.
- X/Twitter card metadata.
- Locale and alternate locale links.
- Optional SEO preview.

Validate title and description lengths as guidance, not rigid guarantees. Show warnings for missing or duplicate metadata.

### 7.2 Technical SEO

Implement:

- Server-rendered or statically generated public content as appropriate.
- `sitemap.xml` containing only canonical, indexable, published public URLs.
- `robots.txt` with environment-aware rules.
- Canonical URLs for public pages.
- Open Graph and social preview tags.
- Breadcrumb navigation and matching structured data where applicable.
- 301 redirects for permanent URL changes; 302 only for temporary changes.
- 404 page for missing content.
- 410 or a suitable redirect for intentionally removed content when appropriate.
- Noindex for private dashboards, authentication pages, internal search results where appropriate, admin routes, preview routes, and other non-public pages.
- Correct metadata for paginated listings.
- No accidental staging-site indexing.

Never rely on `robots.txt` to protect private information. Private pages require authentication and authorization.

### 7.3 Structured data

Use valid JSON-LD generated from trusted application data:

- `Organization` for verified YCS organization details.
- `WebSite` for the public site.
- `BreadcrumbList` for navigational hierarchy.
- `Article` or `BlogPosting` for published articles.
- `JobPosting` only for genuine, currently open, publicly viewable vacancies that meet search-engine eligibility requirements.

Do not invent ratings, reviews, salary ranges, dates, employer details, or job attributes. Validate structured data and remove/update JobPosting markup when a vacancy expires, closes, or is unpublished. Structured data does not guarantee rich-result display.

### 7.4 Slugs and redirects

- Generate readable, unique slugs.
- Support Bengali and Hindi slugs if the routing strategy and URL handling are tested; otherwise use a consistent transliteration policy.
- Do not change a published slug without a redirect plan.
- Prevent redirect loops and unsafe external redirect targets.
- Keep a redirect audit trail.
- Return correct HTTP status codes.

### 7.5 SEO quality checks

Warn editors about:

- Missing title or description.
- Duplicate slug or canonical URL.
- Missing image alt text.
- Missing internal links where relevant.
- Very thin content.
- Broken links.
- Missing language alternates.
- Expired job structured data.
- Noindex/canonical conflicts.

These are editorial checks, not ranking guarantees.

---

## 8. Media library

### 8.1 MVP functions

- Upload, browse, search, preview, and select approved assets.
- Store original filename, generated storage key, MIME type, size, dimensions where applicable, uploader, upload date, alt text, caption, attribution, and license/permission notes.
- Support common safe formats: JPEG, PNG, WebP, and SVG only if SVG is securely sanitized or served as a non-executable download. Prefer raster formats for user-uploaded imagery.
- Use a configurable file-size limit.
- Generate optimized responsive variants where supported.
- Use Cloudflare CDN or approved storage delivery for public assets.
- Keep private documents in private storage and never expose them through public media URLs.

### 8.2 Upload security

- Validate file extension, MIME type, and actual file signature.
- Generate random storage keys; never trust user-provided paths.
- Enforce size limits and upload rate limits.
- Reject executable and unsupported file types.
- Scan uploads for malware where supported before making them available.
- Strip unsafe metadata when appropriate.
- Use signed URLs or authenticated delivery for private assets.
- Apply server-side authorization to upload, replace, delete, and access operations.
- Prevent path traversal and public bucket misconfiguration.

### 8.3 Rights and accessibility

- Require alt text for meaningful images; decorative images should use empty alt text at rendering time.
- Record source and license/permission information.
- Do not use copyrighted images, logos, or photographs without appropriate rights.
- Provide captions or attribution where required.
- Avoid using images as the only carrier of important text.

---

## 9. Homepage and navigation management

The homepage must follow the approved YCS section sequence and design system. CMS controls content, ordering, visibility, and approved variants while preserving the established layout.

Homepage sections:

1. Header and Navigation.
2. Hero.
3. About YCS.
4. Services.
5. Industries.
6. Featured Jobs.
7. For Employers.
8. For Job Seekers.
9. Recruitment Process.
10. Why Choose YCS.
11. Training.
12. International Recruitment (future/inactive until compliance readiness).
13. Statistics and Achievements.
14. Client and Partner Showcase.
15. Testimonials and Success Stories.
16. Related Blog Articles.
17. Contact and Enquiry.
18. FAQ.
19. Footer.

Rules:

- Featured jobs must come from the live approved jobs module, not duplicated CMS records.
- Statistics must be sourced from verified data and approved before public display.
- Client/partner logos and testimonials require permission and approval.
- International recruitment section must remain hidden or clearly marked inactive until YCS has completed relevant country-specific readiness and compliance review.
- CMS editors may reorder only sections that the page template permits.
- Do not allow an editor to remove essential navigation, legal links, contact routes, or security notices without elevated approval.
- Preview the page before publishing.
- Provide a safe rollback path if a published page becomes broken.

---

## 10. Admin CMS interface

Create a protected CMS area under the admin portal, subject to RBAC.

### 10.1 Navigation

Suggested sidebar:

- Overview
- Pages
- Homepage Sections
- Services
- Industries
- Blog
  - Articles
  - Categories
  - Tags
  - Authors
- FAQs
- Announcements and Banners
- Navigation Menus
- Media Library
- SEO and Redirects
- Translation Status
- Review Queue
- Version History
- Audit Log
- CMS Settings

Hide unauthorized menu items for usability, but enforce permissions on the server.

### 10.2 List views

Each list view should include:

- Search.
- Status filter.
- Locale filter.
- Author/owner filter where relevant.
- Updated date.
- Pagination.
- Bulk actions limited by permission.
- Clear empty/loading/error states.

Bulk publishing should be disabled by default. If later enabled, require a permission check and confirmation showing the exact affected items.

### 10.3 Editor experience

- Autosave drafts with visible save status.
- Explicit submit-for-review action.
- Preview using a secure, expiring preview mechanism.
- Validation summary before submission/publication.
- Unsaved-change warning.
- Accessible form labels and keyboard operation.
- Clear distinction between public content and internal editorial notes.
- Never render draft previews to anonymous visitors.

---

## 11. Security and privacy

- Protect CMS routes with authenticated sessions and server-side RBAC.
- Use database Row Level Security (RLS) as defense in depth; do not rely on RLS alone for complex workflow authorization.
- Validate all input on the server using shared schemas (for example, Zod).
- Sanitize rich text with a strict allowlist.
- Prevent stored/reflected XSS, CSRF, SQL injection, open redirects, and insecure direct object references.
- Use secure, HTTP-only, SameSite cookies as appropriate to the auth architecture.
- Rate-limit login, upload, preview-token, and content mutation endpoints.
- Use short-lived, scoped preview tokens.
- Keep secrets in environment variables/secret management, never in CMS fields or source control.
- Audit sensitive operations.
- Minimize personal data in author profiles and public content.
- Follow the platform retention/deletion policy and applicable Indian privacy requirements after qualified review.
- Provide a process to correct or remove content containing personal data when legally appropriate.

---

## 12. Performance, accessibility, and design

- Follow YCS Royal Blue `#101D3A`, Royal Gold `#D4AF37`, and Heritage Ivory `#F5F0E6` design direction.
- Use approved design-system components and typography.
- Use responsive image sizes and modern image formats.
- Lazy-load below-the-fold media.
- Avoid large blocking scripts and excessive animation.
- Cache public published content safely; invalidate cache on publish/unpublish.
- Keep admin editing interfaces functional on tablet and mobile.
- Provide keyboard access, visible focus, semantic headings, form labels, accessible error messages, and reduced-motion support.
- Target WCAG 2.2 AA progressively; fix critical accessibility defects before production.
- Ensure Bengali and Hindi text does not clip or overflow.

---

## 13. Suggested data model

Adapt naming to the final database conventions. Use UUID primary keys, timestamps, foreign keys, indexes, and explicit status enums/check constraints.

### Core tables

- `cms_pages`
- `cms_page_sections`
- `cms_navigation_menus`
- `cms_navigation_items`
- `cms_services`
- `cms_industries`
- `cms_faqs`
- `cms_announcements`
- `blog_categories`
- `blog_tags`
- `blog_articles`
- `blog_article_tags`
- `blog_related_articles`
- `cms_authors`
- `cms_media_assets`
- `cms_redirects`
- `cms_revisions`
- `cms_review_actions`
- `cms_publication_events`
- `cms_translation_links`
- `cms_audit_logs`

### Common fields

For publishable content, consider:

- `id`
- `locale`
- `translation_group_id`
- `slug`
- `status`
- `created_by`
- `updated_by`
- `created_at`
- `updated_at`
- `submitted_at`
- `approved_by`
- `approved_at`
- `published_by`
- `published_at`
- `scheduled_at`
- `archived_at`
- `deleted_at`

Use separate typed columns or validated JSONB for structured section data. If JSONB is used, validate it against the section type schema at the API boundary and before rendering.

### Important constraints and indexes

- Unique published slug per content type and locale.
- Index status, locale, publication date, and updated date.
- Foreign keys for author, category, media, and translation references.
- Prevent related-article self-reference and invalid duplicate relationships.
- Ensure redirect source paths are unique within the intended domain.
- Use transactions for approval/publication state transitions.
- Store revisions so historical snapshots remain available after edits.

---

## 14. API outline

Use versioned REST endpoints under `/api/v1`. Exact route design may be aligned with the existing API conventions.

### Public read endpoints

- `GET /api/v1/content/pages/:slug`
- `GET /api/v1/content/services`
- `GET /api/v1/content/services/:slug`
- `GET /api/v1/content/industries`
- `GET /api/v1/content/industries/:slug`
- `GET /api/v1/content/faqs`
- `GET /api/v1/blog/articles`
- `GET /api/v1/blog/articles/:slug`
- `GET /api/v1/blog/categories`
- `GET /api/v1/content/locales/:locale/availability`

Public endpoints must return published, public, locale-appropriate content only.

### Protected CMS endpoints

- `POST /api/v1/admin/cms/pages`
- `PATCH /api/v1/admin/cms/pages/:id`
- `POST /api/v1/admin/cms/pages/:id/submit`
- `POST /api/v1/admin/cms/pages/:id/approve`
- `POST /api/v1/admin/cms/pages/:id/reject`
- `POST /api/v1/admin/cms/pages/:id/publish`
- `POST /api/v1/admin/cms/pages/:id/schedule`
- `POST /api/v1/admin/cms/pages/:id/unpublish`
- `GET /api/v1/admin/cms/:type/:id/revisions`
- `POST /api/v1/admin/cms/:type/:id/restore`
- `POST /api/v1/admin/cms/media`
- `GET /api/v1/admin/cms/media`
- `POST /api/v1/admin/cms/redirects`
- `GET /api/v1/admin/cms/review-queue`

Every mutation must validate payload, authenticate the actor, authorize the exact action, record an audit event, and return a consistent error format. Use pagination and rate limits.

---

## 15. Frontend routes

Suggested Next.js App Router structure (adapt to the existing repository):

```text
app/
  (public)/
    [locale]/
      page.tsx
      about/page.tsx
      services/page.tsx
      services/[slug]/page.tsx
      industries/page.tsx
      industries/[slug]/page.tsx
      blog/page.tsx
      blog/[slug]/page.tsx
      faq/page.tsx
      contact/page.tsx
      legal/[slug]/page.tsx
  admin/
    cms/
      page.tsx
      pages/page.tsx
      pages/[id]/edit/page.tsx
      blog/page.tsx
      blog/[id]/edit/page.tsx
      media/page.tsx
      review-queue/page.tsx
      redirects/page.tsx
      translations/page.tsx
```

Use route groups and middleware/layouts carefully. Middleware is not a substitute for server-side authorization in data access and mutation handlers.

---

## 16. Testing and acceptance criteria

The CMS is accepted for MVP when all applicable criteria pass:

### Content workflow
- Authorized authors can create and save drafts.
- Authors can submit drafts for review.
- Reviewers can approve, reject, and request changes.
- Only authorized publishers can publish or schedule approved content.
- Editing approved content invalidates the prior approval for the changed revision.
- Scheduled publishing rechecks status and permission.
- Unpublish and archive actions preserve version history.

### Public rendering
- Only published content is publicly accessible.
- Correct locale is rendered.
- Missing translations do not produce broken links.
- Homepage sections render in configured order.
- Dynamic job cards are sourced from the jobs module.
- Invalid section data fails safely.

### Blog
- Listing, category/tag filters, article detail, pagination, and related articles work.
- Unpublished articles are not exposed through public APIs, metadata, sitemap, or structured data.
- Reading time is calculated consistently.
- Rich-text sanitization blocks scripts and unsafe markup.

### SEO
- Page title, description, canonical, Open Graph, and language alternates are correct.
- Sitemap includes only canonical published public URLs.
- Private/admin/preview routes are not indexable.
- Redirects work and cannot loop.
- Structured data is valid and based on verified records.
- Closed/expired jobs no longer emit active JobPosting markup.

### Media
- Unsupported, oversized, or invalid uploads are rejected.
- Private files cannot be accessed anonymously.
- Alt text and rights metadata are supported.
- Upload and deletion actions are authorized and audited.

### Security and governance
- Server-side RBAC blocks unauthorized API requests even if UI controls are bypassed.
- RLS policies are tested.
- Audit events are generated for sensitive workflow transitions.
- No secrets or sensitive personal data appear in logs.
- Policy pages cannot be published by a regular editor without required legal approval.

### Quality
- Responsive and keyboard-accessible admin/editor interfaces.
- Bengali, Hindi, and English content render correctly.
- No critical accessibility, security, or data-integrity defects remain at release.

---

## 17. Implementation sequence

1. Inspect the existing repository, framework, auth model, database, and design system. Do not overwrite working code blindly.
2. Confirm shared RBAC permissions and admin route protection.
3. Design migrations and typed content schemas.
4. Implement revision and audit foundations before publishing workflows.
5. Implement page/service/industry/FAQ content models and public renderers.
6. Implement blog categories, tags, author profiles, editor, listing, and detail pages.
7. Implement media library and secure upload handling.
8. Implement review, approval, publish, schedule, unpublish, and archive workflow.
9. Implement multilingual content and translation status.
10. Implement SEO metadata, sitemap, robots, redirects, and structured data.
11. Build CMS admin screens and preview flow.
12. Add tests, accessibility checks, security tests, and documentation.
13. Deploy to staging, seed sample content clearly marked as demo, and run UAT.
14. Obtain owner approval before production publication.

Do not create fake production content. Seed data must be labeled as sample/demo and excluded from public production.

---

## 18. Claude Code execution prompt

Use the following prompt with Claude Code after providing the master project blueprint and this document:

> You are implementing the CMS, Blog, SEO, and Content Management module for Youthasia Consultancy Services (YCS).
>
> First inspect the repository and report the current framework, folder structure, authentication, RBAC, database schema, storage setup, design system, and existing conventions. Do not replace or restructure working systems without explaining why and obtaining approval.
>
> Implement the requirements in `04-cms-blog-seo-and-content.md` and follow the master YCS blueprint. Use the existing approved stack: Next.js, React, TypeScript, Tailwind CSS, Supabase PostgreSQL/Auth/Storage, and the established API conventions.
>
> Build a structured schema-driven CMS, not an unrestricted HTML website builder. Implement public pages, reusable page sections, navigation, services, industries, FAQs, announcements, blog categories/tags/articles, author profiles, media library, multilingual content, SEO metadata, sitemap, robots rules, canonical URLs, redirects, structured data, revision history, review workflow, publication scheduling, and audit logging as specified.
>
> Integrate with existing authentication and server-side RBAC. Never trust client-side role checks. Enforce authorization in every server action/API route and use database RLS as defense in depth. Regular editors must not publish legal/policy content without required legal approval.
>
> Public APIs must expose published public content only. Draft and preview content must require authorized access and short-lived preview tokens. Sanitize rich text with a strict allowlist. Validate all inputs server-side. Secure media uploads and keep private documents in private storage.
>
> Support English (`en`), Bengali (`bn`), and Hindi (`hi`). Track translation status and do not auto-publish unreviewed translations. Generate `hreflang` only for real translated equivalents.
>
> SEO output must use verified application data. Do not fabricate YCS statistics, clients, logos, testimonials, awards, certificates, job details, salary ranges, or review ratings. Generate JobPosting structured data only for eligible, active, public vacancies and remove it when jobs close or expire.
>
> Preserve the YCS Royal Blue, Royal Gold, and Heritage Ivory design system. Ensure responsive behavior, keyboard accessibility, reduced-motion support, and correct Bengali/Devanagari rendering.
>
> Work in small, reviewable phases. Before each phase, list the files and migrations you intend to change. After implementation, run type checks, linting, unit/integration tests, and relevant security checks. Fix failures rather than hiding them. Add migrations, seed data clearly marked as demo, tests, and setup documentation.
>
> Do not deploy to production, change DNS, enable paid services, send real messages, or publish public content without explicit owner approval. Report completed work, remaining work, risks, environment variables needed (names only, never values), and exact verification commands.

---

## 19. Decisions requiring owner confirmation

Keep these configurable and record the final decision before production:

- Exact CMS editor library and license.
- Whether blog authors are internal staff only or include approved external contributors.
- Maximum image/file upload sizes and allowed formats.
- Whether Bengali or English is the canonical source language for each content type.
- Slug policy for Bengali and Hindi URLs.
- Whether article preview links may be shared externally and their expiry duration.
- Final legal approval roles and policy publication workflow.
- Content retention and deletion schedule.
- Whether public comments will remain permanently disabled.
- Analytics and cookie-consent configuration.

Do not block the initial CMS foundation on optional future features. Use safe defaults and document unresolved decisions.

---

## 20. Final implementation principles

1. Structured content over arbitrary HTML.
2. Server-side authorization over UI-only restrictions.
3. Approval and auditability before publication.
4. Public APIs expose published content only.
5. Translation quality and legal review over automatic publication.
6. Verified claims and permissioned assets only.
7. Dynamic operational data must come from its owning module.
8. SEO correctness without ranking guarantees.
9. Secure private media and validated uploads.
10. Small, tested, reversible implementation phases.

**End of Document 04.**
