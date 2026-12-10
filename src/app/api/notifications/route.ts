import { NextRequest, NextResponse } from "next/server";
import {
  hasAllowedRole,
  requireVerifiedSession,
  type SessionPayload,
} from "@/lib/auth/session-auth";
import {
  hydrateStoreFromPostgres,
  syncNotificationPrefsToPostgres,
  syncNotificationsToPostgres,
} from "@/lib/database/ycs-repository";
import {
  getNotificationPreferences,
  listOutboxEvents,
  listScopedNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  updateNotificationPreferences,
} from "@/modules/platform/store";
import type { SearchSessionScope } from "@/modules/platform/types";

function toSessionScope(session: SessionPayload): SearchSessionScope {
  return {
    userId: session.sub,
    email: session.email,
    role: session.role,
    accountStatus: session.accountStatus,
    emailVerified: session.emailVerified,
    organizationName: session.organizationName,
  };
}

export async function GET(request: NextRequest) {
  await hydrateStoreFromPostgres();

  const auth = await requireVerifiedSession(request);
  if (!auth.ok) return auth.response;
  const { session } = auth;

  const scope = toSessionScope(session);
  const notifications = listScopedNotifications(scope);
  const unreadCount = notifications.filter((item) => !item.isRead).length;
  const preferences = getNotificationPreferences(session.email);

  if (hasAllowedRole(session, ["staff", "admin"])) {
    return NextResponse.json({
      notifications,
      unreadCount,
      preferences,
      outboxEvents: listOutboxEvents(),
    });
  }

  return NextResponse.json({
    notifications,
    unreadCount,
    preferences,
  });
}

export async function PATCH(request: NextRequest) {
  await hydrateStoreFromPostgres();

  const auth = await requireVerifiedSession(request);
  if (!auth.ok) return auth.response;
  const { session } = auth;

  let body: {
    action?: unknown;
    notificationId?: unknown;
    preferences?: {
      recruitmentUpdates?: unknown;
      hrPayrollUpdates?: unknown;
      billingNotices?: unknown;
      trainingNotices?: unknown;
    };
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const scope = toSessionScope(session);

  if (body.action === "mark_read") {
    const id = typeof body.notificationId === "string" ? body.notificationId.trim() : "";
    if (!id) {
      return NextResponse.json(
        { error: "Valid notification id is required." },
        { status: 400 },
      );
    }
    const updated = markNotificationRead(scope, id);
    if (!updated) {
      return NextResponse.json(
        { error: "Notification not found for your account." },
        { status: 404 },
      );
    }
    await syncNotificationsToPostgres([updated]);
    const notifications = listScopedNotifications(scope);
    return NextResponse.json({
      notification: updated,
      unreadCount: notifications.filter((item) => !item.isRead).length,
    });
  }

  if (body.action === "mark_all_read") {
    const updatedCount = markAllNotificationsRead(scope);
    await syncNotificationsToPostgres(listScopedNotifications(scope));
    return NextResponse.json({
      updatedCount,
      unreadCount: 0,
    });
  }

  if (body.action === "update_preferences") {
    const prefsInput = body.preferences && typeof body.preferences === "object" ? body.preferences : {};
    const preferences = updateNotificationPreferences(session.email, prefsInput);
    await syncNotificationPrefsToPostgres(preferences);
    return NextResponse.json({ preferences });
  }

  return NextResponse.json(
    { error: "Unsupported notification action." },
    { status: 400 },
  );
}
