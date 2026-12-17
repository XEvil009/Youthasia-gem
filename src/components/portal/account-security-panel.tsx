"use client";

import { useState, type FormEvent } from "react";
import { useAuth } from "@/components/auth-provider";
import { CheckIcon, LockIcon } from "@/components/icons";

export function AccountSecurityPanel() {
  const {
    user,
    beginMfaEnrollment,
    confirmMfaEnrollment,
    disableMfa,
    deleteAccount,
  } = useAuth();

  // MFA enrollment state
  const [mfaSetup, setMfaSetup] = useState<{
    secretBase32: string;
    otpAuthUri: string;
    setupToken: string;
  } | null>(null);
  const [enrollCode, setEnrollCode] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [mfaStatusMsg, setMfaStatusMsg] = useState<string | null>(null);
  const [mfaErrorMsg, setMfaErrorMsg] = useState<string | null>(null);
  const [mfaBusy, setMfaBusy] = useState(false);

  // MFA disable form state
  const [disablePassword, setDisablePassword] = useState("");
  const [disableCode, setDisableCode] = useState("");

  // DPDP erasure state
  const [deletePassword, setDeletePassword] = useState("");
  const [confirmPhrase, setConfirmPhrase] = useState("");
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  if (!user) return null;

  const isPrivileged = user.role === "admin" || user.role === "staff";

  const handleStartMfa = async () => {
    setMfaErrorMsg(null);
    setMfaStatusMsg(null);
    setRecoveryCodes(null);
    setMfaBusy(true);
    const res = await beginMfaEnrollment();
    setMfaBusy(false);
    if (!res.ok) {
      setMfaErrorMsg(res.error);
      return;
    }
    setMfaSetup({
      secretBase32: res.secretBase32,
      otpAuthUri: res.otpAuthUri,
      setupToken: res.setupToken,
    });
  };

  const handleConfirmMfa = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!mfaSetup) return;
    setMfaErrorMsg(null);
    setMfaStatusMsg(null);
    setMfaBusy(true);
    const res = await confirmMfaEnrollment(mfaSetup.setupToken, enrollCode);
    setMfaBusy(false);
    if (!res.ok) {
      setMfaErrorMsg(res.error);
      return;
    }
    setMfaSetup(null);
    setEnrollCode("");
    setRecoveryCodes(res.recoveryCodes);
    setMfaStatusMsg(
      "Two-factor authentication is active. Save your single-use backup recovery codes below.",
    );
  };

  const handleDisableMfa = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setMfaErrorMsg(null);
    setMfaStatusMsg(null);
    setMfaBusy(true);
    const res = await disableMfa(disablePassword, disableCode);
    setMfaBusy(false);
    if (!res.ok) {
      setMfaErrorMsg(res.error ?? "Unable to disable MFA.");
      return;
    }
    setDisablePassword("");
    setDisableCode("");
    setRecoveryCodes(null);
    setMfaStatusMsg("Two-factor authentication has been turned off.");
  };

  const handleDeleteAccount = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setDeleteError(null);
    setDeleteBusy(true);
    const res = await deleteAccount({
      currentPassword: deletePassword,
      confirmPhrase,
    });
    setDeleteBusy(false);
    if (!res.ok) {
      setDeleteError(res.error ?? "Unable to delete account.");
    }
  };

  return (
    <div className="space-y-6">
      {isPrivileged && (
        <section className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--ycs-color-border)] pb-4">
            <div className="flex items-start gap-3">
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] text-[var(--ycs-color-accent)]">
                <LockIcon className="h-4 w-4" />
              </div>
              <div>
                <h2 className="font-display text-xl font-semibold text-[var(--ycs-color-primary)]">
                  Two-Factor Authentication (TOTP MFA)
                </h2>
                <p className="mt-1 text-xs text-[var(--ycs-color-muted)]">
                  Protects internal YCS staff and administrator sessions with a 6-digit authenticator code and single-use backup codes.
                </p>
              </div>
            </div>
            <span
              className={`rounded-[var(--ycs-radius-control)] px-3 py-1 text-xs font-semibold ${
                user.mfaEnabled
                  ? "bg-emerald-50 text-[var(--ycs-color-success)]"
                  : "bg-amber-50 text-[var(--ycs-color-warning)]"
              }`}
            >
              {user.mfaEnabled ? "MFA Active" : "MFA Not Configured"}
            </span>
          </div>

          {mfaStatusMsg && (
            <div
              role="status"
              className="mt-4 flex items-center gap-2 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-success)]/30 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-[var(--ycs-color-success)]"
            >
              <CheckIcon className="h-4 w-4 shrink-0" />
              <span>{mfaStatusMsg}</span>
            </div>
          )}

          {mfaErrorMsg && (
            <div
              role="alert"
              className="mt-4 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-danger)]/30 bg-red-50 px-4 py-2.5 text-xs text-[var(--ycs-color-danger)]"
            >
              {mfaErrorMsg}
            </div>
          )}

          {recoveryCodes && recoveryCodes.length > 0 && (
            <div className="mt-4 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-warning)]/40 bg-amber-50/70 p-4 text-xs">
              <p className="font-semibold text-[var(--ycs-color-primary)]">
                Single-Use Backup Recovery Codes (shown once)
              </p>
              <p className="mt-1 text-[11px] text-[var(--ycs-color-muted)]">
                Store these codes offline in a secure password manager. Each code works once if you lose your authenticator device.
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {recoveryCodes.map((code) => (
                  <code
                    key={code}
                    className="rounded border border-[var(--ycs-color-border)] bg-white px-2.5 py-1.5 text-center font-mono-tabular text-xs font-semibold text-[var(--ycs-color-primary)]"
                  >
                    {code}
                  </code>
                ))}
              </div>
            </div>
          )}

          {!user.mfaEnabled && !mfaSetup && (
            <div className="mt-4">
              <button
                type="button"
                disabled={mfaBusy}
                onClick={() => void handleStartMfa()}
                className="rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--ycs-color-primary-hover)] disabled:opacity-60"
              >
                {mfaBusy ? "Generating setup key..." : "Set Up Authenticator App"}
              </button>
            </div>
          )}

          {mfaSetup && (
            <form onSubmit={handleConfirmMfa} className="mt-5 space-y-4 text-xs">
              <div className="rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] p-4">
                <p className="font-semibold text-[var(--ycs-color-primary)]">
                  Step 1: Add this account in Google Authenticator, Authy, or 1Password
                </p>
                <p className="mt-2 text-[11px] text-[var(--ycs-color-muted)]">
                  Setup Key (Base32):
                </p>
                <code className="mt-1 block break-all rounded border border-[var(--ycs-color-border)] bg-white px-3 py-2 font-mono-tabular text-xs font-semibold text-[var(--ycs-color-primary)]">
                  {mfaSetup.secretBase32}
                </code>
                <p className="mt-2 text-[11px] text-[var(--ycs-color-muted)]">
                  OTPAuth URI:
                </p>
                <code className="mt-1 block break-all rounded border border-[var(--ycs-color-border)] bg-white px-3 py-2 font-mono-tabular text-[11px] text-[var(--ycs-color-text)]">
                  {mfaSetup.otpAuthUri}
                </code>
              </div>

              <div className="flex flex-wrap items-end gap-3">
                <div>
                  <label
                    htmlFor="mfa-enroll-code"
                    className="block font-semibold text-[var(--ycs-color-primary)]"
                  >
                    Step 2: Enter 6-digit code from app
                  </label>
                  <input
                    id="mfa-enroll-code"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={enrollCode}
                    onChange={(e) => setEnrollCode(e.target.value)}
                    placeholder="123456"
                    className="mt-1.5 w-40 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-2 font-mono-tabular text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={mfaBusy}
                  className="rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--ycs-color-primary-hover)] disabled:opacity-60"
                >
                  {mfaBusy ? "Verifying..." : "Enable MFA"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMfaSetup(null);
                    setEnrollCode("");
                  }}
                  className="rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-white px-4 py-2 text-xs font-semibold text-[var(--ycs-color-primary)]"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {user.mfaEnabled && (
            <form
              onSubmit={handleDisableMfa}
              className="mt-5 grid gap-3 border-t border-[var(--ycs-color-border)] pt-5 text-xs sm:grid-cols-3 sm:items-end"
            >
              <div>
                <label
                  htmlFor="mfa-disable-pass"
                  className="block font-semibold text-[var(--ycs-color-primary)]"
                >
                  Current password
                </label>
                <input
                  id="mfa-disable-pass"
                  type="password"
                  required
                  value={disablePassword}
                  onChange={(e) => setDisablePassword(e.target.value)}
                  className="mt-1.5 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="mfa-disable-code"
                  className="block font-semibold text-[var(--ycs-color-primary)]"
                >
                  Authenticator or recovery code
                </label>
                <input
                  id="mfa-disable-code"
                  type="text"
                  required
                  value={disableCode}
                  onChange={(e) => setDisableCode(e.target.value)}
                  placeholder="6-digit or backup code"
                  className="mt-1.5 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-2 font-mono-tabular text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={mfaBusy}
                className="rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-danger)]/50 bg-white px-4 py-2 text-xs font-semibold text-[var(--ycs-color-danger)] hover:bg-red-50 disabled:opacity-60"
              >
                {mfaBusy ? "Updating..." : "Disable Two-Factor Auth"}
              </button>
            </form>
          )}
        </section>
      )}

      {/* India DPDP Right to Erasure Section */}
      <section className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-danger)]/35 bg-white p-6">
        <div className="border-b border-[var(--ycs-color-border)] pb-4">
          <p className="text-xs font-semibold tracking-wider text-[var(--ycs-color-danger)] uppercase">
            India Digital Personal Data Protection (DPDP) Rights
          </p>
          <h2 className="mt-1 font-display text-xl font-semibold text-[var(--ycs-color-primary)]">
            Permanent Account &amp; Personal Data Erasure
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[var(--ycs-color-muted)]">
            Deleting your account permanently removes your credentials, uploaded CV/identity documents, notification history, and contact preferences, and anonymizes your personal identifiers across historical enquiries, applications, and support records. Statutory GST billing totals remain anonymized strictly for tax audit compliance.
          </p>
        </div>

        {deleteError && (
          <div
            role="alert"
            className="mt-4 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-danger)]/30 bg-red-50 px-4 py-2.5 text-xs text-[var(--ycs-color-danger)]"
          >
            {deleteError}
          </div>
        )}

        <form onSubmit={handleDeleteAccount} className="mt-5 grid gap-4 text-xs sm:grid-cols-2">
          <div>
            <label
              htmlFor="dpdp-delete-pass"
              className="block font-semibold text-[var(--ycs-color-primary)]"
            >
              Confirm current password
            </label>
            <input
              id="dpdp-delete-pass"
              type="password"
              required
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
              placeholder="Enter password"
              className="mt-1.5 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label
              htmlFor="dpdp-delete-phrase"
              className="block font-semibold text-[var(--ycs-color-primary)]"
            >
              Type &ldquo;DELETE MY ACCOUNT&rdquo; to confirm
            </label>
            <input
              id="dpdp-delete-phrase"
              type="text"
              required
              value={confirmPhrase}
              onChange={(e) => setConfirmPhrase(e.target.value)}
              placeholder="DELETE MY ACCOUNT"
              className="mt-1.5 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3.5 py-2 font-mono-tabular text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={deleteBusy || confirmPhrase.trim() !== "DELETE MY ACCOUNT"}
              className="rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-danger)] px-5 py-2.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
            >
              {deleteBusy
                ? "Erasing personal records..."
                : "Permanently Delete Account & Erase Personal Data"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
