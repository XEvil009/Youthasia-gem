# 02 — Brand Design System and UX
## Youthasia Consultancy Services (YCS)

**Document ID:** YCS-DOC-02  
**Filename:** `02-brand-design-system-and-ux.md`  
**Version:** 1.0  
**Status:** Design and user-experience baseline  
**Applies to:** Public website, candidate portal, employer portal, internal workspace, admin console

---

## 1. Purpose

This document defines the visual identity, design tokens, typography, layout system, component standards, interaction patterns, responsive behavior, accessibility requirements, motion principles, and UX rules for the YCS digital platform.

The objective is to create a consistent **premium corporate experience with royal-luxury character**, while keeping the product readable, accessible, fast, trustworthy, and practical for everyday business use.

The design must not sacrifice usability, accessibility, security, or performance for decorative effects.

## 2. Brand Direction

### 2.1 Brand attributes

The visual and interaction language should communicate:

- Professional and dependable.
- Premium and established.
- Modern and technology-enabled.
- Clear, calm, and confident.
- Human-centred and respectful.
- Secure and accountable.

### 2.2 Visual concept

Use a hybrid design direction combining:

1. **Corporate:** clear information hierarchy, structured layouts, reliable navigation.
2. **Luxury editorial:** generous spacing, restrained gold accents, elegant typography, refined imagery.
3. **Modern digital product:** clean cards, dashboards, responsive grids, clear data visualizations.
4. **Selective futuristic details:** subtle gradients, refined motion, tasteful glass effects only where they improve hierarchy.

Avoid visual clutter, excessive gold, heavy ornamental borders, constant animation, or an overly dark interface that reduces readability.

### 2.3 Brand tagline

“Building Workforce, Shaping Tomorrow.”

Use the tagline in approved brand contexts, such as the homepage hero, brand introduction, or footer. Do not repeat it in every section.

---

## 3. Core Colour System

The following values are the initial design baseline. Confirm the final brand palette with YCS management before public launch.

| Token | Hex | Intended use |
|---|---|---|
| Royal Blue | `#101D3A` | Primary brand surfaces, navigation, strong headings |
| Royal Gold | `#D4AF37` | Accent, selected highlights, premium details |
| Heritage Ivory | `#F5F0E6` | Warm background and editorial surfaces |
| White | `#FFFFFF` | Cards, forms, content surfaces |
| Ink | `#172033` | Primary body text on light surfaces |
| Muted Text | `#647084` | Secondary text and metadata |
| Border | `#E3E6EC` | Dividers, outlines, card borders |
| Soft Surface | `#F7F8FA` | Neutral page sections and input backgrounds |
| Success | `#18794E` | Positive status and confirmation |
| Warning | `#9A6700` | Pending or caution states |
| Danger | `#B42318` | Errors and destructive actions |
| Info | `#175CD3` | Informational messages |

### 3.1 Colour usage rules

- Royal Blue is the main brand anchor.
- Royal Gold is an accent, not a default text colour for long passages.
- Use dark text on light backgrounds for body copy.
- Check contrast for every text/background pairing.
- Do not use colour alone to communicate status; pair it with text and/or an icon.
- Success, warning, danger, and info colours are semantic system colours and should remain consistent.
- Avoid placing gold text on ivory or white when contrast is insufficient.
- Dark sections should use light text with clearly visible focus and hover states.

### 3.2 Theme support

Launch with a polished light theme as the default. A dark theme may be introduced progressively for dashboards and internal workspaces after contrast and component testing. Theme selection must not change the meaning of status colours.

---

## 4. Typography System

### 4.1 Font direction

Use an elegant, high-legibility serif for selected display headings and a clean sans-serif for body text, controls, tables, and dashboards.

Suggested font families, subject to licensing and availability:
- Display serif: `Cormorant Garamond` or a comparable licensed serif.
- Latin sans-serif: `Inter` or a comparable modern sans-serif.
- Bengali: `Noto Sans Bengali`.
- Hindi/Devanagari: `Noto Sans Devanagari`.

Use reliable system fallbacks. Self-host licensed font files where appropriate to improve performance and control. Do not assume a third-party font is licensed for commercial embedding without checking its licence.

### 4.2 Typography roles

