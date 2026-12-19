import { NextRequest, NextResponse } from "next/server";
import {
  requireVerifiedSession,
  resolveRequestSession,
} from "@/lib/auth/session-auth";
import {
  buildUnsubscribeUrl,
  listJobAlertSubscriptions,
  unsubscribeJobAlertByToken,
  upsertJobAlertSubscription,
  validateJobAlertInput,
} from "@/lib/database/job-alerts";
import {
  databaseErrorResponse,
  isDatabasePersistenceError,
} from "@/lib/database/ycs-repository";
import {
  dispatchTransactionalEmail,
  resolveEmailLocale,
} from "@/lib/notifications/resend-mailer";
import { guardPublicFormSubmission } from "@/lib/security/public-form-guard";

export async function GET(request: NextRequest) {
  const auth = await requireVerifiedSession(request, {
    allowedRoles: ["staff", "admin"],
    roleErrorMessage: "Staff or administrator access required to view job alert subscriptions.",
  });
  if (!auth.ok) return auth.response;

  try {
    const subscriptions = await listJobAlertSubscriptions();
    return NextResponse.json({
      subscriptions,
      activeCount: subscriptions.filter((s) => s.status === "active").length,
    });
  } catch (error) {
    return databaseErrorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const session = await resolveRequestSession(request);
  const sessionVerified = Boolean(
    session &&
      session.emailVerified &&
      session.accountStatus !== "suspended" &&
      session.accountStatus !== "pending_verification",
  );

  let guard: Awaited<ReturnType<typeof guardPublicFormSubmission>>;
  try {
    guard = await guardPublicFormSubmission({
      request,
      formKey: "job_alert",
      body,
      submitterEmail: typeof body.email === "string" ? body.email : undefined,
      sessionVerified,
    });
  } catch (error) {
    if (isDatabasePersistenceError(error)) {
      return databaseErrorResponse(error);
    }
    throw error;
  }

  if (!guard.ok) {
    return NextResponse.json(
      { error: guard.error },
      {
        status: guard.status,
        headers: guard.retryAfterSeconds
          ? { "Retry-After": String(guard.retryAfterSeconds) }
          : undefined,
      },
    );
  }

  const locale = resolveEmailLocale(body.locale, request.headers.get("accept-language"));
  const validated = validateJobAlertInput({
    email: body.email,
    industry: body.industry,
    preferredCity: body.preferredCity,
    consentAccepted: body.consentAccepted,
    locale,
  });

  if (!validated.ok) {
    return NextResponse.json({ error: validated.error }, { status: 400 });
  }

  let saved: Awaited<ReturnType<typeof upsertJobAlertSubscription>>;
  try {
    saved = await upsertJobAlertSubscription({
      email: validated.email,
      industry: validated.industry,
      preferredCity: validated.preferredCity,
      locale: validated.locale,
    });
  } catch (error) {
    return databaseErrorResponse(error);
  }

  const origin =
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    request.nextUrl.origin ||
    "https://youthasia.in";
  const unsubscribeUrl = buildUnsubscribeUrl(origin, saved.unsubscribeToken);

  try {
    await dispatchTransactionalEmail({
      recipientEmail: saved.subscription.email,
      eventType: "JOB_ALERT_SUBSCRIPTION_CONFIRMED",
      category: "RECRUITMENT",
      targetRef: saved.subscription.id,
      recipientScope: saved.subscription.email,
      outboxSummary: `Confirmed job alert subscription for ${saved.subscription.industry}.`,
      locale: saved.subscription.locale,
      template: {
        kind: "job_alert_subscription_confirmed",
        industry: saved.subscription.industry,
        preferredCity: saved.subscription.preferredCity || undefined,
        unsubscribeUrl,
      },
    });
  } catch (err) {
    if (!isDatabasePersistenceError(err)) {
      // Confirmation email dispatch is best-effort once subscription is persisted
    }
  }

  return NextResponse.json(
    {
      subscription: saved.subscription,
      alreadySubscribed: saved.alreadySubscribed,
      unsubscribeToken: saved.unsubscribeToken,
    },
    { status: saved.alreadySubscribed ? 200 : 201 },
  );
}

export async function DELETE(request: NextRequest) {
  let token = request.nextUrl.searchParams.get("token")?.trim() ?? "";

  if (!token) {
    try {
      const body = (await request.json()) as { token?: unknown };
      if (typeof body.token === "string") {
        token = body.token.trim();
      }
    } catch {
      // Optional body; missing token handled below
    }
  }

  if (!token) {
    return NextResponse.json(
      { error: "Valid unsubscribe token is required." },
      { status: 400 },
    );
  }

  try {
    const result = await unsubscribeJobAlertByToken(token);
    if (!result.ok) {
      return NextResponse.json(
        { error: "Subscription link is invalid or already expired." },
        { status: 404 },
      );
    }
    return NextResponse.json({
      ok: true,
      subscription: result.subscription,
    });
  } catch (error) {
    return databaseErrorResponse(error);
  }
}
