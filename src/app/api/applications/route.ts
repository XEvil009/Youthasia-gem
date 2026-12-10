import { NextRequest, NextResponse } from "next/server";
import { hasAllowedRole, resolveRequestSession } from "@/lib/auth/session-auth";
import { dispatchTransactionalEmail } from "@/lib/notifications/resend-mailer";
import {
  createJobApplication,
  listApplications,
  updateApplicationStage,
} from "@/modules/platform/store";
import type { ApplicationStage } from "@/modules/platform/types";

const ALLOWED_STAGES: readonly ApplicationStage[] = [
  "Submitted",
  "Recruiter Screening",
  "Shortlisted",
  "Interview Scheduled",
  "Withdrawn",
];

export async function GET(request: NextRequest) {
  const session = await resolveRequestSession(request);
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const allApplications = listApplications();
  if (hasAllowedRole(session, ["staff", "admin"])) {
    return NextResponse.json({ applications: allApplications });
  }

  if (session.role === "candidate") {
    return NextResponse.json({
      applications: allApplications.filter(
        (app) => app.candidateEmail.toLowerCase() === session.email,
      ),
    });
  }

  if (session.role === "employer") {
    if (session.accountStatus !== "active" || !session.organizationName) {
      return NextResponse.json({ applications: [] });
    }
    const org = session.organizationName.toLowerCase();
    return NextResponse.json({
      applications: allApplications.filter(
        (app) =>
          (app.stage === "Shortlisted" || app.stage === "Interview Scheduled") &&
          app.employerDisplay.toLowerCase() === org,
      ),
    });
  }

  return NextResponse.json({ error: "Forbidden." }, { status: 403 });
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 },
    );
  }

  const session = await resolveRequestSession(request);
  const payload =
    session && session.role === "candidate"
      ? { ...body, candidateEmail: session.email }
      : body;

  const result = createJobApplication(payload);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json({ application: result.record }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const session = await resolveRequestSession(request);
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  let body: { id?: unknown; stage?: unknown };
  try {
    body = (await request.json()) as { id?: unknown; stage?: unknown };
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 },
    );
  }

  const id = typeof body.id === "string" ? body.id : "";
  const stage = typeof body.stage === "string" ? (body.stage as ApplicationStage) : null;

  if (!id || !stage || !ALLOWED_STAGES.includes(stage)) {
    return NextResponse.json(
      { error: "Valid application id and stage are required." },
      { status: 400 },
    );
  }

  const existing = listApplications().find((item) => item.id === id);
  if (!existing) {
    return NextResponse.json(
      { error: "Application not found." },
      { status: 404 },
    );
  }

  if (hasAllowedRole(session, ["staff", "admin"])) {
    const updated = updateApplicationStage(id, stage);
    if (updated) {
      await dispatchTransactionalEmail({
        recipientEmail: updated.candidateEmail,
        eventType: "APPLICATION_STAGE_UPDATED",
        category: "RECRUITMENT",
        targetRef: updated.referenceCode,
        recipientScope: updated.candidateEmail,
        outboxSummary: `Updated stage ${updated.stage} notice for ${updated.referenceCode}.`,
        template: {
          kind: "application_stage",
          recipientName: updated.candidateName,
          referenceCode: updated.referenceCode,
          jobTitle: updated.jobTitle,
          stage: updated.stage,
        },
        updateExistingOutboxByTargetRef: true,
      });
    }
    return NextResponse.json({ application: updated });
  }

  if (session.role === "candidate") {
    if (existing.candidateEmail.toLowerCase() !== session.email) {
      return NextResponse.json(
        { error: "You may only modify your own job applications." },
        { status: 403 },
      );
    }
    if (stage !== "Withdrawn") {
      return NextResponse.json(
        { error: "Candidates may only withdraw their own applications." },
        { status: 403 },
      );
    }
    const updated = updateApplicationStage(id, "Withdrawn");
    return NextResponse.json({ application: updated });
  }

  return NextResponse.json(
    { error: "Insufficient permissions to update application stage." },
    { status: 403 },
  );
}
