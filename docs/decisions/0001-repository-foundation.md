# ADR-0001: Repository Foundation

- Status: Accepted for initial scaffold
- Scope: repository and development tooling only
- Context: YCS has no existing source repository. The owner authorized creation of the initial repository files and tooling.
- Decision: use a single Next.js App Router application with TypeScript and a modular-monolith directory structure.
- Consequences: the foundation can support incremental business modules without introducing microservices. Domain modules remain unimplemented until their individual plans are approved.
- Constraints: preserve the 29 specifications and master blueprint under `docs/reference/`; do not activate integrations or production services in this milestone.
- Approval: project owner authorization received in chat.