| Role | Desktop guidance | Mobile guidance | Usage |
|---|---:|---:|---|
| Display | 52–64 px | 36–44 px | Homepage hero only |
| H1 | 40–48 px | 30–36 px | Page title |
| H2 | 30–36 px | 26–30 px | Major section |
| H3 | 22–26 px | 20–24 px | Subsection/card group |
| H4 | 18–20 px | 18–20 px | Card title |
| Body Large | 18 px | 17–18 px | Introductory copy |
| Body | 16 px | 16 px | Main content |
| Body Small | 14 px | 14 px | Supporting content |
| Caption | 12–13 px | 12–13 px | Metadata only |

These are starting values, not rigid requirements. Bengali and Hindi line-height and font metrics must be tested independently.

### 4.3 Typography rules

- Use a consistent type scale and line-height system.
- Keep body copy comfortable to read; do not use tiny text to fit layouts.
- Avoid long all-caps headings.
- Use sentence case for navigation, buttons, and labels.
- Use serif typography sparingly for brand expression; dashboards should prioritize clarity.
- Prevent language switching from causing overflow or clipped text.

---

## 5. Spacing, Sizing, and Layout Tokens

Use a consistent spacing scale based on 4 px.

| Token | Value |
|---|---:|
| `space-1` | 4 px |
| `space-2` | 8 px |
| `space-3` | 12 px |
| `space-4` | 16 px |
| `space-5` | 20 px |
| `space-6` | 24 px |
| `space-8` | 32 px |
| `space-10` | 40 px |
| `space-12` | 48 px |
| `space-16` | 64 px |
| `space-20` | 80 px |
| `space-24` | 96 px |

### 5.1 Container widths

- Reading content: approximately 680–760 px.
- Standard page content: approximately 1120–1200 px.
- Wide dashboard content: approximately 1280–1440 px.
- Full-bleed hero or media sections may extend to viewport width.

Use fluid width with consistent side gutters. Do not hard-code a single width that breaks smaller screens.

### 5.2 Grid system

- Desktop: 12-column grid where useful.
- Tablet: 8-column or simplified responsive grid.
- Mobile: 4-column conceptual grid or single-column stack.
- Use consistent gutters and alignment across sections.
- Cards should wrap naturally without awkward orphan widths.

### 5.3 Radius and elevation

Suggested radius tokens:
- Small controls: 6–8 px.
- Standard cards: 12–16 px.
- Large feature panels: 18–24 px.
- Pills: fully rounded only for compact tags or status chips.

Use subtle shadows sparingly. Prefer spacing, border, and surface contrast over heavy shadows. Avoid excessive neumorphism because it can reduce contrast and affordance clarity.

---

## 6. Logo and Brand Asset Rules

### 6.1 Logo usage

The official YCS logo must be supplied or approved by YCS. Until provided, use a clearly labelled temporary text-based brand mark in development.

Prepare approved variants where needed:
- Full logo for light backgrounds.
- Reversed logo for dark backgrounds.
- Compact mark for small spaces.
- Favicon/app icon.

### 6.2 Clear space and sizing

- Maintain sufficient clear space around the logo.
- Do not stretch, skew, rotate, recolour, or add unapproved effects.
- Keep aspect ratio intact.
- Do not place the logo over visually noisy imagery.
- Test legibility at navigation and mobile sizes.

### 6.3 Brand asset governance

Store approved assets in a central asset directory with descriptive filenames and usage notes. Do not use client logos, partner marks, certificates, or official emblems without documented permission.

---

## 7. Imagery and Illustration Direction

### 7.1 Photography

Use authentic, professional, contextually relevant images representing workplaces, teams, training, technology, and professional development.

Image principles:
- Prefer natural, credible workplace scenes.
- Represent a broad range of roles and industries respectfully.
- Avoid misleading images that imply an unverified office, client, employee, or partnership.
- Avoid stereotyped or exploitative representations.
- Ensure image rights and licences permit the intended commercial use.
- Optimize file sizes and use responsive image delivery.

### 7.2 Illustration and icons

- Use one coherent icon family throughout the product.
- Prefer simple outline icons with consistent stroke weight.
- Use icons with visible text labels when the meaning may be ambiguous.
- Do not use decorative icons as substitutes for accessible labels.
- Use illustrations only where they clarify a process or empty state.

### 7.3 Image treatment

Use restrained overlays, consistent aspect ratios, and appropriate focal positioning. Avoid excessive filters, artificial-looking stock imagery, or text over busy photographs without a readable contrast layer.

---

## 8. Design Tokens and Implementation Structure

