import { NextRequest, NextResponse } from "next/server";
import {
  hasAllowedRole,
  requireVerifiedSession,
  type SessionPayload,
} from "@/lib/auth/session-auth";
import {
  databaseErrorResponse,
  hydrateDomainsFromPostgres,
  syncMutationBundleToPostgres,
} from "@/lib/database/ycs-repository";
import {
  captureWorkspaceSnapshot,
  getNotificationPreferences,
  listOutboxEvents,
  listScopedNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  restoreWorkspaceSnapshot,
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
    organizationId: session.organizationId,
    organizationName: session.organizationName,
    ...(session.memberships ? { organizationMemberships: session.memberships } : {}),
  };
}

export async function GET(request: NextRequest) {
  const auth = await requireVerifiedSession(request);
  if (!auth.ok) return auth.response;
  const { session } = auth;

  const isPrivileged = hasAllowedRole(session, ["staff", "admin"]);

  try {
    await hydrateDomainsFromPostgres(
      isPrivileged
        ? ["notifications", "notification_prefs", "outbox"]
        : session.role === "employer"
          ? ["notifications", "notification_prefs", "organizations"]
          : ["notifications", "notification_prefs"],
    );
  } catch (error) {
    return databaseErrorResponse(error);
  }

  const scope = toSessionScope(session);
  const notifications = listScopedNotifications(scope);
  const unreadCount = notifications.filter((item) => !item.isRead).length;
  const preferences = getNotificationPreferences(session.email);

  if (isPrivileged) {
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

    try {
      await hydrateDomainsFromPostgres(
        session.role === "employer" ? ["notifications", "organizations"] : ["notifications"],
      );
    } catch (error) {
      return databaseErrorResponse(error);
    }

    const snapshot = captureWorkspaceSnapshot(["notifications"]);
    const updated = markNotificationRead(scope, id);
    if (!updated) {
      return NextResponse.json(
        { error: "Notification not found for your account." },
        { status: 404 },
      );
    }

    try {
      await syncMutationBundleToPostgres({ notifications: [updated] });
    } catch (error) {
      restoreWorkspaceSnapshot(snapshot);
      return databaseErrorResponse(error);
    }

    const notifications = listScopedNotifications(scope);
    return NextResponse.json({
      notification: updated,
      unreadCount: notifications.filter((item) => !item.isRead).length,
    });
  }

  if (body.action === "mark_all_read") {
    try {
      await hydrateDomainsFromPostgres(
        session.role === "employer" ? ["notifications", "organizations"] : ["notifications"],
      );
    } catch (error) {
      return databaseErrorResponse(error);
    }

    const snapshot = captureWorkspaceSnapshot(["notifications"]);
    const updatedCount = markAllNotificationsRead(scope);

    try {
      await syncMutationBundleToPostgres({
        notifications: listScopedNotifications(scope),
      });
    } catch (error) {
      restoreWorkspaceSnapshot(snapshot);
      return databaseErrorResponse(error);
    }

    return NextResponse.json({
      updatedCount,
      unreadCount: 0,
    });
  }

  if (body.action === "update_preferences") {
    try {
      await hydrateDomainsFromPostgres(["notification_prefs"]);
    } catch (error) {
      return databaseErrorResponse(error);
    }

    const snapshot = captureWorkspaceSnapshot(["notificationPrefs"]);
    const prefsInput = body.preferences && typeof body.preferences === "object" ? body.preferences : {};
    const preferences = updateNotificationPreferences(session.email, prefsInput);

    try {
      await syncMutationBundleToPostgres({ notificationPrefs: preferences });
    } catch (error) {
      restoreWorkspaceSnapshot(snapshot);
      return databaseErrorResponse(error);
    }

    return NextResponse.json({ preferences });
  }

  return NextResponse.json(
    { error: "Unsupported notification action." },
    { status: 400 },
  );
}
