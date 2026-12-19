"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useAuth } from "./auth-provider";

export interface PublicCaptchaFields {
  captchaToken: string;
  captchaAnswer: string;
  websiteUrl: string;
  ready: boolean;
}

interface CaptchaChallengeResponse {
  mode: "turnstile" | "challenge";
  siteKey?: string;
  challengeToken?: string;
  prompt?: string;
  error?: string;
}

interface TurnstileApi {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string;
      callback: (token: string) => void;
      "expired-callback"?: () => void;
      "error-callback"?: (errorCode?: string) => boolean | void;
      theme?: "light" | "dark" | "auto";
    },
  ) => string;
  reset: (widgetId?: string) => void;
  remove: (widgetId: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

export function PublicFormCaptcha({
  refreshSignal = 0,
  onChange,
}: {
  refreshSignal?: number;
  onChange: (fields: PublicCaptchaFields) => void;
}) {
  const { user } = useAuth();
  const inputId = useId();
  const honeypotId = useId();
  const turnstileContainerRef = useRef<HTMLDivElement | null>(null);
  const turnstileWidgetIdRef = useRef<string | null>(null);

  const isVerifiedSession = Boolean(
    user &&
      user.emailVerified &&
      user.accountStatus !== "suspended" &&
      user.accountStatus !== "pending_verification",
  );

  const [mode, setMode] = useState<
    "loading" | "turnstile" | "challenge" | "unavailable" | "verified_session"
  >(isVerifiedSession ? "verified_session" : "loading");
  const [siteKey, setSiteKey] = useState("");
  const [challengeToken, setChallengeToken] = useState("");
  const [prompt, setPrompt] = useState("");
  const [captchaAnswer, setCaptchaAnswer] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [loadError, setLoadError] = useState<string | null>(null);

  const onChangeRef = useRef(onChange);
  const websiteUrlRef = useRef("");

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const emitChange = useCallback(
    (next: Partial<PublicCaptchaFields>) => {
      const tokenVal = next.captchaToken ?? (mode === "turnstile" ? turnstileToken : challengeToken);
      const ansVal = next.captchaAnswer ?? captchaAnswer;
      const trapVal = next.websiteUrl ?? websiteUrl;
      const ready =
        isVerifiedSession ||
        (mode === "turnstile"
          ? tokenVal.trim().length > 0
          : mode === "challenge" && tokenVal.trim().length > 0 && ansVal.trim().length > 0);
      onChangeRef.current({
        captchaToken: tokenVal,
        captchaAnswer: ansVal,
        websiteUrl: trapVal,
        ready: next.ready ?? ready,
      });
    },
    [captchaAnswer, challengeToken, isVerifiedSession, mode, turnstileToken, websiteUrl],
  );

  const loadChallenge = useCallback(async () => {
    if (isVerifiedSession) {
      setMode("verified_session");
      onChangeRef.current({
        captchaToken: "",
        captchaAnswer: "",
        websiteUrl: websiteUrlRef.current,
        ready: true,
      });
      return;
    }

    setLoadError(null);
    setCaptchaAnswer("");
    setTurnstileToken("");

    if (mode === "turnstile" && window.turnstile && turnstileWidgetIdRef.current) {
      try {
        window.turnstile.reset(turnstileWidgetIdRef.current);
        onChangeRef.current({
          captchaToken: "",
          captchaAnswer: "",
          websiteUrl: websiteUrlRef.current,
          ready: false,
        });
        return;
      } catch {
        // Fall through to reload challenge config cleanly
      }
    }

    try {
      const res = await fetch("/api/security/captcha", { cache: "no-store" });
      const data = (await res.json()) as CaptchaChallengeResponse;
      if (!res.ok) {
        setLoadError(data.error ?? "Unable to load security verification.");
        setMode("unavailable");
        onChangeRef.current({
          captchaToken: "",
          captchaAnswer: "",
          websiteUrl: websiteUrlRef.current,
          ready: false,
        });
        return;
      }
      if (data.mode === "turnstile" && data.siteKey) {
        setMode("turnstile");
        setSiteKey(data.siteKey);
        setChallengeToken("");
        onChangeRef.current({
          captchaToken: "",
          captchaAnswer: "",
          websiteUrl: websiteUrlRef.current,
          ready: false,
        });
      } else {
        setMode("challenge");
        setSiteKey("");
        setChallengeToken(data.challengeToken ?? "");
        setPrompt(data.prompt ?? "Human verification check");
        onChangeRef.current({
          captchaToken: data.challengeToken ?? "",
          captchaAnswer: "",
          websiteUrl: websiteUrlRef.current,
          ready: false,
        });
      }
    } catch {
      setLoadError("Unable to reach verification service. Click Refresh.");
      setMode("unavailable");
      onChangeRef.current({
        captchaToken: "",
        captchaAnswer: "",
        websiteUrl: websiteUrlRef.current,
        ready: false,
      });
    }
  }, [isVerifiedSession, mode]);

  useEffect(() => {
    let active = true;
    const run = async () => {
      if (isVerifiedSession) {
        await Promise.resolve();
        if (!active) return;
        setMode("verified_session");
        onChangeRef.current({
          captchaToken: "",
          captchaAnswer: "",
          websiteUrl: websiteUrlRef.current,
          ready: true,
        });
        return;
      }

      try {
        const res = await fetch("/api/security/captcha", { cache: "no-store" });
        const data = (await res.json()) as CaptchaChallengeResponse;
        if (!active) return;
        setLoadError(null);
        setCaptchaAnswer("");
        setTurnstileToken("");
        if (!res.ok) {
          setLoadError(data.error ?? "Unable to load security verification.");
          setMode("unavailable");
          onChangeRef.current({
            captchaToken: "",
            captchaAnswer: "",
            websiteUrl: websiteUrlRef.current,
            ready: false,
          });
          return;
        }
        if (data.mode === "turnstile" && data.siteKey) {
          setMode("turnstile");
          setSiteKey(data.siteKey);
          setChallengeToken("");
          onChangeRef.current({
            captchaToken: "",
            captchaAnswer: "",
            websiteUrl: websiteUrlRef.current,
            ready: false,
          });
        } else {
          setMode("challenge");
          setSiteKey("");
          setChallengeToken(data.challengeToken ?? "");
          setPrompt(data.prompt ?? "Human verification check");
          onChangeRef.current({
            captchaToken: data.challengeToken ?? "",
            captchaAnswer: "",
            websiteUrl: websiteUrlRef.current,
            ready: false,
          });
        }
      } catch {
        if (!active) return;
        setLoadError("Unable to reach verification service. Click Refresh.");
        setMode("unavailable");
        onChangeRef.current({
          captchaToken: "",
          captchaAnswer: "",
          websiteUrl: websiteUrlRef.current,
          ready: false,
        });
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, [isVerifiedSession, refreshSignal]);

  useEffect(() => {
    if (mode !== "turnstile" || !siteKey || !turnstileContainerRef.current) {
      return;
    }

    let cancelled = false;
    const renderWidget = () => {
      if (cancelled || !turnstileContainerRef.current || !window.turnstile) return;
      if (turnstileWidgetIdRef.current) {
        try {
          window.turnstile.remove(turnstileWidgetIdRef.current);
        } catch {
          // Ignore stale widget cleanup
        }
      }
      turnstileWidgetIdRef.current = window.turnstile.render(turnstileContainerRef.current, {
        sitekey: siteKey,
        theme: "light",
        callback: (token: string) => {
          setLoadError(null);
          setTurnstileToken(token);
          onChangeRef.current({
            captchaToken: token,
            captchaAnswer: "",
            websiteUrl: websiteUrlRef.current,
            ready: token.trim().length > 0,
          });
        },
        "expired-callback": () => {
          setTurnstileToken("");
          onChangeRef.current({
            captchaToken: "",
            captchaAnswer: "",
            websiteUrl: websiteUrlRef.current,
            ready: false,
          });
        },
        "error-callback": (errorCode?: string) => {
          setTurnstileToken("");
          if (errorCode === "110200") {
            const host =
              typeof window !== "undefined" ? window.location.hostname : "this domain";
            setLoadError(
              `Security verification is not authorized for "${host}". Add this hostname under Cloudflare Turnstile Hostname Management (error 110200).`,
            );
          } else {
            setLoadError(
              `Security verification failed to load${errorCode ? ` (error ${errorCode})` : ""}. Click Refresh check to try again.`,
            );
          }
          onChangeRef.current({
            captchaToken: "",
            captchaAnswer: "",
            websiteUrl: websiteUrlRef.current,
            ready: false,
          });
          return true;
        },
      });
    };

    if (window.turnstile) {
      renderWidget();
      return () => {
        cancelled = true;
      };
    }

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[data-ycs-turnstile="true"]',
    );
    if (existingScript) {
      existingScript.addEventListener("load", renderWidget);
      return () => {
        cancelled = true;
        existingScript.removeEventListener("load", renderWidget);
      };
    }

    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.defer = true;
    script.dataset.ycsTurnstile = "true";
    script.addEventListener("load", renderWidget);
    document.head.appendChild(script);

    return () => {
      cancelled = true;
      script.removeEventListener("load", renderWidget);
    };
  }, [mode, siteKey]);

  return (
    <div className="space-y-2">
      {/* Hidden anti-bot honeypot field */}
      <div className="sr-only" aria-hidden="true">
        <label htmlFor={honeypotId}>Leave company website empty</label>
        <input
          id={honeypotId}
          name="websiteUrl"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={websiteUrl}
          onChange={(e) => {
            const val = e.target.value;
            websiteUrlRef.current = val;
            setWebsiteUrl(val);
            emitChange({ websiteUrl: val });
          }}
        />
      </div>

      {isVerifiedSession ? null : (
        <div className="rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-semibold tracking-wider text-[var(--ycs-color-primary)] uppercase">
              Spam &amp; Bot Protection
            </span>
            <button
              type="button"
              onClick={() => void loadChallenge()}
              className="text-[11px] font-semibold text-[var(--ycs-color-primary)] underline underline-offset-4"
            >
              Refresh check
            </button>
          </div>

          {loadError && (
            <p className="mt-1.5 text-xs text-[var(--ycs-color-danger)]">{loadError}</p>
          )}

          {mode === "loading" && (
            <p className="mt-2 text-xs text-[var(--ycs-color-muted)]">
              Loading verification check...
            </p>
          )}

          {mode === "turnstile" && (
            <div ref={turnstileContainerRef} className="mt-2.5 min-h-[65px]" />
          )}

          {mode === "challenge" && (
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <label
                htmlFor={inputId}
                className="text-xs font-medium text-[var(--ycs-color-text)]"
              >
                {prompt || "Human verification check"}
              </label>
              <input
                id={inputId}
                type="text"
                inputMode="numeric"
                required
                value={captchaAnswer}
                onChange={(e) => {
                  const val = e.target.value;
                  setCaptchaAnswer(val);
                  emitChange({ captchaAnswer: val, captchaToken: challengeToken });
                }}
                placeholder="Answer"
                className="w-24 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-white px-2.5 py-1.5 font-mono-tabular text-xs text-[var(--ycs-color-text)] focus:border-[var(--ycs-color-primary)] focus:outline-none"
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
