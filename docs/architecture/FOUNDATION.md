# YCS Repository Foundation

## Status

Initial repository scaffold. This document describes the approved foundation scope, not a claim that integrations or business modules are operational.

## Product architecture

- Architecture style: Modular Monolith + API-First.
- Web framework: Next.js App Router.
- Language: TypeScript.
- UI: React and Tailwind CSS.
- Database/authentication direction: Supabase PostgreSQL and Supabase Auth.
- API direction: versioned REST endpoints under `/api/v1`.
- Business modules: isolated under `src/modules/` as they are implemented.
- External providers: introduced only after provider and operational decisions are approved.

## Architectural boundaries

1. Route handlers and server actions are transport adapters, not the home of complex business rules.
2. Domain rules belong to their owning module.
3. Authorization must be enforced on the server and at the database boundary where applicable.
4. Client components must never receive service-role credentials or provider secrets.
5. Migrations are reviewed, versioned and tested before application.
6. Cross-module interactions use explicit interfaces and validated inputs.
7. Do not create microservices without an approved architecture decision.

## Proposed source layout

- `src/app/`: route composition and transport entry points.
- `src/components/`: shared presentation components.
- `src/modules/`: business-domain modules.
- `src/lib/`: infrastructure utilities and shared technical concerns.
- `src/config/`: validated application configuration.
- `src/types/`: shared types only where domain ownership is not more appropriate.
- `supabase/migrations/`: versioned SQL migrations.
- `docs/reference/`: original project specifications preserved verbatim.
- `docs/decisions/`: architecture decision records.
- `tests/`: cross-module and end-to-end tests.

## Scope boundary for this scaffold

Included: repository configuration, minimal Next.js entry point, design-token starting point, lint/type/test tooling, environment template and documentation structure.

Excluded: database schema, migrations, live Supabase integration, authentication, authorization implementation, payment processing, email delivery, production deployment and business workflows.

## Compatibility note

The package manifest currently uses the `latest` distribution tag because dependency versions must be resolved and locked in the target Termux environment at install time. The first successful install must create and commit `pnpm-lock.yaml`. Before production, review the resolved Next.js, React, Tailwind and Node versions for compatibility and security.