Implement design tokens centrally rather than scattering arbitrary values across components.

Suggested token groups:
- `color.*`
- `font.family.*`
- `font.size.*`
- `font.weight.*`
- `lineHeight.*`
- `space.*`
- `radius.*`
- `shadow.*`
- `border.*`
- `container.*`
- `zIndex.*`
- `motion.duration.*`
- `motion.easing.*`

Use CSS custom properties or the project's Tailwind theme configuration as the source of truth. Components should consume tokens rather than duplicate raw values.

Example conceptual CSS:

```css
:root {
  --ycs-color-primary: #101D3A;
  --ycs-color-accent: #D4AF37;
  --ycs-color-ivory: #F5F0E6;
  --ycs-color-text: #172033;
  --ycs-color-muted: #647084;
  --ycs-color-border: #E3E6EC;

  --ycs-radius-control: 8px;
  --ycs-radius-card: 16px;
  --ycs-radius-panel: 24px;

  --ycs-space-1: 4px;
  --ycs-space-2: 8px;
  --ycs-space-3: 12px;
  --ycs-space-4: 16px;
  --ycs-space-6: 24px;
  --ycs-space-8: 32px;
  --ycs-space-12: 48px;
}
```

This snippet is illustrative. The implementation must keep the complete token set in one maintained location and validate contrast.

---

## 9. Component Design Standards

Build reusable, documented components. Do not create separate inconsistent versions of the same control for every page.

### 9.1 Buttons

Variants:
- Primary: royal blue background with high-contrast text.
- Secondary: outlined or neutral surface.
- Accent: gold surface only when contrast is sufficient.
- Text/Ghost: low-emphasis action.
- Danger: destructive action with explicit wording.

Sizes:
- Small for compact toolbars.
- Medium as the default.
- Large for prominent page calls-to-action.

Rules:
- Use action verbs.
- Include visible hover, focus, active, disabled, and loading states.
- Prevent duplicate submissions while a request is pending.
- Destructive actions require clear labels and confirmation where appropriate.
- Do not use a button for navigation when a semantic link is more appropriate.

### 9.2 Forms and inputs

Required patterns:
- Persistent visible labels.
- Helpful hint text when needed.
- Inline validation and clear error summaries.
- Required/optional indication.
- Correct input type and autocomplete attributes.
- Keyboard-accessible controls.
- Pending, success, and failure states.
- Server-side validation in addition to client-side validation.

Do not rely only on placeholder text as a field label. Preserve entered values after recoverable validation errors.

### 9.3 Cards

Use cards for related information such as services, jobs, training programmes, and dashboard summaries. Cards should have:
- Clear title and concise supporting text.
- Consistent internal spacing.
- Predictable action placement.
- A meaningful hover state only if interactive.
- No false clickable affordance on non-interactive cards.

### 9.4 Navigation

- Provide clear primary and secondary navigation.
- Indicate the current page or active section.
- Keep mobile navigation keyboard accessible.
- Use descriptive labels rather than icon-only navigation where possible.
- Ensure menus do not obscure essential content or trap keyboard focus incorrectly.

### 9.5 Tables and data lists

- Use clear column headings.
- Support responsive overflow or an accessible mobile alternative.
- Keep actions predictable and permission-aware.
- Provide loading, empty, error, and populated states.
- Use pagination or incremental loading for large datasets.
- Do not encode status using colour alone.

### 9.6 Dialogs, drawers, and popovers

- Use only when they improve task flow.
- Provide accessible names and descriptions.
- Manage keyboard focus correctly.
- Support Escape to close where appropriate.
- Prevent accidental loss of unsaved work.
- Avoid deeply nested modal flows.

### 9.7 Status badges

Use a consistent semantic mapping for Pending, Approved, Active, Rejected, Suspended, Expired, and other workflow states. Include readable status text. Colour must not be the only differentiator.

### 9.8 Notifications and feedback

Provide concise success, warning, and error messages. Explain what happened and, where useful, what the user can do next. Do not expose internal stack traces, database details, or sensitive information.

---

## 10. UX Standards by Product Area

### 10.1 Public website
- Strong brand header and clear navigation.
- Clear hero headline and primary CTA.
- Services and industries presented in scannable sections.
- Featured jobs only from approved, currently published records.
- Separate journeys for candidates and employers.
- Clear contact and enquiry paths.
- Trust claims backed by evidence.
- Footer with approved business and policy links.

