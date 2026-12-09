# 24. Infrastructure, Deployment & DevOps
## Youthasia Consultancy Services (YCS)

**Document ID:** YCS-TECH-024  
**Status:** Implementation Blueprint  
**Primary market:** West Bengal, India → Pan-India  
**Initial architecture:** Modular Monolith + API-First  
**Initial hosting direction:** Cloudflare-compatible deployment with Supabase managed services; Docker/VPS/container fallback  
**Primary stack:** Next.js, React, TypeScript, Tailwind CSS, Supabase PostgreSQL/Auth/Storage, Resend, Razorpay, GitHub

---

## 1. Purpose

This document defines the infrastructure, environments, deployment process, CI/CD controls, configuration management, operational security, scaling approach and DevOps responsibilities for the YCS platform.

The goal is to deliver a reliable, secure and maintainable platform using a cost-conscious, progressive infrastructure strategy. The system must start with a manageable deployment footprint and retain a documented path to VPS/container hosting, automated scaling, multi-region services and more advanced cloud architecture.

This is an implementation blueprint, not a commitment to a specific provider feature or pricing tier. Before implementation, verify current provider capabilities, regional availability, quotas, pricing, service terms, data-processing terms and compatibility with the selected Next.js runtime.

## 2. Infrastructure principles

1. **Progressive infrastructure:** Start with the smallest reliable architecture that supports the approved MVP.
2. **Modular monolith first:** Do not introduce microservices, Kubernetes or complex service meshes without measured need.
3. **Infrastructure as code:** Record repeatable infrastructure configuration in version control wherever supported.
4. **Environment separation:** Development, staging and production must use separate credentials and data stores.
5. **Security by default:** Least privilege, private storage, secret management, encrypted transport and restricted administrative access.
6. **Recoverability:** Backups must be automated where possible and periodically restore-tested.
7. **Observable operations:** Monitor application health, database health, deployment status, errors and resource consumption.
8. **Cost visibility:** Track provider usage, quotas, paid add-ons and projected monthly cost.
9. **Portability:** Keep application logic and deployment configuration sufficiently portable for Docker/VPS migration.
10. **Controlled production changes:** Production deployments require successful checks, review and authorized approval.

## 3. Target architecture

### 3.1 Logical architecture

```text
Visitors / Candidates / Employers / YCS Staff
                    |
             DNS + Cloudflare
                    |
       CDN / WAF / TLS / Bot Protection
                    |
          Next.js Web Application
          (SSR / SSG / API routes)
                    |
        Server-side domain/service layer
          |          |          |
       Supabase    Resend     Razorpay
       Postgres    Email      Payments
       Auth
       Storage
          |
   Private object storage / R2 (as selected)
          |
   Logs / Metrics / Alerts / Backups
```

The diagram is logical. The final deployment topology must match the actual runtime constraints of the selected hosting provider.

### 3.2 Application components

- **Frontend:** Next.js App Router, React, TypeScript and Tailwind CSS.
- **Backend:** Next.js server-side route handlers and domain/service modules. Cloudflare Workers may be used for compatible workloads after runtime verification.
- **Database:** Supabase PostgreSQL as the initial operational source of truth.
- **Authentication:** Supabase Auth with server-side authorization checks.
- **File storage:** Supabase Storage and/or Cloudflare R2. Select one primary storage path for each file category and document the decision.
- **Email:** Resend for transactional messages.
- **Payments:** Razorpay integration with server-side verification.
- **Edge/network:** Cloudflare DNS, CDN, TLS, WAF and bot protection where available and correctly configured.
- **Source control:** Private GitHub repository.
- **Containers:** Docker configuration for local consistency and future VPS/container deployment.

### 3.3 Architecture boundaries

