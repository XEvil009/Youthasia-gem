import { NextRequest, NextResponse } from "next/server";
import {
  hasAllowedRole,
  requireVerifiedSession,
  type SessionPayload,
} from "@/lib/auth/session-auth";
import { dbListScopedOrganizations } from "@/lib/database/scoped-queries";
import { databaseErrorResponse } from "@/lib/database/ycs-repository";
import {
  hasEmployerOrganizationAccess,
  listOrganizations,
} from "@/modules/platform/store";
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

  if (!hasAllowedRole(session, ["staff", "admin", "employer"])) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const scope = toSessionScope(session);

  try {
    const dbRes = await dbListScopedOrganizations(scope);
    if (dbRes.configured) {
      return NextResponse.json({ organizations: dbRes.organizations });
    }
  } catch (error) {
    return databaseErrorResponse(error);
  }

  const allOrganizations = listOrganizations();
  if (hasAllowedRole(session, ["staff", "admin"])) {
    return NextResponse.json({ organizations: allOrganizations });
  }

  return NextResponse.json({
    organizations: allOrganizations.filter((org) =>
      hasEmployerOrganizationAccess(scope, org.id),
    ),
  });
}
