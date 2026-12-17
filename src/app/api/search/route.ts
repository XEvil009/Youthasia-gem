import { NextRequest, NextResponse } from "next/server";
import { requireVerifiedSession, type AuthRole } from "@/lib/auth/session-auth";
import {
  databaseErrorResponse,
  hydrateDomainsFromPostgres,
  type RepoDomain,
} from "@/lib/database/ycs-repository";
import { searchPortalRecords } from "@/modules/platform/store";

const STAFF_SEARCH_DOMAINS: readonly RepoDomain[] = [
  "jobs",
  "blog",
  "applications",
  "interviews",
  "requirements",
  "assignments",
  "payroll",
  "invoices",
  "attendance",
  "leave",
  "support",
  "training",
  "partners",
  "enquiries",
];

const EMPLOYER_SEARCH_DOMAINS: readonly RepoDomain[] = [
  "jobs",
  "blog",
  "applications",
  "interviews",
  "requirements",
  "assignments",
  "payroll",
  "invoices",
  "attendance",
  "leave",
  "support",
];

const CANDIDATE_SEARCH_DOMAINS: readonly RepoDomain[] = [
  "jobs",
  "blog",
  "applications",
  "interviews",
  "assignments",
  "attendance",
  "leave",
  "support",
  "training",
];

function resolveSearchDomains(role: AuthRole, requestedDomain: string): RepoDomain[] {
  const roleAllowed: readonly RepoDomain[] =
    role === "staff" || role === "admin"
      ? STAFF_SEARCH_DOMAINS
      : role === "employer"
        ? EMPLOYER_SEARCH_DOMAINS
        : CANDIDATE_SEARCH_DOMAINS;

  if (requestedDomain === "all") {
    return [...roleAllowed];
  }

  if (roleAllowed.includes(requestedDomain as RepoDomain)) {
    if (requestedDomain === "interviews" && role === "candidate") {
      return ["interviews", "applications"];
    }
    return [requestedDomain as RepoDomain];
  }

  return [];
}

export async function GET(request: NextRequest) {
  const auth = await requireVerifiedSession(request);
  if (!auth.ok) return auth.response;
  const { session } = auth;

  const query = request.nextUrl.searchParams.get("q") ?? "";
  const domain = request.nextUrl.searchParams.get("domain") ?? "all";
  const limitParam = Number(request.nextUrl.searchParams.get("limit") ?? 20);
  const limit = Number.isFinite(limitParam) ? limitParam : 20;

  if (query.trim().length >= 2) {
    const domainsToHydrate = resolveSearchDomains(session.role, domain);
    if (
      session.role === "employer" &&
      domainsToHydrate.length > 0 &&
      !domainsToHydrate.includes("organizations")
    ) {
      domainsToHydrate.push("organizations");
    }
    if (domainsToHydrate.length > 0) {
      try {
        await hydrateDomainsFromPostgres(domainsToHydrate);
      } catch (error) {
        return databaseErrorResponse(error);
      }
    }
  }

  const { results, domain: resolvedDomain, normalizedQuery } = searchPortalRecords(
    {
      userId: session.sub,
      email: session.email,
      role: session.role,
      accountStatus: session.accountStatus,
      emailVerified: session.emailVerified,
      organizationId: session.organizationId,
      organizationName: session.organizationName,
      ...(session.memberships ? { organizationMemberships: session.memberships } : {}),
    },
    query,
    domain,
    limit,
  );

  return NextResponse.json({
    query: normalizedQuery,
    domain: resolvedDomain,
    results,
  });
}