- Do not place privileged database keys or payment secrets in browser code.
- Do not rely on frontend route hiding as authorization.
- Do not expose private candidate, employee, payroll or contract files through public URLs.
- Do not use production data in development or staging unless a documented, approved, minimized and anonymized test dataset is created.
- Avoid provider-specific APIs in core business logic where a small adapter layer can preserve portability.

## 4. Hosting and provider selection

### 4.1 Initial deployment strategy

Use a managed deployment platform compatible with the chosen Next.js features and the required runtime. Cloudflare may be used for DNS, CDN, security and compatible application hosting. Supabase provides the initial managed database, authentication and storage services.

Before selecting the final application host, verify:

- Next.js App Router and server rendering compatibility.
- Node.js API/runtime compatibility or documented Workers compatibility.
- Image optimization behavior.
- Middleware and route-handler support.
- Scheduled jobs and background-task support.
- Maximum request duration, payload size and execution limits.
- Build and deployment limits.
- Regional availability and data location.
- Environment-variable and secret management.
- Logs, metrics, rollback and preview deployments.
- Custom domain and TLS support.
- Pricing, free-tier limits, overage behavior and suspension rules.

Do not assume all Next.js features work identically across Node.js and edge runtimes.

### 4.2 VPS/container fallback

Maintain a documented Docker-based deployment path for a VPS or container host if managed hosting becomes unsuitable.

The VPS path should include:

- Supported Linux distribution with security updates.
- Docker Engine and Docker Compose, or an equivalent supported runtime.
- Reverse proxy with TLS termination.
- Non-root application container.
- Firewall rules allowing only required ports.
- SSH key-based administration and restricted access.
- Automated OS and container image patching process.
- Persistent storage only where explicitly required.
- Centralized logs and health checks.
- Automated backups for any self-hosted stateful service.
- Documented restore and rollback procedures.

Do not self-host PostgreSQL, authentication or object storage merely to reduce apparent monthly cost unless the team can operate, patch, secure, monitor and recover those systems.

### 4.3 Provider decision record

Maintain `docs/architecture/hosting-decision-record.md` with:

- Provider and service selected.
- Required application features.
- Runtime and compatibility test results.
- Region and data-location considerations.
- Monthly cost estimate and usage assumptions.
- Quotas and known limitations.
- Security and privacy review.
- Migration/exit approach.
- Decision owner and review date.

## 5. Environments

Maintain at least three logically separated environments.

| Environment | Purpose | Data | Deployment access |
|---|---|---|---|
| Development | Local feature work | Synthetic/local data | Developers |
| Staging | Integration, QA, UAT | Synthetic or anonymized data | Approved team |
| Production | Live YCS operations | Real business data | Authorized operators only |

### 5.1 Development

- Use local `.env.local` ignored by Git.
- Provide `.env.example` with variable names and safe placeholders only.
- Use local or isolated Supabase project credentials.
- Seed repeatable synthetic test data.
- Enable useful development diagnostics without exposing secrets.
- Use mock payment/email integrations unless sandbox testing is needed.

### 5.2 Staging

- Separate Supabase project/database and storage buckets.
- Separate email and payment sandbox credentials.
- Use a staging domain and clearly identify staging in the UI.
- Require successful CI checks before deployment.
- Use staging for regression, integration, accessibility, performance smoke tests and UAT.
- Restrict access to authorized testers.
- Never send real candidate/employer communications from staging.

### 5.3 Production

- Separate production credentials and provider projects.
- Restrict deployment to approved maintainers.
- Require protected branch and review checks.
- Require manual production approval.
- Use production payment credentials only after explicit owner authorization.
- Use production email sending domains only after SPF, DKIM and DMARC validation.
- Keep a deployment record and rollback target.
- Verify backups and monitoring before public launch.

## 6. Domain, DNS and TLS

### 6.1 Domain strategy

- Use a free provider subdomain for development and initial testing if needed.
- Configure the official custom domain when approved and purchased.
- Keep domain ownership and registrar access under YCS-controlled accounts.
- Enable registrar account MFA and domain transfer protection where available.
- Maintain an inventory of domains, DNS records, renewal dates and owners.

