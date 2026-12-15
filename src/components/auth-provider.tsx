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
  | { ok: true; user: PublicAuthUser }
  | {
      ok: false;
      error: string;
      verificationRequiredForEmail?: string;
    };

interface AuthContextValue {
  token: string | null;
  user: PublicAuthUser | null;
  systemStatus: AuthSystemStatus | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<AuthActionResult>;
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
  const [user, setUser] = useState<PublicAuthUser | null>(null);
  const [systemStatus, setSystemStatus] = useState<AuthSystemStatus | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const authFetch = useCallback(
    (input: RequestInfo | URL, init: RequestInit = {}) => {
      const headers = new Headers(init.headers);
      if (token) {
        headers.set("Authorization", `Bearer ${token}`);
      }
      return fetch(input, { ...init, headers });
    },
    [token],
  );

  const refreshSession = useCallback(async () => {
    try {
      const headers: HeadersInit = token
        ? { Authorization: `Bearer ${token}` }
        : {};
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
        setUser(null);
      }
    } catch {
      // Preserve offline/loading fallback
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    let active = true;
    const hydrate = async () => {
      try {
        const headers: HeadersInit = token
          ? { Authorization: `Bearer ${token}` }
          : {};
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
  }, [token]);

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
        };
        if (!res.ok || !data.user) {
          return {
            ok: false,
            error: data.error ?? "Sign-in failed.",
            verificationRequiredForEmail:
              data.code === "EMAIL_VERIFICATION_REQUIRED"
                ? (data.email ?? email.trim().toLowerCase())
                : undefined,
          };
        }
        setToken(data.token ?? null);
        setUser(data.user);
        return { ok: true, user: data.user };
      } catch {
        return { ok: false, error: "Network error during sign-in." };
      }
    },
    [],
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