### 10.2 Candidate portal
- Prioritize profile completion, job discovery, applications, and status tracking.
- Make document visibility and consent understandable.
- Clearly explain application status without exposing internal recruiter notes.
- Avoid unnecessary repeated data entry.
- Provide helpful empty states when no jobs or applications exist.

### 10.3 Employer portal
- Prioritize company verification, hiring requirements, vacancies, candidate workflow, and service communication.
- Show only candidates and documents the employer is authorized to access.
- Make job approval status and next required action clear.
- Separate draft requests from approved public vacancies.

### 10.4 Internal workspace
- Optimize for operational speed and accuracy.
- Use role-specific dashboards and task queues.
- Make record ownership, status, and next action visible.
- Provide filters, search, and saved views where justified.
- Avoid showing confidential data to staff without a business need.

### 10.5 Admin console
- Use clear separation between routine operations and privileged configuration.
- Highlight pending approvals and unresolved operational issues.
- Require confirmation for destructive or high-impact actions.
- Display audit context for sensitive changes.
- Do not make Super Admin controls visually or functionally accessible to ordinary staff.

---

## 11. Responsive Design

Design mobile-first and test at representative widths.

Suggested test widths:
- Small mobile: 320–360 px.
- Standard mobile: 375–430 px.
- Tablet: 768–1024 px.
- Laptop: 1280–1440 px.
- Large desktop: 1600 px and above.

Requirements:
- No unintended horizontal overflow.
- Navigation adapts to smaller screens.
- Forms remain usable with touch input.
- Tables have a mobile strategy.
- Buttons and interactive targets are comfortably tappable.
- Images crop intentionally and retain meaningful focal points.
- Dashboard layouts collapse into readable single-column or compact arrangements.
- Bengali and Hindi text must be tested for wrapping, line height, and control height.

Do not treat a desktop page scaled down as a complete mobile design.

---

## 12. Motion and Interaction

Motion should communicate state, hierarchy, and continuity—not merely decorate.

Acceptable examples:
- Short hover transitions.
- Subtle card elevation or border changes.
- Menu and accordion transitions.
- Small loading indicators.
- Carefully controlled hero entrance animation.
- Progress feedback for multi-step tasks.

Rules:
- Respect `prefers-reduced-motion`.
- Avoid parallax or scroll effects that interfere with reading.
- Avoid autoplay video with sound.
- Avoid long loading animations that block access.
- Keep transitions short and consistent.
- Do not animate large areas when a small state change is sufficient.
- Ensure motion does not cause layout shifts.

### 12.1 Custom cursor
A custom cursor is optional and desktop-only. It must never replace the system cursor, impair selection, reduce accessibility, or interfere with controls. Disable it on touch devices and when reduced motion is requested.

### 12.2 Loading screen
A branded loading treatment may be used for brief initialization where technically necessary. It must not hide content longer than needed, block navigation indefinitely, or mask slow API behavior. Provide meaningful skeleton/loading states at component level.

---

## 13. Accessibility Requirements

Target **WCAG 2.2 AA** as the progressive accessibility standard.

Minimum requirements:
- Semantic HTML and meaningful heading hierarchy.
- Keyboard access to all interactive functions.
- Visible focus indicator.
- Accessible names for controls.
- Form labels and actionable validation messages.
- Appropriate contrast for text, controls, and focus indicators.
- Screen-reader announcements for dynamic status changes where needed.
- Accessible dialogs, menus, accordions, and tables.
- Alternative text for informative images; empty alt for decorative images.
- Captions or transcripts for meaningful video/audio content.
- Reduced-motion support.
- No reliance on colour, position, or sound alone to convey meaning.

Accessibility must be tested with keyboard-only navigation and representative screen readers. Automated checks are useful but do not replace manual testing.

---

## 14. UX Writing and Content Style

Use language that is:
- Clear.
- Professional.
- Respectful.
- Direct.
- Consistent across English, Bengali, and Hindi.

Guidelines:
- Use action-oriented button labels: “Create profile”, “Submit enquiry”, “View application”.
- Explain unfamiliar terms.
- Avoid exaggerated marketing language.
- Avoid vague errors such as “Something went wrong” without a recovery path.
- Never blame the user for a validation problem.
- Explain why sensitive information is requested.
- Distinguish required from optional information.
- Ensure translated UI labels preserve meaning, not just literal word order.