### 6.2 DNS

Document all production DNS records, including:

- Apex/root domain routing.
- `www` canonical redirect or routing.
- Application subdomains if used, such as `app`, `admin` or `staging`.
- Email MX records.
- SPF, DKIM and DMARC records.
- Domain verification records for providers.
- Any required API or storage subdomains.

Use the minimum required DNS records. Avoid publishing internal service names or private infrastructure details.

### 6.3 TLS

- Enforce HTTPS.
- Redirect HTTP to HTTPS.
- Use valid certificates with automated renewal where supported.
- Configure secure cookie attributes.
- Enable HSTS only after confirming all relevant subdomains support HTTPS.
- Review TLS configuration periodically.
- Never disable certificate validation in production code.

## 7. Repository and source-control strategy

### 7.1 Repository

Use a private GitHub repository controlled by YCS.

Recommended top-level structure:

```text
ycs-platform/
├── app/
├── components/
├── features/
├── lib/
├── server/
├── supabase/
│   ├── migrations/
│   └── seed/
├── public/
├── tests/
├── scripts/
├── docs/
│   ├── architecture/
│   ├── operations/
│   ├── security/
│   └── runbooks/
├── .github/
│   └── workflows/
├── Dockerfile
├── docker-compose.yml
├── .env.example
├── package.json
└── README.md
```

Adapt the structure to the actual implementation. Do not create empty layers solely to match this example.

### 7.2 Branching

A practical initial strategy:

- `main`: production-ready code.
- `develop` (optional): integration branch if the team needs it.
- `feature/<short-name>`: feature work.
- `fix/<short-name>`: bug fixes.
- `hotfix/<short-name>`: urgent production fixes.

For a small team, short-lived feature branches with pull requests into `main` may be simpler than maintaining a permanent `develop` branch.

### 7.3 Pull-request requirements

- Build succeeds.
- Lint and type checks pass.
- Relevant unit/integration tests pass.
- Database migrations are reviewed.
- Authorization and RLS impact is reviewed.
- No secrets or private data are committed.
- UI changes are checked at mobile and desktop sizes.
- Risky changes include rollback or mitigation notes.
- At least one authorized reviewer approves production-bound changes.

### 7.4 Repository protection

- Protect production branch.
- Require pull requests.
- Require status checks.
- Restrict force pushes and branch deletion.
- Enable dependency/security alerts where available.
- Review GitHub organization/member access periodically.
- Remove access promptly when a contributor leaves.

## 8. Configuration and secrets management

### 8.1 Environment variables

Use explicit environment variables and validate them at startup.

Illustrative names:

```bash
NODE_ENV=
NEXT_PUBLIC_APP_URL=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
SUPABASE_DB_URL=
RESEND_API_KEY=
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=
TURNSTILE_SECRET_KEY=
NEXT_PUBLIC_TURNSTILE_SITE_KEY=
STORAGE_PROVIDER=
STORAGE_BUCKET_PRIVATE=
LOG_LEVEL=
```

The names are examples. Align them with the actual provider SDKs and application implementation.

### 8.2 Rules

- `NEXT_PUBLIC_` variables are browser-exposed. Only publish values explicitly designed to be public.
- Never expose Supabase service-role keys, payment secrets, webhook secrets or private storage credentials.
- Store production secrets in the hosting provider's secret manager.
- Do not commit `.env` files.
- Rotate credentials after suspected exposure, staff departure or provider security event.
- Use separate credentials per environment.
- Keep a secret inventory with owner, purpose, environment and rotation procedure. Do not store secret values in the inventory.
- Avoid printing environment variables in CI logs or diagnostic endpoints.
- Validate required variables and fail safely when a critical secret is absent.

## 9. CI/CD pipeline

### 9.1 Pull-request pipeline

Recommended checks:

