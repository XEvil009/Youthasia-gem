"use client";

import { useState } from "react";
import { BellIcon, CheckIcon } from "../icons";
import { useWorkspaceStore } from "../workspace-store-provider";

type NotificationTab = "unread" | "all" | "preferences";

const CATEGORY_LABELS: Record<string, string> = {
  SECURITY: "Security",
  RECRUITMENT: "Recruitment",
  EMPLOYER: "Employer",
  STAFFING: "Staffing",
  HR: "HR & Leave",
  PAYROLL_FINANCE: "Payroll & Billing",
  TRAINING: "Training",
  SUPPORT: "Support",
  SYSTEM: "System",
};

export function NotificationsCenterPanel() {
  const {
    notifications,
    unreadNotificationCount,
    notificationPreferences,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    saveNotificationPreferences,
  } = useWorkspaceStore();

  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<NotificationTab>("unread");
  const [prefSavedMsg, setPrefSavedMsg] = useState<string | null>(null);

  const visibleList =
    activeTab === "unread"
      ? notifications.filter((item) => !item.isRead)
      : notifications;

  const handleTogglePreference = async (
    key: "recruitmentUpdates" | "hrPayrollUpdates" | "billingNotices" | "trainingNotices",
    nextValue: boolean,
  ) => {
    setPrefSavedMsg(null);
    const updated = await saveNotificationPreferences({ [key]: nextValue });
    if (updated) {
      setPrefSavedMsg("Notification preferences updated.");
    }
  };

  return (
    <section
      aria-label="In-app notification center"
      className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5">
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] text-[var(--ycs-color-primary)]">
            <BellIcon className="h-4 w-4" />
          </span>
          <div>
            <p className="text-sm font-semibold text-[var(--ycs-color-primary)]">
              Notifications &amp; Operational Alerts
            </p>
            <p className="text-xs text-[var(--ycs-color-muted)]">
              <span className="font-mono-tabular font-semibold text-[var(--ycs-color-primary)]">
                {unreadNotificationCount}
              </span>{" "}
              unread ·{" "}
              <span className="font-mono-tabular">{notifications.length}</span>{" "}
              total scoped updates
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {unreadNotificationCount > 0 && (
            <button
              type="button"
              onClick={() => void markAllNotificationsAsRead()}
              className="rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ycs-color-primary)] hover:border-[var(--ycs-color-primary)] whitespace-nowrap shrink-0"
            >
              Mark all read
            </button>
          )}
          <button
            type="button"
            aria-expanded={isOpen}
            onClick={() => setIsOpen((prev) => !prev)}
            className="rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[var(--ycs-color-primary-hover)] whitespace-nowrap shrink-0"
          >
            {isOpen ? "Hide Inbox" : "Open Inbox"}
          </button>
        </div>
      </div>

      {isOpen && (
        <div className="border-t border-[var(--ycs-color-border)] px-5 py-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ycs-color-border)] pb-3">
            <div className="flex items-center gap-2">
              {(
                [
                  { id: "unread", label: `Unread (${unreadNotificationCount})` },
                  { id: "all", label: `All (${notifications.length})` },
                  { id: "preferences", label: "Preferences" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-[var(--ycs-radius-control)] px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    activeTab === tab.id
                      ? "bg-[var(--ycs-color-primary)] text-white"
                      : "border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] text-[var(--ycs-color-text)] hover:border-[var(--ycs-color-primary)]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-[var(--ycs-color-muted)]">
              Role-scoped delivery · Zero private secrets in alerts
            </p>
          </div>

          {activeTab === "preferences" ? (
            <div className="mt-4 space-y-3 text-xs">
              {prefSavedMsg && (
                <div
                  role="status"
                  className="flex items-center gap-2 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-success)]/30 bg-emerald-50 px-3 py-2 font-medium text-[var(--ycs-color-success)]"
                >
                  <CheckIcon className="h-4 w-4 shrink-0" />
                  <span>{prefSavedMsg}</span>
                </div>
              )}

              <div className="divide-y divide-[var(--ycs-color-border)] rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)]">
                <label className="flex items-center justify-between gap-4 bg-[var(--ycs-color-surface)] px-4 py-3">
                  <div>
                    <span className="block font-semibold text-[var(--ycs-color-primary)]">
                      Security &amp; Verification Alerts
                    </span>
                    <span className="text-[var(--ycs-color-muted)]">
                      Mandatory account security, session, and verification notices cannot be disabled.
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={true}
                    disabled
                    aria-label="Security and verification alerts always enabled"
                    className="h-4 w-4 accent-[var(--ycs-color-primary)]"
                  />
                </label>

                <label className="flex items-center justify-between gap-4 px-4 py-3">
                  <div>
                    <span className="block font-semibold text-[var(--ycs-color-primary)]">
                      Recruitment &amp; Hiring Mandate Updates
                    </span>
                    <span className="text-[var(--ycs-color-muted)]">
                      Application screening stages, interviews, and mandate verification alerts.
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={notificationPreferences?.recruitmentUpdates ?? true}
                    onChange={(e) =>
                      void handleTogglePreference("recruitmentUpdates", e.target.checked)
                    }
                    className="h-4 w-4 accent-[var(--ycs-color-primary)]"
                  />
                </label>

                <label className="flex items-center justify-between gap-4 px-4 py-3">
                  <div>
                    <span className="block font-semibold text-[var(--ycs-color-primary)]">
                      HR Attendance, Leave &amp; Payroll Updates
                    </span>
                    <span className="text-[var(--ycs-color-muted)]">
                      Leave request reviews, shift approvals, and verified INR payslip readiness.
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={notificationPreferences?.hrPayrollUpdates ?? true}
                    onChange={(e) =>
                      void handleTogglePreference("hrPayrollUpdates", e.target.checked)
                    }
                    className="h-4 w-4 accent-[var(--ycs-color-primary)]"
                  />
                </label>

                <label className="flex items-center justify-between gap-4 px-4 py-3">
                  <div>
                    <span className="block font-semibold text-[var(--ycs-color-primary)]">
                      GST Billing &amp; Settlement Notices
                    </span>
                    <span className="text-[var(--ycs-color-muted)]">
                      Issued tax invoices, payment acknowledgements, and overdue billing reminders.
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={notificationPreferences?.billingNotices ?? true}
                    onChange={(e) =>
                      void handleTogglePreference("billingNotices", e.target.checked)
                    }
                    className="h-4 w-4 accent-[var(--ycs-color-primary)]"
                  />
                </label>

                <label className="flex items-center justify-between gap-4 px-4 py-3">
                  <div>
                    <span className="block font-semibold text-[var(--ycs-color-primary)]">
                      Training Cohort Announcements
                    </span>
                    <span className="text-[var(--ycs-color-muted)]">
                      Seat confirmations and schedule updates for registered skill workshops.
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={notificationPreferences?.trainingNotices ?? true}
                    onChange={(e) =>
                      void handleTogglePreference("trainingNotices", e.target.checked)
                    }
                    className="h-4 w-4 accent-[var(--ycs-color-primary)]"
                  />
                </label>
              </div>
            </div>
          ) : visibleList.length === 0 ? (
            <p className="py-6 text-center text-xs text-[var(--ycs-color-muted)]">
              {activeTab === "unread"
                ? "All caught up. Switch to All to review previously acknowledged notices."
                : "No notifications logged for your workspace yet."}
            </p>
          ) : (
            <ul className="divide-y divide-[var(--ycs-color-border)] text-xs">
              {visibleList.map((item) => (
                <li
                  key={item.id}
                  className={`flex flex-wrap items-start justify-between gap-3 py-3 ${
                    item.isRead ? "opacity-75" : ""
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="font-mono-tabular font-semibold text-[var(--ycs-color-primary)]">
                        {item.relatedRef}
                      </span>
                      <span className="text-[var(--ycs-color-muted)]">
                        {CATEGORY_LABELS[item.category] ?? item.category}
                      </span>
                      <span className="font-mono-tabular text-[var(--ycs-color-muted)]">
                        {item.createdAt.slice(0, 16).replace("T", " ")}
                      </span>
                      {!item.isRead && (
                        <span className="font-semibold text-[var(--ycs-color-warning)]">
                          Unread
                        </span>
                      )}
                    </div>
                    <p className="font-semibold text-[var(--ycs-color-primary)]">
                      {item.title}
                    </p>
                    <p className="text-[var(--ycs-color-muted)]">{item.message}</p>
                  </div>

                  {!item.isRead && (
                    <button
                      type="button"
                      onClick={() => void markNotificationAsRead(item.id)}
                      className="rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-1 font-semibold text-[var(--ycs-color-primary)] hover:border-[var(--ycs-color-primary)] whitespace-nowrap shrink-0"
                    >
                      Mark read
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
