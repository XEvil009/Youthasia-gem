import { NextRequest, NextResponse } from "next/server";
import { requireVerifiedSession, type SessionPayload } from "@/lib/auth/session-auth";
import { dbSearchPortalRecords } from "@/lib/database/scoped-queries";
import { databaseErrorResponse } from "@/lib/database/ycs-repository";
import { searchPortalRecords } from "@/modules/platform/store";
import type { SearchSessionScope } from "@/modules/platform/types";

function toSessionScope(session: SessionPayload): SearchSessionScope {
  return {
    userId: session.sub,
    email: session.email,
    role: session.role,
    accountStatus: session.accountStatus,
    emailVerified: session.emailVerified,
    organizationId: session.organizationId,
    organizationName: session.organizationName,
    ...(session.memberships ? { organizationMemberships: session.memberships } : {}),
  };
}

export async function GET(request: NextRequest) {
  const auth = await requireVerifiedSession(request);
  if (!auth.ok) return auth.response;
  const { session } = auth;

  const query = request.nextUrl.searchParams.get("q") ?? "";
  const domain = request.nextUrl.searchParams.get("domain") ?? "all";
  const limitParam = Number(request.nextUrl.searchParams.get("limit") ?? 20);
  const limit = Number.isFinite(limitParam) ? limitParam : 20;
  const scope = toSessionScope(session);

  try {
    const dbRes = await dbSearchPortalRecords(scope, query, domain, limit);
    if (dbRes.configured) {
      return NextResponse.json({
        query: dbRes.normalizedQuery,
        domain: dbRes.domain,
        results: dbRes.results,
      });
    }
  } catch (error) {
    return databaseErrorResponse(error);
  }

  const { results, domain: resolvedDomain, normalizedQuery } = searchPortalRecords(
    scope,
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