1. Install dependencies using the lockfile.
2. Check formatting/lint.
3. Run TypeScript type checks.
4. Run unit tests.
5. Run relevant integration tests.
6. Validate database migration consistency.
7. Run production build.
8. Run dependency and secret scanning where available.
9. Publish preview deployment only when safe.
10. Report results to the pull request.

### 9.2 Staging deployment

- Trigger after merge to the designated integration branch or an approved release candidate.
- Apply migrations to staging in a controlled step.
- Deploy the application.
- Run health checks and smoke tests.
- Verify login, public pages, job search, application submission and admin access.
- Verify email/payment sandbox integrations.
- Record deployment commit and result.

### 9.3 Production deployment

- Trigger only from a protected, approved release.
- Require authorized manual approval.
- Confirm staging acceptance.
- Confirm migration and backup plan.
- Apply backward-compatible database migrations.
- Deploy application.
- Run production smoke tests.
- Monitor error rates, latency and key business workflows.
- Keep the previous known-good deployment available for rollback.

### 9.4 Deployment workflow example

```text
Pull Request
   |
   v
Lint + Typecheck + Tests + Build + Security Checks
   |
   v
Review and Merge
   |
   v
Staging Deploy
   |
   v
Smoke Tests + UAT + Release Approval
   |
   v
Production Approval
   |
   v
Backup / Migration Readiness
   |
   v
Production Deploy
   |
   v
Health Checks + Monitoring
   |
   +---- failure ----> Rollback / Incident Procedure
```

### 9.5 GitHub Actions example

Create workflows only after verifying current action versions and provider deployment instructions. Pin third-party actions to reviewed versions or immutable commit SHAs where practical.

Illustrative workflow:

```yaml
name: CI

on:
  pull_request:
  push:
    branches: [main]

jobs:
  validate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm run lint
      - run: npm run typecheck
      - run: npm test -- --run
      - run: npm run build
```

This is a starting example, not a complete production workflow. Confirm the supported Node.js version for the selected Next.js version and deployment runtime. Add secret scanning, migration validation, deployment and smoke-test jobs according to the actual project.

## 10. Database deployment and migrations

- Store Supabase/PostgreSQL migrations in version control.
- Use ordered, immutable migration files.
- Never make undocumented manual production schema changes.
- Review every migration for data loss, locking, runtime and rollback risks.
- Prefer additive, backward-compatible changes.
- Deploy application code that can tolerate the old and new schema during transition.
- Back up before high-risk migrations.
- Test migrations against a staging copy or representative synthetic dataset.
- Record migration status and deployment commit.
- Do not automatically run destructive migrations in a routine deploy.
- Use explicit approval for destructive or irreversible changes.

### 10.1 Expand-and-contract pattern

For risky schema changes:

1. Add the new nullable column/table/index.
2. Deploy code that can read old and new representations.
3. Backfill data in controlled batches.
4. Verify data consistency.
5. Switch reads/writes.
6. Remove old schema only in a later approved migration.

## 11. Docker and local reproducibility

Provide a Dockerfile and optional Docker Compose configuration for local development and future deployment.

Requirements:

- Multi-stage build where practical.
- Minimal supported base image.
- Non-root runtime user.
- Lockfile-based dependency installation.
- No secrets copied into the image.
- Health-check endpoint.
- Predictable port configuration.
- `.dockerignore` to exclude `.git`, local environment files, build artifacts and unnecessary files.
- Pin base image versions and update them through a reviewed process.

Do not run a production database inside the application container. Persistent services require independent storage, backup and recovery design.

## 12. Background jobs and scheduled tasks

Use a supported managed scheduler or a controlled worker process for tasks such as:

- Expiring old job postings.
- Sending scheduled reminders.
- Generating periodic reports.
- Processing approved exports.
- Reconciliation checks.
- Retention and deletion workflows.
- Retryable notification delivery.

Requirements:

