import { NextRequest, NextResponse } from "next/server";
import { hasAllowedRole, resolveRequestSession } from "@/lib/auth/session-auth";
import {
  createInterview,
  listApplications,
  listInterviews,
  updateInterview,
} from "@/modules/platform/store";
import type { InterviewStatus } from "@/modules/platform/types";

const ALLOWED_STATUSES: readonly InterviewStatus[] = [
  "Scheduled",
  "Completed",
  "Rescheduled",
  "Cancelled",
];

export async function GET(request: NextRequest) {
  const session = await resolveRequestSession(request);
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const allInterviews = listInterviews();
  if (hasAllowedRole(session, ["staff", "admin"])) {
    return NextResponse.json({ interviews: allInterviews });
  }

  if (session.role === "candidate") {
    const ownedAppIds = new Set(
      listApplications()
        .filter((app) => app.candidateEmail.toLowerCase() === session.email)
        .map((app) => app.id),
    );
    return NextResponse.json({
      interviews: allInterviews.filter((item) => ownedAppIds.has(item.applicationId)),
    });
  }

  if (session.role === "employer") {
    if (session.accountStatus !== "active" || !session.organizationName) {
      return NextResponse.json({ interviews: [] });
    }
    const org = session.organizationName.toLowerCase();
    return NextResponse.json({
      interviews: allInterviews.filter(
        (item) => item.employerDisplay.toLowerCase() === org,
      ),
    });
  }

  return NextResponse.json({ error: "Forbidden." }, { status: 403 });
}

export async function POST(request: NextRequest) {
  const session = await resolveRequestSession(request);
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (!hasAllowedRole(session, ["staff", "admin"])) {
    return NextResponse.json(
      { error: "Only YCS staff or administrators may schedule interviews." },
      { status: 403 },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const result = createInterview(body);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json({ interview: result.record }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const session = await resolveRequestSession(request);
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (!hasAllowedRole(session, ["staff", "admin"])) {
    return NextResponse.json(
      { error: "Only YCS staff or administrators may update interview status." },
      { status: 403 },
    );
  }

  let body: { id?: unknown; status?: unknown; outcomeNotes?: unknown };
  try {
    body = (await request.json()) as {
      id?: unknown;
      status?: unknown;
      outcomeNotes?: unknown;
    };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const id = typeof body.id === "string" ? body.id : "";
  const status =
    typeof body.status === "string" ? (body.status as InterviewStatus) : undefined;
  const outcomeNotes =
    typeof body.outcomeNotes === "string" ? body.outcomeNotes : undefined;

  if (!id || (status && !ALLOWED_STATUSES.includes(status))) {
    return NextResponse.json(
      { error: "Valid interview id and status are required." },
      { status: 400 },
    );
  }

  const updated = updateInterview(id, { status, outcomeNotes });
  if (!updated) {
    return NextResponse.json({ error: "Interview not found." }, { status: 404 });
  }

  return NextResponse.json({ interview: updated });
}
