import { describe, expect, it } from "vitest";
import { Client } from "pg";

const enabled = process.env.YCS_RUN_RLS_INTEGRATION === "1";

const host = process.env.YCS_TEST_PG_HOST ?? "127.0.0.1";
const port = Number(process.env.YCS_TEST_PG_PORT ?? "5432");
const database = process.env.YCS_TEST_PG_DATABASE ?? "ycs_ci_rls";
const user = process.env.YCS_TEST_PG_USER ?? "postgres";
const password = process.env.YCS_TEST_PG_PASSWORD;

const isSafeLocalHost =
  host === "127.0.0.1" || host === "localhost" || host.startsWith("/");

if (enabled && (!isSafeLocalHost || /supabase\.(co|com)/i.test(host))) {
  throw new Error(
    `RLS integration test blocked: refusing non-local host "${host}".`,
  );
}

function makeClient() {
  return new Client({
    host,
    port,
    database,
    user,
    ...(password ? { password } : {}),
    connectionTimeoutMillis: 5_000,
    statement_timeout: 10_000,
    query_timeout: 12_000,
  });
}

async function asAuthenticated(
  client: Client,
  claims: { sub: string; role: string; accountStatus: string },
  fn: () => Promise<void>,
) {
  await client.query("SELECT set_config('request.jwt.claims', $1, true)", [
    JSON.stringify({
      sub: claims.sub,
      app_metadata: {
        ycs_role: claims.role,
        account_status: claims.accountStatus,
      },
    }),
  ]);
  await client.query("SET LOCAL ROLE authenticated");
  try {
    await fn();
  } finally {
    await client.query("RESET ROLE");
    await client.query("SELECT set_config('request.jwt.claims', '', true)");
  }
}

