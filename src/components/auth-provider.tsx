"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type {
  AccountVerificationState,
  AuthRole,
  PublicAuthUser,
} from "@/lib/auth/session-auth";

export interface AuthSystemStatus {
  authProvider: "supabase" | "local_preview_fallback";
  supabaseConfigured: boolean;
  supabaseAdminConfigured: boolean;
  envPasscodeConfigured: boolean;
  adminClaimed: boolean;
  requiresAdminBootstrap: boolean;
}

export type AuthActionResult =
  | { ok: true; user: PublicAuthUser; usedRecoveryCode?: boolean }
  | {
      ok: false;
      error: string;
      verificationRequiredForEmail?: string;
      mfaChallengeToken?: string;
      mfaEmail?: string;
    };

interface AuthContextValue {
  token: string | null;
  user: PublicAuthUser | null;
  systemStatus: AuthSystemStatus | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<AuthActionResult>;
  verifyMfaChallenge: (
    mfaChallengeToken: string,
    code: string,
  ) => Promise<AuthActionResult>;
  requestPasswordReset: (email: string) => Promise<{
    ok: boolean;
    message?: string;
    error?: string;
  }>;
  resetPassword: (input: {
    email: string;
    code: string;
    newPassword: string;
  }) => Promise<{
    ok: boolean;
    message?: string;
    error?: string;
  }>;
  beginMfaEnrollment: () => Promise<
    | { ok: true; secretBase32: string; otpAuthUri: string; setupToken: string }
    | { ok: false; error: string }
  >;
  confirmMfaEnrollment: (
    setupToken: string,
    code: string,
  ) => Promise<
    { ok: true; recoveryCodes: string[] } | { ok: false; error: string }
  >;
  disableMfa: (
    currentPassword: string,
    code: string,
  ) => Promise<{ ok: boolean; error?: string }>;
  deleteAccount: (input: {
    currentPassword: string;
    confirmPhrase: string;
  }) => Promise<{ ok: boolean; message?: string; error?: string }>;
  register: (input: {
    email: string;
    fullName: string;
    password: string;
    accountType: "candidate" | "employer";
    organizationName?: string;
  }) => Promise<AuthActionResult>;
  bootstrapAdmin: (input: {
    email: string;
    fullName: string;
    password: string;
    bootstrapToken: string;
  }) => Promise<AuthActionResult>;
  acceptInvite: (input: {
    token: string;
    fullName: string;
    password: string;
  }) => Promise<AuthActionResult>;
  verifyEmail: (code: string, emailOverride?: string) => Promise<AuthActionResult>;
  resendVerification: (emailOverride?: string) => Promise<{
    ok: boolean;
    error?: string;
    message?: string;
  }>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
  authFetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export type { AccountVerificationState, AuthRole, PublicAuthUser };

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [mfaProof, setMfaProof] = useState<string | null>(null);
  const [user, setUser] = useState<PublicAuthUser | null>(null);
  const [systemStatus, setSystemStatus] = useState<AuthSystemStatus | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const authFetch = useCallback(
    (input: RequestInfo | URL, init: RequestInit = {}) => {
      const headers = new Headers(init.headers);
      if (token) {
        headers.set("Authorization", `Bearer ${token}`);
      }
      if (mfaProof) {
        headers.set("x-ycs-mfa-proof", mfaProof);
      }
      return fetch(input, { ...init, headers });
    },
    [token, mfaProof],
  );

  const refreshSession = useCallback(async () => {
    try {
      const headers: HeadersInit = {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(mfaProof ? { "x-ycs-mfa-proof": mfaProof } : {}),
      };
      const res = await fetch("/api/auth/session", { headers });
      if (!res.ok) return;
      const data = (await res.json()) as {
        authenticated: boolean;
        user: PublicAuthUser | null;
        systemStatus: AuthSystemStatus;
      };
      if (data.systemStatus) {
        setSystemStatus(data.systemStatus);
      }
      if (data.authenticated && data.user) {
        setUser(data.user);
      } else if (!token) {
        setUser(null);
      } else {
        setToken(null);
        setMfaProof(null);
        setUser(null);
      }
    } catch {
      // Preserve offline/loading fallback
    } finally {
      setIsLoading(false);
    }
  }, [token, mfaProof]);

