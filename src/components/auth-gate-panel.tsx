"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";
import { useAuth } from "./auth-provider";
import { CheckIcon, LockIcon } from "./icons";

type AuthTab =
  | "login"
  | "forgot-password"
  | "register"
  | "claim-admin"
  | "accept-invite";

function AuthGatePanelInner({
  redirectOnSuccess = false,
}: {
  redirectOnSuccess?: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const inviteParam = searchParams.get("invite") ?? "";
  const tabParam = searchParams.get("tab") ?? "";

  const {
    systemStatus,
    login,
    verifyMfaChallenge,
    requestPasswordReset,
    resetPassword,
    register,
    bootstrapAdmin,
    acceptInvite,
    verifyEmail,
    resendVerification,
  } = useAuth();

  const [tab, setTab] = useState<AuthTab>(
    inviteParam
      ? "accept-invite"
      : tabParam === "reset"
        ? "forgot-password"
        : "login",
  );
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [pendingOtpEmail, setPendingOtpEmail] = useState<string | null>(null);
  const [pendingOtpCode, setPendingOtpCode] = useState("");

  // Sign In & MFA step-2 state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [mfaChallengeToken, setMfaChallengeToken] = useState<string | null>(null);
  const [mfaEmail, setMfaEmail] = useState<string>("");
  const [mfaCode, setMfaCode] = useState("");

  // Forgot Password state
  const [resetEmail, setResetEmail] = useState("");
  const [resetRequested, setResetRequested] = useState(false);
  const [resetCode, setResetCode] = useState("");
  const [resetNewPassword, setResetNewPassword] = useState("");

  // Registration form
  const [regType, setRegType] = useState<"candidate" | "employer">("candidate");
  const [regName, setRegName] = useState("");
  const [regOrg, setRegOrg] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");

  // First-Run Admin Claim form
  const [adminName, setAdminName] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [adminBootstrapToken, setAdminBootstrapToken] = useState("");

  // Staff Invite form
  const [inviteToken, setInviteToken] = useState(inviteParam);
  const [staffName, setStaffName] = useState("");
  const [staffPassword, setStaffPassword] = useState("");

  const handleSuccessRedirect = () => {
    if (redirectOnSuccess) {
      router.push("/portal");
    }
  };

  const handleLogin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    setPendingOtpEmail(null);
    setSubmitting(true);
    const res = await login(loginEmail, loginPassword);
    setSubmitting(false);
    if (!res.ok) {
      if (res.mfaChallengeToken) {
        setMfaChallengeToken(res.mfaChallengeToken);
        setMfaEmail(res.mfaEmail ?? loginEmail.trim().toLowerCase());
        setMfaCode("");
        setStatusMsg("Password verified. Enter your authenticator or recovery code.");
        return;
      }
      setErrorMsg(res.error);
      if (res.verificationRequiredForEmail) {
        setPendingOtpEmail(res.verificationRequiredForEmail);
      }
      return;
    }
    setStatusMsg(`Signed in cleanly as ${res.user.fullName}.`);
    handleSuccessRedirect();
  };

  const handleMfaVerify = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!mfaChallengeToken) return;
    setErrorMsg(null);
    setStatusMsg(null);
    setSubmitting(true);
    const res = await verifyMfaChallenge(mfaChallengeToken, mfaCode);
    setSubmitting(false);
    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }
    setMfaChallengeToken(null);
    setMfaCode("");
    setStatusMsg(
      res.usedRecoveryCode
        ? `Signed in with single-use backup code as ${res.user.fullName}.`
        : `Two-factor authentication verified. Signed in as ${res.user.fullName}.`,
    );
    handleSuccessRedirect();
  };

  const handleRequestReset = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    setSubmitting(true);
    const res = await requestPasswordReset(resetEmail);
    setSubmitting(false);
    if (!res.ok) {
      setErrorMsg(res.error ?? "Unable to request password reset.");
      return;
    }
    setResetRequested(true);
    setStatusMsg(
      res.message ??
        "If an active account matches this email, a 6-digit reset code has been sent.",
    );
  };

  const handleCompleteReset = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    setSubmitting(true);
    const res = await resetPassword({
      email: resetEmail,
      code: resetCode,
      newPassword: resetNewPassword,
    });
    setSubmitting(false);
    if (!res.ok) {
      setErrorMsg(res.error ?? "Unable to update password.");
      return;
    }
    setResetCode("");
    setResetNewPassword("");
    setResetRequested(false);
    setLoginEmail(resetEmail);
    setTab("login");
    setStatusMsg(
      res.message ?? "Password updated cleanly. Sign in with your new credentials.",
    );
  };

  const handlePendingOtpVerify = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!pendingOtpEmail) return;
    setErrorMsg(null);
    setStatusMsg(null);
    setSubmitting(true);
    const res = await verifyEmail(pendingOtpCode, pendingOtpEmail);
    setSubmitting(false);
    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }
    setPendingOtpEmail(null);
    setPendingOtpCode("");
    setStatusMsg(`Email verified for ${res.user.email}. Opening workspace.`);
    handleSuccessRedirect();
  };

  const handlePendingOtpResend = async () => {
    if (!pendingOtpEmail) return;
    setErrorMsg(null);
    setStatusMsg(null);
    const res = await resendVerification(pendingOtpEmail);
    if (!res.ok) {
      setErrorMsg(res.error ?? "Unable to resend verification email.");
      return;
    }
    setStatusMsg(res.message ?? `Verification email resent to ${pendingOtpEmail}.`);
  };

  const handleRegister = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    setPendingOtpEmail(null);
    setSubmitting(true);
    const res = await register({
      email: regEmail,
      fullName: regName,
      password: regPassword,
      accountType: regType,
      organizationName: regType === "employer" ? regOrg : undefined,
    });
    setSubmitting(false);
    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }
    setStatusMsg(`Account created (${res.user.role}). Opening your workspace.`);
    handleSuccessRedirect();
  };

  const handleClaimAdmin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    setSubmitting(true);
    const res = await bootstrapAdmin({
      email: adminEmail,
      fullName: adminName,
      password: adminPassword,
      bootstrapToken: adminBootstrapToken,
    });
    setSubmitting(false);
    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }
    setStatusMsg("Initial administrator access claimed.");
    handleSuccessRedirect();
  };

  const handleAcceptInvite = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    setSubmitting(true);
    const res = await acceptInvite({
      token: inviteToken,
      fullName: staffName,
      password: staffPassword,
    });
    setSubmitting(false);
    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }
    setStatusMsg("Staff coordinator account activated.");
    handleSuccessRedirect();
  };

  const tabs: { id: AuthTab; label: string; visible: boolean }[] = [
    { id: "login", label: "Sign In", visible: true },
    { id: "register", label: "Create Account", visible: true },
    { id: "forgot-password", label: "Reset Password", visible: true },
    {
      id: "claim-admin",
      label: "First-Run Admin Setup",
      visible: Boolean(systemStatus?.requiresAdminBootstrap),
    },
    { id: "accept-invite", label: "Staff Invite", visible: true },
  ];

  return (
    <div className="mx-auto max-w-2xl rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-6 sm:p-8">
      <div className="flex items-start gap-3 border-b border-[var(--ycs-color-border)] pb-5">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] text-[var(--ycs-color-accent)]">
          <LockIcon className="h-5 w-5" />
        </div>
        <div>
          <p className="text-xs font-semibold tracking-wider text-[var(--ycs-color-warning)] uppercase">
            {systemStatus?.supabaseConfigured ? "Supabase Auth Gate" : "Verified Session Gate"}
          </p>
          <h1 className="mt-1 font-display text-2xl font-semibold text-[var(--ycs-color-primary)] sm:text-3xl">
            YCS Portal Authentication
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-[var(--ycs-color-muted)]">
            Candidate, Employer, Staff, and Governance data is protected behind verified sessions, role isolation, and multi-factor authentication.
          </p>
        </div>
      </div>

      {/* Mode Tabs */}
      <div
        role="tablist"
        aria-label="Authentication methods"
        className="mt-5 flex flex-wrap gap-1.5 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] p-1"
      >
        {tabs
          .filter((t) => t.visible)
          .map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              onClick={() => {
                setTab(item.id);
                setErrorMsg(null);
                setStatusMsg(null);
                setPendingOtpEmail(null);
                setMfaChallengeToken(null);
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === item.id
                  ? "bg-[var(--ycs-color-primary)] text-white"
                  : "text-[var(--ycs-color-muted)] hover:text-[var(--ycs-color-primary)]"
              }`}
            >
              {item.label}
            </button>
          ))}
      </div>

      {systemStatus?.requiresAdminBootstrap && tab !== "claim-admin" && (
        <div className="mt-4 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-warning)]/30 bg-amber-50/70 px-4 py-3 text-xs text-[var(--ycs-color-primary)]">
          No administrator credential is set yet. Select{" "}
          <button
            type="button"
            onClick={() => setTab("claim-admin")}
            className="font-semibold underline underline-offset-4"
          >
            First-Run Admin Setup
          </button>{" "}
          to claim initial governance access.
        </div>
      )}

      {statusMsg && (
        <div
          role="status"
          className="mt-4 flex items-center gap-2 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-success)]/30 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-[var(--ycs-color-success)]"
        >
          <CheckIcon className="h-4 w-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="mt-4 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-danger)]/30 bg-red-50 px-4 py-2.5 text-xs text-[var(--ycs-color-danger)]"
        >
          {errorMsg}
        </div>
      )}

      {pendingOtpEmail && (
        <form
          onSubmit={handlePendingOtpVerify}
          className="mt-4 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-warning)]/40 bg-amber-50/80 p-4 text-xs"
        >
          <p className="font-semibold text-[var(--ycs-color-primary)]">
            Confirm {pendingOtpEmail} with your 6-digit code
          </p>
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <input
              aria-label="6-digit verification code"
              type="text"
              inputMode="numeric"
              maxLength={6}
              required
              value={pendingOtpCode}
              onChange={(e) => setPendingOtpCode(e.target.value)}
              placeholder="6-digit code"
              className="w-32 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-white px-3 py-1.5 font-mono-tabular text-xs"
            />
            <button
              type="submit"
              disabled={submitting}
              className="rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-3.5 py-1.5 font-semibold text-white"
            >
              Verify Email
            </button>
            <button
              type="button"
              onClick={() => void handlePendingOtpResend()}
              className="rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-white px-3.5 py-1.5 font-semibold text-[var(--ycs-color-primary)]"
            >
              Resend Code
            </button>
          </div>
        </form>
      )}

      {/* TAB 1: SIGN IN (+ MFA Step 2) */}
      {tab === "login" && !mfaChallengeToken && (
        <form onSubmit={handleLogin} className="mt-6 space-y-4 text-xs">
          <div>
            <label
              htmlFor="auth-login-email"
              className="block font-semibold text-[var(--ycs-color-primary)]"
            >
              Work or registered email
            </label>
            <input
              id="auth-login-email"
              type="email"
              required
              autoComplete="email"
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              placeholder="name@company.in"
              className="mt-1.5 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="auth-login-pass"
                className="block font-semibold text-[var(--ycs-color-primary)]"
              >
                Password
              </label>
              <button
                type="button"
                onClick={() => {
                  setResetEmail(loginEmail);
                  setErrorMsg(null);
                  setStatusMsg(null);
                  setTab("forgot-password");
                }}
                className="text-[11px] font-semibold text-[var(--ycs-color-primary)] underline underline-offset-4 hover:opacity-80"
              >
                Forgot password?
              </button>
            </div>
            <input
              id="auth-login-pass"
              type="password"
              required
              autoComplete="current-password"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="mt-1.5 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3.5 py-2.5 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--ycs-color-primary-hover)] disabled:opacity-60"
          >
            {submitting ? "Verifying session..." : "Sign In to Workspace"}
          </button>
        </form>
      )}

      {tab === "login" && mfaChallengeToken && (
        <form onSubmit={handleMfaVerify} className="mt-6 space-y-4 text-xs">
          <div className="rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] p-4">
            <p className="font-semibold text-[var(--ycs-color-primary)]">
              Two-Factor Authentication Required
            </p>
            <p className="mt-1 text-[11px] text-[var(--ycs-color-muted)]">
              Enter the 6-digit code from your authenticator app or a single-use recovery code for{" "}
              <span className="font-semibold text-[var(--ycs-color-primary)]">
                {mfaEmail}
              </span>
              .
            </p>
          </div>
          <div>
            <label
              htmlFor="auth-mfa-code"
              className="block font-semibold text-[var(--ycs-color-primary)]"
            >
              Authenticator code or backup recovery code
            </label>
            <input
              id="auth-mfa-code"
              type="text"
              required
              autoComplete="one-time-code"
              value={mfaCode}
              onChange={(e) => setMfaCode(e.target.value)}
              placeholder="e.g. 482910 or AB12-CD34"
              className="mt-1.5 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3.5 py-2.5 font-mono-tabular text-sm"
            />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--ycs-color-primary-hover)] disabled:opacity-60"
            >
              {submitting ? "Verifying MFA..." : "Verify & Open Workspace"}
            </button>
            <button
              type="button"
              onClick={() => {
                setMfaChallengeToken(null);
                setMfaCode("");
                setErrorMsg(null);
                setStatusMsg(null);
              }}
              className="rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-white px-4 py-2.5 text-xs font-semibold text-[var(--ycs-color-primary)]"
            >
              Back
            </button>
          </div>
        </form>
      )}

      {/* TAB: FORGOT / RESET PASSWORD */}
      {tab === "forgot-password" && (
        <div className="mt-6 space-y-5 text-xs">
          <form onSubmit={handleRequestReset} className="space-y-4">
            <p className="text-[var(--ycs-color-muted)]">
              Enter your registered email address to receive a time-limited 6-digit password reset code.
            </p>
            <div>
              <label
                htmlFor="auth-reset-email"
                className="block font-semibold text-[var(--ycs-color-primary)]"
              >
                Registered email address
              </label>
              <input
                id="auth-reset-email"
                type="email"
                required
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                placeholder="name@example.org"
                className="mt-1.5 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3.5 py-2.5 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-primary)] bg-white px-4 py-2 text-xs font-semibold text-[var(--ycs-color-primary)] hover:bg-[var(--ycs-color-surface)] disabled:opacity-60"
            >
              {submitting ? "Sending reset code..." : "Send 6-Digit Reset Code"}
            </button>
          </form>

          {(resetRequested || resetEmail.trim().length > 0) && (
            <form
              onSubmit={handleCompleteReset}
              className="space-y-4 border-t border-[var(--ycs-color-border)] pt-5"
            >
              <p className="font-semibold text-[var(--ycs-color-primary)]">
                Enter your 6-digit reset code and new password
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="auth-reset-code"
                    className="block font-semibold text-[var(--ycs-color-primary)]"
                  >
                    6-digit security code
                  </label>
                  <input
                    id="auth-reset-code"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={resetCode}
                    onChange={(e) => setResetCode(e.target.value)}
                    placeholder="123456"
                    className="mt-1.5 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3.5 py-2 font-mono-tabular text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="auth-reset-pass"
                    className="block font-semibold text-[var(--ycs-color-primary)]"
                  >
                    New password (min 8 chars)
                  </label>
                  <input
                    id="auth-reset-pass"
                    type="password"
                    minLength={8}
                    required
                    value={resetNewPassword}
                    onChange={(e) => setResetNewPassword(e.target.value)}
                    placeholder="New strong password"
                    className="mt-1.5 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3.5 py-2 text-sm"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--ycs-color-primary-hover)] disabled:opacity-60"
              >
                {submitting ? "Updating password..." : "Reset Password & Return to Sign In"}
              </button>
            </form>
          )}
        </div>
      )}

      {/* TAB 2: PUBLIC SELF-REGISTRATION */}
      {tab === "register" && (
        <form onSubmit={handleRegister} className="mt-6 space-y-4 text-xs">
          <div>
            <span className="block font-semibold text-[var(--ycs-color-primary)]">
              Account type
            </span>
            <div className="mt-2 grid grid-cols-2 gap-3">
              {(["candidate", "employer"] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setRegType(type)}
                  className={`rounded-[var(--ycs-radius-control)] border px-3.5 py-2.5 text-left transition-colors ${
                    regType === type
                      ? "border-[var(--ycs-color-primary)] bg-[var(--ycs-color-primary)]/5 text-[var(--ycs-color-primary)]"
                      : "border-[var(--ycs-color-border)] bg-white text-[var(--ycs-color-muted)]"
                  }`}
                >
                  <span className="block text-xs font-semibold capitalize">
                    {type} Account
                  </span>
                  <span className="mt-0.5 block text-[11px]">
                    {type === "candidate"
                      ? "Track applications & interviews"
                      : "Mandates & hiring approvals (reviewed by YCS)"}
                  </span>
                </button>
              ))}
            </div>
            <p className="mt-2 text-[11px] text-[var(--ycs-color-muted)]">
              Internal Staff accounts cannot be publicly registered and require an administrator invitation.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="auth-reg-name"
                className="block font-semibold text-[var(--ycs-color-primary)]"
              >
                Full name
              </label>
              <input
                id="auth-reg-name"
                type="text"
                required
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                placeholder="Authorized full name"
                className="mt-1.5 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label
                htmlFor="auth-reg-email"
                className="block font-semibold text-[var(--ycs-color-primary)]"
              >
                Email address
              </label>
              <input
                id="auth-reg-email"
                type="email"
                required
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                placeholder="name@example.org"
                className="mt-1.5 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          {regType === "employer" && (
            <div>
              <label
                htmlFor="auth-reg-org"
                className="block font-semibold text-[var(--ycs-color-primary)]"
              >
                Registered organization / company name
              </label>
              <input
                id="auth-reg-org"
                type="text"
                required
                value={regOrg}
                onChange={(e) => setRegOrg(e.target.value)}
                placeholder="e.g. Bengal Precision Components"
                className="mt-1.5 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3.5 py-2 text-sm"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="auth-reg-pass"
              className="block font-semibold text-[var(--ycs-color-primary)]"
            >
              Create password (minimum 8 characters)
            </label>
            <input
              id="auth-reg-pass"
              type="password"
              required
              minLength={8}
              value={regPassword}
              onChange={(e) => setRegPassword(e.target.value)}
              className="mt-1.5 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3.5 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--ycs-color-primary-hover)] disabled:opacity-60"
          >
            {submitting
              ? "Creating account..."
              : `Register ${regType === "employer" ? "Employer" : "Candidate"} Account`}
          </button>
        </form>
      )}

      {/* TAB 3: ONE-TIME FIRST-RUN ADMIN SETUP */}
      {tab === "claim-admin" && systemStatus?.requiresAdminBootstrap && (
        <form onSubmit={handleClaimAdmin} className="mt-6 space-y-4 text-xs">
          <p className="rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3.5 py-2.5 leading-relaxed text-[var(--ycs-color-muted)]">
            Claiming the initial administrator credential locks one-time setup permanently for this running instance.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="auth-adm-name"
                className="block font-semibold text-[var(--ycs-color-primary)]"
              >
                Administrator name
              </label>
              <input
                id="auth-adm-name"
                type="text"
                required
                value={adminName}
                onChange={(e) => setAdminName(e.target.value)}
                placeholder="Managing Partner"
                className="mt-1.5 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label
                htmlFor="auth-adm-email"
                className="block font-semibold text-[var(--ycs-color-primary)]"
              >
                Administrator email
              </label>
              <input
                id="auth-adm-email"
                type="email"
                required
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                placeholder="admin@youthasiaconsultancy.com"
                className="mt-1.5 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3.5 py-2 text-sm"
              />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="auth-adm-pass"
                className="block font-semibold text-[var(--ycs-color-primary)]"
              >
                Administrator password (minimum 8 characters)
              </label>
              <input
                id="auth-adm-pass"
                type="password"
                required
                minLength={8}
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                className="mt-1.5 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label
                htmlFor="auth-adm-token"
                className="block font-semibold text-[var(--ycs-color-primary)]"
              >
                Server bootstrap token
              </label>
              <input
                id="auth-adm-token"
                type="password"
                required
                value={adminBootstrapToken}
                onChange={(e) => setAdminBootstrapToken(e.target.value)}
                placeholder="Matches YCS_ADMIN_BOOTSTRAP_TOKEN"
                className="mt-1.5 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3.5 py-2 text-sm"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--ycs-color-primary-hover)] disabled:opacity-60"
          >
            {submitting
              ? "Claiming governance access..."
              : "Claim Initial Administrator Account"}
          </button>
        </form>
      )}

      {/* TAB 4: INVITE-ONLY STAFF ACCEPTANCE */}
      {tab === "accept-invite" && (
        <form onSubmit={handleAcceptInvite} className="mt-6 space-y-4 text-xs">
          <p className="text-[var(--ycs-color-muted)]">
            Redeem a single-use Staff Coordinator invitation issued from YCS Admin Governance.
          </p>
          <div>
            <label
              htmlFor="auth-inv-token"
              className="block font-semibold text-[var(--ycs-color-primary)]"
            >
              Staff invitation token
            </label>
            <input
              id="auth-inv-token"
              type="text"
              required
              value={inviteToken}
              onChange={(e) => setInviteToken(e.target.value)}
              placeholder="Paste single-use invitation token"
              className="mt-1.5 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3.5 py-2 font-mono-tabular text-xs"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="auth-inv-name"
                className="block font-semibold text-[var(--ycs-color-primary)]"
              >
                Coordinator full name
              </label>
              <input
                id="auth-inv-name"
                type="text"
                required
                value={staffName}
                onChange={(e) => setStaffName(e.target.value)}
                placeholder="Full name"
                className="mt-1.5 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label
                htmlFor="auth-inv-pass"
                className="block font-semibold text-[var(--ycs-color-primary)]"
              >
                Staff password (min 8 chars)
              </label>
              <input
                id="auth-inv-pass"
                type="password"
                required
                minLength={8}
                value={staffPassword}
                onChange={(e) => setStaffPassword(e.target.value)}
                className="mt-1.5 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3.5 py-2 text-sm"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--ycs-color-primary-hover)] disabled:opacity-60"
          >
            {submitting
              ? "Activating staff coordinator..."
              : "Accept Staff Invitation"}
          </button>
        </form>
      )}
    </div>
  );
}

export function AuthGatePanel({
  redirectOnSuccess = false,
}: {
  redirectOnSuccess?: boolean;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-2xl h-80 animate-pulse rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white" />
      }
    >
      <AuthGatePanelInner redirectOnSuccess={redirectOnSuccess} />
    </Suspense>
  );
}
