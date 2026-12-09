# Youthasia Consultancy Services (YCS) Platform

**Tagline:** Building Workforce, Shaping Tomorrow.

This repository contains the initial technical foundation for the YCS website and business operations platform.

## Important status

This is a development scaffold, not a deployed or production-ready business platform. Authentication, database integration, payments, email, recruitment workflows and admin functions are not implemented.

## Requirements baseline

The original 29 YCS specification documents and the master blueprint are preserved in `docs/reference/`. They remain the primary source of truth. Do not remove, rewrite or silently override approved requirements.

## Technology direction

- Next.js App Router
- React
- TypeScript
- Tailwind CSS
- Supabase PostgreSQL and Auth (integration not yet activated)
- Modular Monolith + API-First

## Getting started

See [`docs/operations/TERMUX-SETUP.md`](docs/operations/TERMUX-SETUP.md).

## Quality commands

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

## Repository structure

```text
src/app/             Next.js routes and layouts
src/components/      Shared presentation components
src/modules/         Business-domain modules (planned)
src/lib/             Shared technical utilities
src/config/          Application configuration
src/types/           Shared types
docs/reference/      Original requirements (preserved)
docs/architecture/   Architecture documentation
docs/decisions/      Architecture decision records
docs/implementation/ Delivery roadmap
docs/operations/     Setup and operational guidance
supabase/migrations/ Future versioned SQL migrations
tests/               Cross-module and E2E tests
```

## Governance

- Work incrementally, module by module.
- Prepare a plan and acceptance criteria before implementing each module.
- Validate sensitive operations on the server.
- Never commit credentials or personal data.
- Require owner approval for baseline changes and production release.