  useEffect(() => {
    let active = true;
    const hydrate = async () => {
      try {
        const headers: HeadersInit = {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(mfaProof ? { "x-ycs-mfa-proof": mfaProof } : {}),
        };
        const res = await fetch("/api/auth/session", { headers });
        if (!active || !res.ok) return;
        const data = (await res.json()) as {
          authenticated: boolean;
          user: PublicAuthUser | null;
          systemStatus: AuthSystemStatus;
        };
        if (!active) return;
        if (data.systemStatus) {
          setSystemStatus(data.systemStatus);
        }
        if (data.authenticated && data.user) {
          setUser(data.user);
        } else if (!token) {
          setUser(null);
        } else {
          setToken(null);
          setMfaProof(null);
          setUser(null);
        }
      } catch {
        // Preserve offline fallback
      } finally {
        if (active) setIsLoading(false);
      }
    };
    void hydrate();
    return () => {
      active = false;
    };
  }, [token, mfaProof]);

  const login = useCallback(
    async (email: string, password: string): Promise<AuthActionResult> => {
      try {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
        const data = (await res.json()) as {
          user?: PublicAuthUser;
          token?: string | null;
          error?: string;
          code?: string;
          email?: string;
          mfaChallengeToken?: string;
        };
        if (!res.ok || !data.user) {
          return {
            ok: false,
            error: data.error ?? "Sign-in failed.",
            verificationRequiredForEmail:
              data.code === "EMAIL_VERIFICATION_REQUIRED"
                ? (data.email ?? email.trim().toLowerCase())
                : undefined,
            mfaChallengeToken:
              data.code === "MFA_REQUIRED" ? data.mfaChallengeToken : undefined,
            mfaEmail:
              data.code === "MFA_REQUIRED"
                ? (data.email ?? email.trim().toLowerCase())
                : undefined,
          };
        }
        setToken(data.token ?? null);
        setMfaProof(null);
        setUser(data.user);
        return { ok: true, user: data.user };
      } catch {
        return { ok: false, error: "Network error during sign-in." };
      }
    },
    [],
  );

