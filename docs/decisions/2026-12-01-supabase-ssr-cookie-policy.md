# ADR: Supabase SSR Session Cookie Policy

- **Date:** 2026-12-01
- **Status:** Accepted
- **Scope:** Authentication session architecture
- **Related YCS documents:** Document 05, Section 12; Document 22, Sections 4.4 and 7.3

## Context

YCS requires provider-managed sessions, secure cookies, HTTPS in production,
appropriate cookie attributes, session refresh and revocation, and CSRF
protection for cookie-authenticated mutations.

The standard Supabase `@supabase/ssr` architecture uses a browser client and
a server client sharing cookie-based session state. The browser client needs
browser access to session cookies to maintain and refresh the session.
Consequently, applying `HttpOnly` to those same cookies is incompatible with
this standard browser/server client arrangement.

## Decision

Retain the approved Supabase SSR architecture:

- Use `@supabase/ssr` browser and server clients.
- Keep session refresh in the Next.js Proxy.
- Verify claims server-side before trusting session identity.
- Do not manually force `HttpOnly` on cookies managed by the standard
  browser SSR client.
- Use HTTPS and `Secure` cookies in production.
- Use an appropriate `SameSite` policy.
- Apply CSRF protection appropriate to cookie-authenticated mutations.
- Apply server-side authorization and PostgreSQL RLS independently of
  authentication.
- Define session expiry, revocation, and privileged-session policies
  before production authentication launch.

## Security implications

Browser-accessible session cookies increase the impact of successful
same-origin script execution compared with HttpOnly cookies. This decision
does not claim that `Secure`, `SameSite`, CSRF controls, or RLS replace the
protection provided by `HttpOnly`.

The implementation must receive an XSS/security review, including suitable
Content Security Policy, output encoding, dependency hygiene, and avoidance
of unsafe script execution.

Production cookie attributes and cache behavior must be verified against
the deployed framework/provider integration. Do not assume development
defaults are production-safe.

## Consequences

- The current Supabase SSR implementation is retained.
- The YCS HttpOnly requirement is recorded as a provider-compatibility
  deviation for this integration.
- The deviation must remain visible in security reviews and launch checks.
- No database schema or migration is implied by this decision.

## Revisit conditions

Reconsider this decision if:

- Supabase provides a supported SSR pattern compatible with HttpOnly cookies;
- YCS adopts a server-managed authentication architecture;
- a security assessment determines browser-accessible session cookies are
  unacceptable for YCS's risk profile.

Any replacement architecture requires a separate design review and approval.

## References

- YCS Document 05, Section 12 — Session management
- YCS Document 22, Section 4.4 — Session security
- YCS Document 22, Section 7.3 — CSRF, CORS, and redirects
- Supabase SSR documentation:
  https://supabase.com/docs/guides/auth/server-side/creating-a-client
