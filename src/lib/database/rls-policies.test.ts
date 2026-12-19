import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const MIGRATIONS_DIR = path.resolve(process.cwd(), "supabase/migrations");

function readAllMigrationSql(): string {
  const files = readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith(".sql"))
    .sort();
  return files
    .map((f) => `-- FILE: ${f}\n${readFileSync(path.join(MIGRATIONS_DIR, f), "utf8")}`)
    .join("\n\n");
}

describe("Supabase PostgreSQL RLS policies, org-ID tenant isolation & compliance schema", () => {
  it("enables and forces Row-Level Security and revokes PUBLIC/anon access across all private tables", () => {
    const opsSql = readFileSync(
      path.join(MIGRATIONS_DIR, "20261210000100_create_operational_tables_and_rls.sql"),
      "utf8",
    );
    const authSql = readFileSync(
      path.join(MIGRATIONS_DIR, "20261210000300_create_auth_and_rate_limit_tables.sql"),
      "utf8",
    );
    const orgSql = readFileSync(
      path.join(MIGRATIONS_DIR, "20261215000100_enforce_organization_id_isolation.sql"),
      "utf8",
    );

    const expectedOperationalTables = [
      "ycs_jobs",
      "ycs_applications",
      "ycs_interviews",
      "ycs_employer_requirements",
      "ycs_enquiries",
      "ycs_staffing_assignments",
      "ycs_attendance_records",
      "ycs_leave_requests",
      "ycs_payroll_runs",
      "ycs_invoices",
      "ycs_payment_events",
      "ycs_support_tickets",
      "ycs_training_registrations",
      "ycs_partner_referrals",
      "ycs_blog_articles",
      "ycs_documents",
      "ycs_notifications",
      "ycs_notification_preferences",
      "ycs_outbox_events",
      "ycs_audit_logs",
    ];
    for (const tbl of expectedOperationalTables) {
      expect(opsSql).toContain(`'${tbl}'`);
    }
    expect(opsSql).toContain("ENABLE ROW LEVEL SECURITY");
    expect(opsSql).toContain("FORCE ROW LEVEL SECURITY");
    expect(opsSql).toContain("REVOKE ALL ON private.%I FROM PUBLIC, anon");

    for (const authTbl of [
      "ycs_auth_accounts",
      "ycs_staff_invitations",
      "ycs_auth_rate_limits",
    ]) {
      expect(authSql).toContain(`'${authTbl}'`);
    }
    expect(authSql).toContain("REVOKE ALL ON private.%I FROM PUBLIC, anon, authenticated");

    for (const orgTbl of ["ycs_organizations", "ycs_organization_memberships"]) {
      expect(orgSql).toContain(`'${orgTbl}'`);
    }
    expect(orgSql).toContain("ENABLE ROW LEVEL SECURITY");
    expect(orgSql).toContain("FORCE ROW LEVEL SECURITY");
  });

  it("enforces employer RLS isolation strictly via organization_id and active ycs_organization_memberships rather than org name strings", () => {
    const orgSql = readFileSync(
      path.join(MIGRATIONS_DIR, "20261215000100_enforce_organization_id_isolation.sql"),
      "utf8",
    );

    expect(orgSql).toContain("CREATE POLICY ycs_employer_org_member_select");
    expect(orgSql).toContain("FROM private.ycs_organization_memberships m");
    expect(orgSql).toContain("JOIN private.ycs_organizations o ON o.id = m.organization_id");
    expect(orgSql).toContain("m.organization_id = organization_id");
    expect(orgSql).toContain("m.status = 'active'");
    expect(orgSql).toContain("o.status = 'active'");
    expect(orgSql).toContain("recipient_org_id");

    // Ensure organization_name / client_organization string matching is never used in RLS
    expect(orgSql).not.toMatch(/CREATE POLICY[\s\S]*lower\((client_organization|organization_name|employer_display)\)/i);
  });

  it("locks private Supabase Storage buckets with private public=false and explicit auth object policies", () => {
    const storageSql = readFileSync(
      path.join(MIGRATIONS_DIR, "20261210000200_create_private_storage_buckets.sql"),
      "utf8",
    );
    expect(storageSql).toContain("'ycs-candidate-cvs'");
    expect(storageSql).toContain("'ycs-compliance-contracts'");
    expect(storageSql).toContain("'ycs-generated-statements'");
    expect(storageSql).toMatch(/false/i);
  });

  it("defines GST jurisdiction/SAC columns and payroll statutory_breakdown JSONB in compliance migration", () => {
    const fullSql = readAllMigrationSql();
    for (const col of [
      "sac_code",
      "seller_state",
      "place_of_supply_state",
      "buyer_gstin",
      "gst_rate_pct",
      "cgst_inr",
      "sgst_inr",
      "igst_inr",
      "tax_regime",
      "statutory_breakdown",
    ]) {
      expect(fullSql).toContain(col);
    }
  });

  it("remediates ambiguous RLS column references, stage-gates candidate CVs, and adds payment uniqueness + token_version in migration 20261218000100", () => {
    const fixSql = readFileSync(
      path.join(MIGRATIONS_DIR, "20261218000100_fix_rls_ambiguous_org_policies.sql"),
      "utf8",
    );

    expect(fixSql).toContain("membership.organization_id = %I.organization_id");
    expect(fixSql).toContain("membership.organization_id = ycs_organizations.id");
    expect(fixSql).toContain("membership.organization_id = ycs_notifications.recipient_org_id");
    expect(fixSql).toContain("ycs_applications.stage IN ('Shortlisted', 'Interview Scheduled')");
    expect(fixSql).toContain("ycs_documents.category = 'compliance_contract'");
    expect(fixSql).toContain("token_version");
    expect(fixSql).toContain("ux_ycs_payment_events_paid_invoice");

    expect(fixSql).not.toMatch(/m\.organization_id\s*=\s*organization_id\b/);
    expect(fixSql).not.toMatch(/m\.organization_id\s*=\s*id\b/);
  });

  it("prevents empty/null JWT email tautology across ycs_notifications and sibling owner policies in migration 20261219000200", () => {
    const emailFixSql = readFileSync(
      path.join(MIGRATIONS_DIR, "20261219000200_fix_empty_email_rls_policies.sql"),
      "utf8",
    );

    expect(emailFixSql).toContain("CREATE POLICY ycs_notifications_owner_select");
    expect(emailFixSql).toContain("CREATE POLICY ycs_applications_owner_select");
    expect(emailFixSql).toContain("CREATE POLICY ycs_documents_owner_select");
    expect(emailFixSql).toContain("CREATE POLICY ycs_notification_prefs_owner_rw");
    expect(emailFixSql).toContain("NULLIF(trim(coalesce(auth.jwt() ->> 'email', '')), '') IS NOT NULL");
    expect(emailFixSql).toContain("NULLIF(trim(coalesce(ycs_notifications.recipient_email, '')), '') IS NOT NULL");
    expect(emailFixSql).not.toMatch(
      /CREATE POLICY[\s\S]*lower\(coalesce\(recipient_email,\s*''\)\)\s*=\s*lower\(coalesce\(auth\.jwt\(\)/i,
    );
  });
});