- Every job must be idempotent or use a deduplication key.
- Record job status, attempt count and failure reason without sensitive payloads.
- Use bounded retries with backoff.
- Move repeatedly failing jobs to a reviewable failed state.
- Prevent overlapping runs where necessary.
- Apply authorization and tenant/org scoping.
- Never rely on a browser session being open to execute critical jobs.

The exact queue/scheduler technology is a later implementation decision based on host compatibility and workload.

## 13. File and object storage operations

- Keep CVs, identity documents, contracts, payroll files and private records in private buckets.
- Use short-lived signed URLs for authorized access.
- Validate file extension, MIME type, size and ownership.
- Consider malware scanning before files are made available to staff.
- Use randomized object keys; do not use personal names or phone numbers in paths.
- Keep public marketing media separate from private business documents.
- Define backup, retention and deletion behavior for each storage class.
- Log sensitive file access and administrative downloads.
- Prevent public directory listing and unauthenticated object access.

## 14. Performance and scaling

### 14.1 Initial performance controls

- Use static generation or caching for stable public content.
- Use server rendering where fresh, permission-aware data is needed.
- Avoid fetching private dashboard data in public client bundles.
- Use pagination for lists and search results.
- Add database indexes based on actual query patterns.
- Avoid N+1 queries.
- Optimize images and fonts.
- Lazy-load non-critical modules.
- Split large bundles.
- Cache only data whose permissions and freshness semantics are understood.
- Apply rate limits to authentication, search, exports and public forms.

### 14.2 Scaling triggers

Review architecture when measured evidence shows:

- Repeated database saturation or connection pressure.
- Slow query growth despite appropriate indexes.
- High API latency or error rate.
- Background queues consistently falling behind.
- File storage or egress cost growth.
- Increased traffic causing resource contention.
- Deployment/runtime limits affecting business workflows.

Possible responses, in order of complexity:

1. Fix inefficient queries and add indexes.
2. Add caching and pagination.
3. Move heavy work to background jobs.
4. Increase managed service capacity.
5. Add read replicas or dedicated reporting storage if justified.
6. Split independently scaling workloads.
7. Consider service extraction or multi-region architecture only with operational evidence.

## 15. Security operations

- Enforce MFA for GitHub, hosting, database and registrar accounts.
- Apply least-privilege access to all provider accounts.
- Use separate human accounts; do not share administrator logins.
- Keep production access limited to authorized operators.
- Use secure cookies, CSRF protections where applicable, server-side validation and rate limits.
- Keep dependencies updated through reviewed pull requests.
- Scan for leaked secrets.
- Restrict database network access where supported.
- Keep database RLS and application authorization aligned.
- Redact PII, tokens and credentials from logs.
- Review access and permissions on a defined schedule.
- Maintain a security incident contact and escalation procedure.

## 16. Monitoring, logs and alerting

Infrastructure monitoring is covered operationally here; the detailed backup, monitoring and incident-response plan is defined in Document 26.

Monitor at minimum:

- Application uptime and health endpoint.
- HTTP 5xx rate and key API failures.
- Page/API latency.
- Database availability, connections, storage and slow queries.
- Authentication failure spikes.
- Payment webhook failures and reconciliation exceptions.
- Email delivery failures and bounce trends.
- Background job backlog and failures.
- Storage usage and failed uploads.
- Deployment failures.
- Provider quota and cost thresholds.

### 16.1 Logging requirements

- Use structured logs with timestamp, severity, service, environment, request/correlation ID and safe error code.
- Never log passwords, OTPs, access tokens, API secrets, full payment details, CV contents or unnecessary personal information.
- Restrict log access.
- Define retention and deletion rules.
- Ensure error messages shown to users do not reveal stack traces or internal infrastructure.

### 16.2 Alerts

Create actionable alerts with:

- Condition and severity.
- Affected service.
- Runbook link.
- Responsible owner.
- Escalation path.
- Acknowledgement and resolution status.

