import { NextRequest, NextResponse } from "next/server";
import { requireVerifiedSession } from "@/lib/auth/session-auth";
import { hydrateStoreFromPostgres } from "@/lib/database/ycs-repository";
import { searchPortalRecords } from "@/modules/platform/store";

export async function GET(request: NextRequest) {
  await hydrateStoreFromPostgres();

  const auth = await requireVerifiedSession(request);
  if (!auth.ok) return auth.response;
  const { session } = auth;

  const query = request.nextUrl.searchParams.get("q") ?? "";
  const domain = request.nextUrl.searchParams.get("domain") ?? "all";
  const limitParam = Number(request.nextUrl.searchParams.get("limit") ?? 20);
  const limit = Number.isFinite(limitParam) ? limitParam : 20;

  const { results, domain: resolvedDomain, normalizedQuery } = searchPortalRecords(
    {
      userId: session.sub,
      email: session.email,
      role: session.role,
      accountStatus: session.accountStatus,
      emailVerified: session.emailVerified,
      organizationName: session.organizationName,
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