describe.skipIf(!enabled)("live PostgreSQL cross-tenant RLS isolation", () => {
  it("isolates Org A vs Org B across orgs, memberships, applications, documents, invoices, payment events, and notifications", async () => {
    const client = makeClient();
    await client.connect();

    const userOrgA = "11111111-1111-4111-8111-111111111111";
    const userOrgB = "22222222-2222-4222-8222-222222222222";
    const userSuspendedOrg = "33333333-3333-4333-8333-333333333333";

    await client.query("BEGIN");
    try {
      // Allow authenticated role to invoke RLS policy queries in vanilla Postgres CI.
      // Policies + FORCE ROW LEVEL SECURITY remain the sole data-access gate.
      await client.query(`GRANT USAGE ON SCHEMA private, auth TO authenticated;`);
      await client.query(
        `GRANT SELECT, INSERT, UPDATE, DELETE ON
           private.ycs_organizations,
           private.ycs_organization_memberships,
           private.ycs_applications,
           private.ycs_documents,
           private.ycs_invoices,
           private.ycs_payment_events,
           private.ycs_notifications,
           private.ycs_auth_rate_limits
         TO authenticated;`,
      );

      // Seed Org A (active), Org B (active), Org C (suspended)
      await client.query(
        `INSERT INTO private.ycs_organizations (id, display_name, legal_name, status, verification_status)
         VALUES
           ('rls-org-a', 'Org A Staffing', 'Org A Pvt Ltd', 'active', 'verified'),
           ('rls-org-b', 'Org B Logistics', 'Org B Pvt Ltd', 'active', 'verified'),
           ('rls-org-c', 'Org C Suspended', 'Org C Pvt Ltd', 'suspended', 'verified')`,
      );
      await client.query(
        `INSERT INTO private.ycs_organization_memberships (id, organization_id, user_id, member_role, status)
         VALUES
           ('rls-mem-a', 'rls-org-a', $1, 'employer_admin', 'active'),
           ('rls-mem-b', 'rls-org-b', $2, 'employer_admin', 'active'),
           ('rls-mem-c', 'rls-org-c', $3, 'employer_admin', 'active')`,
        [userOrgA, userOrgB, userSuspendedOrg],
      );

      // Seed job + applications (shortlisted vs submitted)
      await client.query(
        `INSERT INTO private.ycs_jobs (
           id, slug, title, employer_display, industry, city, work_mode,
           employment_type, experience_level, experience_range, compensation_period,
           published_at, closing_date, status, summary
         ) VALUES (
           'rls-job-1', 'rls-job-1', 'Operations Lead', 'Org A Staffing', 'Logistics',
           'Kolkata', 'On-site', 'Full-time', 'Mid', '3-5 yrs', 'monthly',
           CURRENT_DATE, CURRENT_DATE + 30, 'Published', 'RLS test job'
         )`,
      );
      await client.query(
        `INSERT INTO private.ycs_applications (
           id, reference_code, job_id, job_slug, job_title, employer_display,
           organization_id, candidate_name, candidate_email, candidate_phone,
           current_location, experience_years, notice_period, cv_summary, stage
         ) VALUES
           ('rls-app-a-short', 'YCS-RLS-A1', 'rls-job-1', 'rls-job-1', 'Operations Lead', 'Org A Staffing', 'rls-org-a', 'Alice', 'alice@rls.test', '9000000001', 'Kolkata', '4', '30d', 'ok', 'Shortlisted'),
           ('rls-app-a-sub',   'YCS-RLS-A2', 'rls-job-1', 'rls-job-1', 'Operations Lead', 'Org A Staffing', 'rls-org-a', 'Asha',  'asha@rls.test',  '9000000002', 'Kolkata', '2', '30d', 'ok', 'Submitted'),
           ('rls-app-b-short', 'YCS-RLS-B1', 'rls-job-1', 'rls-job-1', 'Operations Lead', 'Org B Logistics', 'rls-org-b', 'Bob',  'bob@rls.test',   '9000000003', 'Kolkata', '5', '15d', 'ok', 'Shortlisted')`,
      );

      // Seed documents (compliance contracts + shortlisted/non-shortlisted CVs)
      await client.query(
        `INSERT INTO private.ycs_documents (
           id, reference_code, bucket, object_key, file_name, mime_type,
           size_bytes, category, owner_email, organization_id
         ) VALUES
           ('rls-doc-a-contract', 'YCS-DOC-A1', 'ycs-compliance-contracts', 'rls/a-contract.pdf', 'a.pdf', 'application/pdf', 1024, 'compliance_contract', 'ops@orga.test', 'rls-org-a'),
           ('rls-doc-b-contract', 'YCS-DOC-B1', 'ycs-compliance-contracts', 'rls/b-contract.pdf', 'b.pdf', 'application/pdf', 1024, 'compliance_contract', 'ops@orgb.test', 'rls-org-b'),
           ('rls-doc-a-cv-ok',    'YCS-DOC-A2', 'ycs-candidate-cvs',        'rls/alice.pdf',      'alice.pdf', 'application/pdf', 1024, 'candidate_cv', 'alice@rls.test', NULL),
           ('rls-doc-a-cv-hide',  'YCS-DOC-A3', 'ycs-candidate-cvs',        'rls/asha.pdf',       'asha.pdf',  'application/pdf', 1024, 'candidate_cv', 'asha@rls.test',  NULL),
           ('rls-doc-b-cv',       'YCS-DOC-B2', 'ycs-candidate-cvs',        'rls/bob.pdf',        'bob.pdf',   'application/pdf', 1024, 'candidate_cv', 'bob@rls.test',   NULL)`,
      );

      // Seed invoices & payment events
      await client.query(
        `INSERT INTO private.ycs_invoices (
           id, invoice_number, organization_id, client_organization, service_description,
           subtotal_inr, gst_inr, total_inr, due_date, status, issued_at
         ) VALUES
           ('rls-inv-a', 'YCS-INV-RLS-A', 'rls-org-a', 'Org A Staffing', 'Staffing A', 10000, 1800, 11800, CURRENT_DATE + 15, 'Issued', CURRENT_DATE),
           ('rls-inv-b', 'YCS-INV-RLS-B', 'rls-org-b', 'Org B Logistics', 'Staffing B', 20000, 3600, 23600, CURRENT_DATE + 15, 'Issued', CURRENT_DATE),
           ('rls-inv-c', 'YCS-INV-RLS-C', 'rls-org-c', 'Org C Suspended', 'Staffing C', 10000, 1800, 11800, CURRENT_DATE + 15, 'Issued', CURRENT_DATE)`,
      );
      await client.query(
        `INSERT INTO private.ycs_payment_events (
           id, invoice_id, invoice_number, organization_id, client_organization,
           razorpay_order_id, amount_paise, status
         ) VALUES
           ('rls-pay-a', 'rls-inv-a', 'YCS-INV-RLS-A', 'rls-org-a', 'Org A Staffing', 'order_rls_a', 1180000, 'created'),
           ('rls-pay-b', 'rls-inv-b', 'YCS-INV-RLS-B', 'rls-org-b', 'Org B Logistics', 'order_rls_b', 2360000, 'created')`,
      );

      // Seed org-scoped notifications (NULL recipient_email) + email-scoped notifications
      await client.query(
        `INSERT INTO private.ycs_notifications (
           id, reference_code, recipient_email, recipient_role, recipient_org_id, category, priority, title, message
         ) VALUES
           ('rls-ntf-a',       'YCS-NTF-RLS-A',  NULL,            'employer', 'rls-org-a', 'EMPLOYER', 'normal', 'Org A Alert', 'Scoped to A'),
           ('rls-ntf-b',       'YCS-NTF-RLS-B',  NULL,            'employer', 'rls-org-b', 'EMPLOYER', 'normal', 'Org B Alert', 'Scoped to B'),
           ('rls-ntf-b-email', 'YCS-NTF-RLS-BE', 'ops@orgb.test', NULL,       NULL,        'SYSTEM',   'normal', 'Org B Email', 'Scoped to B email')`,
      );

      // Verify Org A employer sees ONLY Org A permitted records
      await asAuthenticated(
        client,
        { sub: userOrgA, role: "employer", accountStatus: "active" },
        async () => {
          const orgs = await client.query<{ id: string }>(
            `SELECT id FROM private.ycs_organizations WHERE id LIKE 'rls-org-%' ORDER BY id`,
          );
          expect(orgs.rows.map((r) => r.id)).toEqual(["rls-org-a"]);

          const apps = await client.query<{ id: string }>(
            `SELECT id FROM private.ycs_applications WHERE id LIKE 'rls-app-%' ORDER BY id`,
          );
          expect(apps.rows.map((r) => r.id)).toEqual(["rls-app-a-short"]);

          const docs = await client.query<{ id: string }>(
            `SELECT id FROM private.ycs_documents WHERE id LIKE 'rls-doc-%' ORDER BY id`,
          );
          expect(docs.rows.map((r) => r.id)).toEqual([
            "rls-doc-a-contract",
            "rls-doc-a-cv-ok",
          ]);

          const invoices = await client.query<{ id: string }>(
            `SELECT id FROM private.ycs_invoices WHERE id LIKE 'rls-inv-%' ORDER BY id`,
          );
          expect(invoices.rows.map((r) => r.id)).toEqual(["rls-inv-a"]);

          const payments = await client.query<{ id: string }>(
            `SELECT id FROM private.ycs_payment_events WHERE id LIKE 'rls-pay-%' ORDER BY id`,
          );
          expect(payments.rows.map((r) => r.id)).toEqual(["rls-pay-a"]);

          const notifs = await client.query<{ id: string }>(
            `SELECT id FROM private.ycs_notifications WHERE id LIKE 'rls-ntf-%' ORDER BY id`,
          );
          expect(notifs.rows.map((r) => r.id)).toEqual(["rls-ntf-a"]);

          // Rate-limit table must remain completely hidden from authenticated callers
          const rl = await client.query(`SELECT scope_key FROM private.ycs_auth_rate_limits`);
          expect(rl.rows).toEqual([]);

          // Cross-tenant write must be blocked by RLS
          await expect(
            client.query(
              `INSERT INTO private.ycs_invoices (
                 id, invoice_number, organization_id, client_organization, service_description,
                 subtotal_inr, gst_inr, total_inr, due_date, status, issued_at
               ) VALUES (
                 'rls-inv-evil', 'YCS-INV-EVIL', 'rls-org-b', 'Org B', 'Injected',
                 1000, 180, 1180, CURRENT_DATE + 5, 'Issued', CURRENT_DATE
               )`,
            ),
          ).rejects.toThrow();
        },
      );

      // Suspended organization member must see ZERO tenant invoices
      await asAuthenticated(
        client,
        { sub: userSuspendedOrg, role: "employer", accountStatus: "active" },
        async () => {
          const invoices = await client.query<{ id: string }>(
            `SELECT id FROM private.ycs_invoices WHERE id LIKE 'rls-inv-%'`,
          );
          expect(invoices.rows).toEqual([]);
        },
      );

      // Suspended user JWT must see ZERO invoices even for active Org A
      await asAuthenticated(
        client,
        { sub: userOrgA, role: "employer", accountStatus: "suspended" },
        async () => {
          const invoices = await client.query<{ id: string }>(
            `SELECT id FROM private.ycs_invoices WHERE id LIKE 'rls-inv-%'`,
          );
          expect(invoices.rows).toEqual([]);
        },
      );
    } finally {
      await client.query("ROLLBACK");
      await client.end();
    }
  });

  it("allows only one concurrent winner for atomic MFA single-use token claim", async () => {
    const c1 = makeClient();
    const c2 = makeClient();
    await Promise.all([c1.connect(), c2.connect()]);
    const scopeKey = `mfa_jti:ci-race-${Date.now()}`;
    const nowIso = new Date().toISOString();
    const expIso = new Date(Date.now() + 300_000).toISOString();

    const sql = `
      INSERT INTO private.ycs_auth_rate_limits (
        scope_key, attempt_count, window_started_at, locked_until, updated_at
      ) VALUES ($1, 1, $2::timestamptz, $3::timestamptz, $2::timestamptz)
      ON CONFLICT (scope_key) DO UPDATE SET
        attempt_count = 1,
        window_started_at = $2::timestamptz,
        locked_until = $3::timestamptz,
        updated_at = $2::timestamptz
      WHERE private.ycs_auth_rate_limits.locked_until IS NULL
         OR private.ycs_auth_rate_limits.locked_until <= $2::timestamptz
      RETURNING scope_key`;

    try {
      const [r1, r2] = await Promise.all([
        c1.query(sql, [scopeKey, nowIso, expIso]),
        c2.query(sql, [scopeKey, nowIso, expIso]),
      ]);
      expect([r1.rows.length, r2.rows.length].sort()).toEqual([0, 1]);
    } finally {
      await c1
        .query(`DELETE FROM private.ycs_auth_rate_limits WHERE scope_key = $1`, [scopeKey])
        .catch(() => undefined);
      await Promise.all([c1.end(), c2.end()]);
    }
  });
});