Avoid noisy alerts without a clear operational response.

## 17. Cost and usage management

Start with a zero-cost-first approach where technically and operationally safe, but do not assume production can remain free.

Potential cost categories:

- Domain registration and renewal.
- Hosting/build minutes/compute.
- Database capacity, backups and egress.
- Object storage and bandwidth.
- Email volume and deliverability services.
- SMS/OTP and WhatsApp Business messaging.
- Payment gateway transaction fees.
- Monitoring, logging and error tracking.
- Security and bot-protection services.
- AI APIs, if introduced later.
- VPS/container hosting and managed backups.

Maintain a monthly infrastructure register:

| Item | Provider | Environment | Usage metric | Expected cost | Actual cost | Owner |
|---|---|---|---|---:|---:|---|
| Domain | Approved registrar | Production | Annual renewal | To be estimated | To be recorded | Owner |
| Hosting | Selected host | All | Compute/build/bandwidth | To be estimated | To be recorded | Tech admin |
| Database | Supabase | All | Compute/storage/egress | To be estimated | To be recorded | Tech admin |
| Email | Resend | All | Emails delivered | To be estimated | To be recorded | Tech admin |
| Storage | Supabase/R2 | All | GB and operations | To be estimated | To be recorded | Tech admin |

Rules:

- Configure usage alerts where available.
- Review actual usage monthly.
- Identify unexpected traffic, abuse or runaway jobs.
- Require owner approval before enabling paid upgrades or new recurring services.
- Keep a documented fallback plan if a free quota is exhausted.
- Never compromise security or backup reliability solely to reduce cost.

## 18. Deployment and release checklist

### Before deployment

- [ ] Pull request approved.
- [ ] Lint, typecheck, tests and build pass.
- [ ] Dependency and secret checks reviewed.
- [ ] Database migrations reviewed and tested.
- [ ] Environment variables verified.
- [ ] Backup status checked for risky changes.
- [ ] Staging UAT passed.
- [ ] Payment/email sandbox checks passed where relevant.
- [ ] Security and privacy impact reviewed.
- [ ] Release notes and rollback plan prepared.
- [ ] Production approval recorded.

### After deployment

- [ ] Health endpoint returns expected status.
- [ ] Public homepage and key routes load.
- [ ] Candidate login and employer login work.
- [ ] Job search and application workflow work.
- [ ] Admin authorization is correct.
- [ ] Payment webhook health is checked if changed.
- [ ] Email delivery is checked if changed.
- [ ] Logs and alerts show no abnormal spike.
- [ ] Deployment commit and migration version are recorded.
- [ ] Stakeholders are informed of release outcome.

## 19. Rollback strategy

- Keep the last known-good application release available.
- Prefer platform-supported instant rollback for application-only failures.
- Database changes must be backward-compatible wherever possible.
- Do not assume reverting application code reverses database migrations.
- For data migrations, prepare a specific forward-fix or restore strategy.
- For destructive migrations, require a verified backup and explicit approval.
- Record the incident, affected version, actions and outcome.
- Re-run smoke tests after rollback.

## 20. Disaster recovery readiness

Define business-approved targets before production:

- **RPO (Recovery Point Objective):** Maximum acceptable data loss measured in time.
- **RTO (Recovery Time Objective):** Maximum acceptable time to restore service.

Do not invent RPO/RTO values. YCS leadership must approve targets based on business impact and provider capabilities.

Required readiness:

- Automated encrypted database backups where available.
- Point-in-time recovery where supported and justified.
- Storage backup/versioning strategy for private documents.
- Separate backup access controls.
- Backup retention schedule.
- Restore procedure and responsible owner.
- Periodic restore test in an isolated environment.
- Recovery checklist for domain, DNS, hosting, database, storage and secrets.
- Documentation of provider support and escalation channels.

A backup is not considered reliable until a restore test has succeeded.

