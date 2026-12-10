import { NextRequest, NextResponse } from "next/server";
import { resolveRequestSession } from "@/lib/auth/session-auth";
import { searchPortalRecords } from "@/modules/platform/store";

export async function GET(request: NextRequest) {
  const session = await resolveRequestSession(request);
  if (!session) {
    return NextResponse.json(
      { error: "Authentication required to search workspace records." },
      { status: 401 },
    );
  }

  if (session.accountStatus === "suspended") {
    return NextResponse.json(
      { error: "Suspended accounts cannot query workspace search." },
      { status: 403 },
    );
  }

  const query = request.nextUrl.searchParams.get("q") ?? "";
  const domain = request.nextUrl.searchParams.get("domain") ?? "all";
  const limitParam = Number(request.nextUrl.searchParams.get("limit") ?? 20);
  const limit = Number.isFinite(limitParam) ? limitParam : 20;

  const { results, domain: resolvedDomain, normalizedQuery } = searchPortalRecords(
    {
      email: session.email,
      role: session.role,
      accountStatus: session.accountStatus,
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
