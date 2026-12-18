import { NextRequest, NextResponse } from "next/server";
import {
  hasAllowedRole,
  requireVerifiedSession,
  type SessionPayload,
} from "@/lib/auth/session-auth";
import {
  dbGetNotificationPreferencesForEmail,
  dbListOutboxEvents,
  dbListScopedNotifications,
  dbMarkAllScopedNotificationsRead,
  dbMarkScopedNotificationRead,
} from "@/lib/database/scoped-queries";
import {
  databaseErrorResponse,
  isDatabaseConfigured,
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
import type {
  NotificationPreferenceRecord,
  SearchSessionScope,
} from "@/modules/platform/types";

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
  const scope = toSessionScope(session);

  try {
    if (await isDatabaseConfigured()) {
      const [notifRes, prefRes, outboxRes] = await Promise.all([
        dbListScopedNotifications(scope),
        dbGetNotificationPreferencesForEmail(session.email),
        isPrivileged ? dbListOutboxEvents() : Promise.resolve(null),
      ]);
      const unreadCount = notifRes.notifications.filter((item) => !item.isRead).length;
      if (isPrivileged) {
        return NextResponse.json({
          notifications: notifRes.notifications,
          unreadCount,
          preferences: prefRes.preferences,
          outboxEvents: outboxRes?.outboxEvents ?? [],
        });
      }
      return NextResponse.json({
        notifications: notifRes.notifications,
        unreadCount,
        preferences: prefRes.preferences,
      });
    }
  } catch (error) {
    return databaseErrorResponse(error);
  }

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

  let dbConfigured = false;
  try {
    dbConfigured = await isDatabaseConfigured();
  } catch (error) {
    return databaseErrorResponse(error);
  }

  if (body.action === "mark_read") {
    const id = typeof body.notificationId === "string" ? body.notificationId.trim() : "";
    if (!id) {
      return NextResponse.json(
        { error: "Valid notification id is required." },
        { status: 400 },
      );
    }

    if (dbConfigured) {
      try {
        const res = await dbMarkScopedNotificationRead(scope, id);
        if (!res.notification) {
          return NextResponse.json(
            { error: "Notification not found for your account." },
            { status: 404 },
          );
        }
        const listRes = await dbListScopedNotifications(scope);
        return NextResponse.json({
          notification: res.notification,
          unreadCount: listRes.notifications.filter((item) => !item.isRead).length,
        });
      } catch (error) {
        return databaseErrorResponse(error);
      }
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
    if (dbConfigured) {
      try {
        const res = await dbMarkAllScopedNotificationsRead(scope);
        return NextResponse.json({
          updatedCount: res.updatedCount,
          unreadCount: 0,
        });
      } catch (error) {
        return databaseErrorResponse(error);
      }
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
    const prefsInput =
      body.preferences && typeof body.preferences === "object" ? body.preferences : {};

    if (dbConfigured) {
      let preferences: NotificationPreferenceRecord;
      try {
        const { preferences: current } = await dbGetNotificationPreferencesForEmail(
          session.email,
        );
        preferences = {
          email: current.email,
          securityAlerts: true,
          recruitmentUpdates:
            typeof prefsInput.recruitmentUpdates === "boolean"
              ? prefsInput.recruitmentUpdates
              : current.recruitmentUpdates,
          hrPayrollUpdates:
            typeof prefsInput.hrPayrollUpdates === "boolean"
              ? prefsInput.hrPayrollUpdates
              : current.hrPayrollUpdates,
          billingNotices:
            typeof prefsInput.billingNotices === "boolean"
              ? prefsInput.billingNotices
              : current.billingNotices,
          trainingNotices:
            typeof prefsInput.trainingNotices === "boolean"
              ? prefsInput.trainingNotices
              : current.trainingNotices,
          updatedAt: new Date().toISOString(),
        };
        await syncMutationBundleToPostgres({ notificationPrefs: preferences });
      } catch (error) {
        return databaseErrorResponse(error);
      }
      return NextResponse.json({ preferences });
    }

    const snapshot = captureWorkspaceSnapshot(["notificationPrefs"]);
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