## 21. Infrastructure documentation

Maintain these operational documents in the repository:

```text
docs/
├── architecture/
│   ├── system-architecture.md
│   ├── hosting-decision-record.md
│   ├── environment-matrix.md
│   └── data-flow.md
├── operations/
│   ├── deployment-runbook.md
│   ├── rollback-runbook.md
│   ├── database-migration-runbook.md
│   ├── cost-register.md
│   └── provider-inventory.md
├── security/
│   ├── secrets-management.md
│   ├── access-review.md
│   └── production-access-policy.md
└── runbooks/
    ├── app-down.md
    ├── database-unavailable.md
    ├── email-failure.md
    ├── payment-webhook-failure.md
    └── storage-upload-failure.md
```

Never put passwords, API keys, recovery codes or private credentials in these documents.

## 22. Ownership and access model

| Responsibility | Primary owner | Control |
|---|---|---|
| Domain and registrar | YCS owner/authorized administrator | MFA, renewal alerts |
| GitHub organization | YCS owner/technical administrator | Protected branches |
| Hosting account | YCS owner/technical administrator | MFA, least privilege |
| Supabase organization/projects | Authorized technical administrator | Separate environments |
| Payment gateway | Authorized finance/owner role | Restricted production access |
| Email provider | Authorized technical administrator | Domain authentication |
| Production deployment | Approved maintainer | Review + manual approval |
| Backup/restore | Assigned technical operator | Logged restore tests |

Use role-based access. A person who can edit website content does not automatically need database or infrastructure access.

## 23. MVP vs future infrastructure roadmap

### Phase 1 — Development foundation

- Private GitHub repository.
- Local development setup.
- `.env.example` and secret-handling rules.
- Development and staging environments.
- Supabase development project.
- Basic CI validation.
- Dockerfile for reproducible local build.
- Basic application health endpoint.

### Phase 2 — Closed beta

- Separate staging and production projects.
- Protected production branch.
- Automated CI checks.
- Preview/staging deployment.
- Custom domain and HTTPS when approved.
- Transactional email sandbox and verified sending domain.
- Payment sandbox.
- Basic logs, uptime and error alerts.
- Database migration discipline.

### Phase 3 — Public launch

- Production approval workflow.
- Production payment/email configuration after owner authorization.
- Backup and restore validation.
- Rate limiting and bot protection.
- Cost and quota alerts.
- Deployment and rollback runbooks.
- Security review and access review.
- Load/performance smoke tests.

### Phase 4 — Growth

- Dedicated background worker/queue if needed.
- More advanced monitoring and tracing.
- Infrastructure as code for supported resources.
- Container/VPS deployment option.
- Automated restore drills.
- Read/reporting workload separation if measured need exists.
- Capacity planning and cost optimization.

### Phase 5 — Enterprise/global readiness

- Multi-region strategy where legally and technically appropriate.
- Advanced disaster recovery.
- Infrastructure automation and policy checks.
- Independent service extraction only when justified.
- Advanced secrets/key management.
- Country-specific data residency and compliance review.
- Multi-cloud strategy only if there is a concrete resilience or business requirement.

## 24. Acceptance criteria

The infrastructure foundation is accepted when:

1. Development, staging and production are logically separated.
2. Production secrets are not stored in Git or browser bundles.
3. A documented, repeatable build and deployment process exists.
4. Pull requests run automated lint, type, test and build checks.
5. Production deployment requires authorized approval.
6. Database schema changes are versioned and reviewed.
7. Application and database access follow least privilege.
8. HTTPS is enforced for production.
9. Private files cannot be accessed without authorization.
10. Health checks and actionable alerts exist for critical services.
11. A rollback procedure is documented and tested for application deployments.
12. Backup and restore procedures are documented and a restore test has succeeded before public launch.
13. Provider usage and cost can be reviewed.
14. The system has a documented route to Docker/VPS deployment.
15. No critical security or data-integrity issue remains open at launch.