  const verifyMfaChallenge = useCallback(
    async (mfaChallengeToken: string, code: string): Promise<AuthActionResult> => {
      try {
        const res = await fetch("/api/auth/mfa", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "verify_login",
            mfaChallengeToken,
            code,
          }),
        });
        const data = (await res.json()) as {
          user?: PublicAuthUser;
          token?: string | null;
          mfaProof?: string | null;
          usedRecoveryCode?: boolean;
          error?: string;
        };
        if (!res.ok || !data.user) {
          return {
            ok: false,
            error: data.error ?? "Invalid multi-factor authentication code.",
          };
        }
        setToken(data.token ?? null);
        setMfaProof(data.mfaProof ?? null);
        setUser(data.user);
        return {
          ok: true,
          user: data.user,
          usedRecoveryCode: Boolean(data.usedRecoveryCode),
        };
      } catch {
        return { ok: false, error: "Network error during MFA verification." };
      }
    },
    [],
  );

  const requestPasswordReset = useCallback(async (email: string) => {
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        return {
          ok: false,
          error: data.error ?? "Unable to send password reset code.",
        };
      }
      return {
        ok: true,
        message:
          data.message ??
          "If an active account matches this email, a 6-digit reset code has been dispatched.",
      };
    } catch {
      return { ok: false, error: "Network error requesting password reset." };
    }
  }, []);

  const resetPassword = useCallback(
    async (input: { email: string; code: string; newPassword: string }) => {
      try {
        const res = await fetch("/api/auth/reset-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          message?: string;
          error?: string;
        };
        if (!res.ok) {
          return {
            ok: false,
            error: data.error ?? "Unable to reset password.",
          };
        }
        return {
          ok: true,
          message:
            data.message ?? "Your password has been updated. Please sign in.",
        };
      } catch {
        return { ok: false, error: "Network error resetting password." };
      }
    },
    [],
  );

  const beginMfaEnrollment = useCallback(async () => {
    try {
      const res = await authFetch("/api/auth/mfa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "begin_enroll" }),
      });
      const data = (await res.json()) as {
        secretBase32?: string;
        otpAuthUri?: string;
        setupToken?: string;
        error?: string;
      };
      if (!res.ok || !data.secretBase32 || !data.otpAuthUri || !data.setupToken) {
        return {
          ok: false as const,
          error: data.error ?? "Unable to start MFA setup.",
        };
      }
      return {
        ok: true as const,
        secretBase32: data.secretBase32,
        otpAuthUri: data.otpAuthUri,
        setupToken: data.setupToken,
      };
    } catch {
      return { ok: false as const, error: "Network error initializing MFA setup." };
    }
  }, [authFetch]);

  const confirmMfaEnrollment = useCallback(
    async (setupToken: string, code: string) => {
      try {
        const res = await authFetch("/api/auth/mfa", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "confirm_enroll", setupToken, code }),
        });
        const data = (await res.json()) as {
          user?: PublicAuthUser;
          token?: string | null;
          mfaProof?: string | null;
          recoveryCodes?: string[];
          error?: string;
        };
        if (!res.ok || !data.user || !data.recoveryCodes) {
          return {
            ok: false as const,
            error: data.error ?? "Unable to confirm authenticator code.",
          };
        }
        if (data.token !== undefined) setToken(data.token);
        if (data.mfaProof) setMfaProof(data.mfaProof);
        setUser(data.user);
        return {
          ok: true as const,
          recoveryCodes: data.recoveryCodes,
        };
      } catch {
        return { ok: false as const, error: "Network error activating MFA." };
      }
    },
    [authFetch],
  );

  const disableMfa = useCallback(
    async (currentPassword: string, code: string) => {
      try {
        const res = await authFetch("/api/auth/mfa", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "disable", currentPassword, code }),
        });
        const data = (await res.json()) as {
          user?: PublicAuthUser;
          token?: string | null;
          error?: string;
        };
        if (!res.ok || !data.user) {
          return { ok: false, error: data.error ?? "Unable to disable MFA." };
        }
        if (data.token !== undefined) setToken(data.token);
        setMfaProof(null);
        setUser(data.user);
        return { ok: true };
      } catch {
        return { ok: false, error: "Network error updating MFA settings." };
      }
    },
    [authFetch],
  );

  const deleteAccount = useCallback(
    async (input: { currentPassword: string; confirmPhrase: string }) => {
      try {
        const res = await authFetch("/api/auth/account", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          message?: string;
          error?: string;
        };
        if (!res.ok || !data.ok) {
          return {
            ok: false,
            error: data.error ?? "Unable to complete account deletion.",
          };
        }
        if (typeof window !== "undefined") {
          try {
            window.localStorage.removeItem("ycs_candidate_bookmarks_v1");
            window.localStorage.removeItem("ycs_candidate_profile_v1");
          } catch {
            // Ignore browser storage restrictions
          }
        }
        setToken(null);
        setMfaProof(null);
        setUser(null);
        return {
          ok: true,
          message:
            data.message ??
            "Your account and personal records have been erased.",
        };
      } catch {
        return { ok: false, error: "Network error deleting account." };
      }
    },
    [authFetch],
  );

  const register = useCallback(
    async (input: {
      email: string;
      fullName: string;
      password: string;
      accountType: "candidate" | "employer";
      organizationName?: string;
    }): Promise<AuthActionResult> => {
      try {
        const res = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        const data = (await res.json()) as {
          user?: PublicAuthUser;
          token?: string | null;
          error?: string;
        };
        if (!res.ok || !data.user) {
          return { ok: false, error: data.error ?? "Registration failed." };
        }
        setToken(data.token ?? null);
        setMfaProof(null);
        setUser(data.user);
        return {
          ok: true,
          user: data.user,
        };
      } catch {
        return { ok: false, error: "Network error during registration." };
      }
    },
    [],
  );

  const bootstrapAdmin = useCallback(
    async (input: {
      email: string;
      fullName: string;
      password: string;
      bootstrapToken: string;
    }): Promise<AuthActionResult> => {
      try {
        const res = await fetch("/api/auth/bootstrap-admin", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        const data = (await res.json()) as {
          user?: PublicAuthUser;
          token?: string | null;
          error?: string;
        };
        if (!res.ok || !data.user) {
          return {
            ok: false,
            error: data.error ?? "Unable to claim administrator access.",
          };
        }
        setToken(data.token ?? null);
        setMfaProof(null);
        setUser(data.user);
        setSystemStatus((prev) =>
          prev
            ? { ...prev, adminClaimed: true, requiresAdminBootstrap: false }
            : prev,
        );
        return { ok: true, user: data.user };
      } catch {
        return {
          ok: false,
          error: "Network error while claiming administrator access.",
        };
      }
    },
    [],
  );

  const acceptInvite = useCallback(
    async (input: {
      token: string;
      fullName: string;
      password: string;
    }): Promise<AuthActionResult> => {
      try {
        const res = await fetch("/api/auth/accept-invite", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        const data = (await res.json()) as {
          user?: PublicAuthUser;
          token?: string | null;
          error?: string;
        };
        if (!res.ok || !data.user) {
          return {
            ok: false,
            error: data.error ?? "Unable to accept staff invitation.",
          };
        }
        setToken(data.token ?? null);
        setMfaProof(null);
        setUser(data.user);
        return { ok: true, user: data.user };
      } catch {
        return { ok: false, error: "Network error redeeming invitation." };
      }
    },
    [],
  );

  const verifyEmail = useCallback(
    async (code: string, emailOverride?: string): Promise<AuthActionResult> => {
      try {
        const res = await authFetch("/api/auth/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            code,
            email: emailOverride ?? user?.email,
          }),
        });
        const data = (await res.json()) as {
          user?: PublicAuthUser;
          token?: string | null;
          error?: string;
        };
        if (!res.ok || !data.user) {
          return {
            ok: false,
            error: data.error ?? "Verification code was not accepted.",
          };
        }
        setToken(data.token ?? null);
        setUser(data.user);
        return { ok: true, user: data.user };
      } catch {
        return { ok: false, error: "Network error verifying email." };
      }
    },
    [authFetch, user],
  );

  const resendVerification = useCallback(
    async (emailOverride?: string) => {
      try {
        const res = await authFetch("/api/auth/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "resend",
            email: emailOverride ?? user?.email,
          }),
        });
        const data = (await res.json()) as {
          sent?: boolean;
          email?: string;
          error?: string;
        };
        if (!res.ok || !data.sent) {
          return {
            ok: false,
            error: data.error ?? "Unable to resend verification email.",
          };
        }
        return {
          ok: true,
          message: `A fresh verification code was sent to ${data.email ?? "your email"}.`,
        };
      } catch {
        return { ok: false, error: "Network error sending verification email." };
      }
    },
    [authFetch, user],
  );

  const logout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Clear client state regardless
    }
    setToken(null);
    setMfaProof(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        systemStatus,
        isLoading,
        login,
        verifyMfaChallenge,
        requestPasswordReset,
        resetPassword,
        beginMfaEnrollment,
        confirmMfaEnrollment,
        disableMfa,
        deleteAccount,
        register,
        bootstrapAdmin,
        acceptInvite,
        verifyEmail,
        resendVerification,
        logout,
        refreshSession,
        authFetch,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