---

## 15. Empty, Error, and Edge States

Every data-driven screen must define:

1. Initial loading state.
2. Empty state.
3. Success state.
4. Recoverable error state.
5. Permission-denied state.
6. Not-found state.
7. Offline or connection-lost state where relevant.
8. Expired-session state.
9. Validation failure state.

Examples:
- No applications yet: explain how to discover and apply for jobs.
- No vacancies: explain that no approved jobs are currently available and provide a safe way to check again.
- Access denied: state that the user does not have permission; do not reveal whether another user's record exists.
- Session expired: provide a secure sign-in path.
- Upload failed: explain allowed file formats/size only when those rules are configured.

Do not expose stack traces, SQL errors, internal IDs, secrets, or sensitive record details.

---

## 16. Performance and Frontend Quality

- Use optimized responsive images and modern formats where supported.
- Lazy-load below-the-fold media.
- Avoid loading large animation libraries on every route.
- Split code by route and feature.
- Minimize unnecessary client components.
- Avoid layout shifts; reserve media dimensions.
- Use caching deliberately and invalidate sensitive or frequently changing data correctly.
- Paginate large tables and search results.
- Measure Core Web Vitals on representative devices and networks.
- Ensure animation and decorative assets do not delay core content.

Do not add a visual effect or dependency without considering bundle size, accessibility, maintenance, and mobile performance.

---

## 17. Design QA Checklist

Before approving a page or component, verify:

- [ ] Uses approved brand assets and design tokens.
- [ ] Correct heading hierarchy and readable typography.
- [ ] Consistent spacing, alignment, and component behavior.
- [ ] Colour contrast is adequate.
- [ ] Keyboard navigation and focus states work.
- [ ] Labels and validation are accessible.
- [ ] Mobile, tablet, laptop, and desktop layouts are tested.
- [ ] English, Bengali, and Hindi layouts are checked.
- [ ] Loading, empty, error, and permission states exist.
- [ ] No unapproved claims, logos, imagery, or testimonials.
- [ ] Motion respects reduced-motion preferences.
- [ ] Images and scripts are optimized.
- [ ] No horizontal overflow or clipped content.
- [ ] Interactive controls perform the action their labels promise.

---

## 18. Claude Code Implementation Prompt

> Read `02-brand-design-system-and-ux.md` and `01-project-overview-and-business-requirements.md` before implementing the YCS design system.
>
> Inspect the existing repository and identify the current styling architecture, component library, fonts, assets, responsive breakpoints, and route structure. Do not replace working architecture without explaining the reason.
>
> Create a centralized YCS design-token system for colours, typography, spacing, radii, shadows, containers, z-index, and motion. Use the approved initial palette as configurable tokens, not scattered hard-coded values. Implement reusable components for buttons, inputs, forms, cards, navigation, tables, dialogs, status indicators, notifications, and page containers.
>
> The visual direction is premium corporate with restrained royal-luxury details. Prioritize readability, accessibility, responsive behavior, and performance. Use serif typography selectively for display headings and legible sans-serif fonts for body and dashboard content. Include Bengali and Hindi font support with suitable fallbacks.
>
> Do not invent or create an official logo, client logos, testimonials, certifications, company statistics, or business claims. Use clearly labelled placeholders until approved assets and content are supplied.
>
> Implement keyboard focus, accessible labels, validation states, reduced-motion support, semantic HTML, and responsive layouts. Test representative mobile, tablet, and desktop widths, including Bengali and Hindi text.
>
> After implementation, report changed files, design tokens created, components implemented, accessibility checks, responsive checks, tests run, known gaps, and any assets or management decisions still required.

---

## 19. Design Decisions Requiring Approval

Before final public release, confirm:
- Final logo and approved logo variants.
- Final colour palette and any brand-specific typography.
- Licensed font choices and hosting method.
- Approved photography and image licences.
- Final homepage art direction and hero media.
- Whether dark mode is included at launch or deferred.
- Whether custom cursor and advanced motion are retained.
- Approved icon family and illustration style.
- Final language copy and translation review process.

Use safe defaults and placeholders until decisions are approved.

## 20. Document Control

This document is the shared design baseline for YCS. All public pages, portals, dashboards, and admin screens should use the same design tokens and interaction principles. Feature-specific documents may define additional components, but must not introduce inconsistent visual rules without a documented reason.

**End of Document 02.**