## 25. Claude Code execution prompt

Use the following prompt with Claude Code after adding this document and the other approved YCS blueprint files to the repository.

```text
You are implementing the infrastructure and DevOps foundation for the Youthasia
Consultancy Services (YCS) platform.

First, inspect the existing repository, package.json, framework versions, current
deployment configuration, Supabase setup, GitHub workflows and all relevant
YCS blueprint documents.

IMPORTANT RULES:
1. Do not replace or restructure working infrastructure without explaining why.
2. Do not assume provider compatibility. Identify runtime constraints and verify
   them against current official provider documentation before implementation.
3. Do not invent provider account IDs, secrets, domains, regions or paid services.
4. Never print, commit or expose secret values.
5. Do not run production migrations, production deployments, paid upgrades or
   destructive infrastructure changes without explicit owner approval.
6. Keep development, staging and production isolated.
7. Prefer a simple modular-monolith deployment. Do not introduce Kubernetes,
   microservices or complex infrastructure without measured justification.
8. Keep a Docker/VPS portability path.
9. Do not put private candidate, employee, payroll or contract data into logs.
10. Document every operational assumption and unresolved decision.

WORK IN STAGES:

STAGE A — READ-ONLY DISCOVERY
- Inspect the repository and current infrastructure.
- Identify framework/runtime requirements.
- Identify existing environment variables by name only; never reveal values.
- Identify deployment gaps, security risks and missing documentation.
- Produce an infrastructure assessment and proposed implementation plan.
- List provider decisions that require owner approval.
- Do not modify files in this stage.

STAGE B — APPROVAL
- Present the proposed changes, files to be created, risks and required secrets.
- Wait for explicit approval before making infrastructure changes.

STAGE C — IMPLEMENTATION
After approval:
- Create or improve .env.example with safe placeholders only.
- Ensure local environment files are ignored by Git.
- Add startup environment validation.
- Add or improve Dockerfile and .dockerignore.
- Add CI checks for install, lint, typecheck, tests and production build.
- Add environment and deployment documentation.
- Add health-check endpoint without exposing sensitive system information.
- Add database migration guidance and safe deployment steps.
- Add staging and production deployment workflows only for the selected host.
- Add release, rollback and smoke-test runbooks.
- Add cost, provider and access inventories without credentials.
- Ensure production deployments require approval.
- Keep all changes compatible with the actual selected hosting runtime.

STAGE D — VALIDATION
- Run lint, typecheck, tests and production build.
- Validate Docker build if Docker is available.
- Inspect generated workflows for secret leakage.
- Confirm no service-role key or private secret is exposed to client code.
- Confirm no production data is copied into development/staging.
- Review migration and rollback safety.
- Report checks that could not be run and why.

DELIVERABLES
1. Infrastructure assessment.
2. List of changed/created files.
3. Environment variable inventory by name and purpose.
4. Deployment workflow explanation.
5. Security and portability review.
6. Test/build results.
7. Provider decisions still awaiting owner approval.
8. Exact manual steps required from the YCS owner.

Do not claim that deployment, backup, monitoring or provider configuration is complete
unless it has actually been configured and verified.
```

## 26. Important implementation notes

- Provider plans, limits, runtime support and prices change. Verify current official documentation at implementation time.
- Cloudflare, Supabase, Resend and Razorpay must be configured under YCS-controlled accounts with appropriate access restrictions.
- Payment production activation requires owner authorization and a complete server-side verification/reconciliation test.
- Production email requires domain authentication and deliverability checks.
- Legal, privacy, data residency and retention obligations must be reviewed by qualified professionals for the actual operating model.
- This document does not authorize international recruitment or cross-border processing. Those capabilities require separate country-specific legal, licensing and infrastructure review.
- Infrastructure automation must not bypass business approvals or security controls.

---

**End of Document 24 — Infrastructure, Deployment & DevOps**
