"use client";

export const GMP_QUOTA_EVENT = "gmp-quota-exceeded";

let quotaInterceptorsInstalled = false;

export function dispatchMapsQuotaExceeded(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(GMP_QUOTA_EVENT));
}

export function isMapsQuotaError(error: unknown): boolean {
  if (!error) return false;

  if (typeof error === "object") {
    const record = error as Record<string, unknown>;
    const status = record.status ?? record.code;
    if (
      status === 429 ||
      status === "RESOURCE_EXHAUSTED" ||
      status === "OVER_QUERY_LIMIT" ||
      status === "QuotaExceededError" ||
      status === "OverQuotaMapError"
    ) {
      return true;
    }

    const nestedError = record.error;
    if (nestedError && typeof nestedError === "object") {
      const nestedRecord = nestedError as Record<string, unknown>;
      if (
        nestedRecord.status === "RESOURCE_EXHAUSTED" ||
        nestedRecord.code === 429
      ) {
        return true;
      }
    }
  }

  const message =
    error instanceof Error
      ? `${error.name} ${error.message}`
      : typeof error === "string"
        ? error
        : JSON.stringify(error);

  return (
    message.includes("RESOURCE_EXHAUSTED") ||
    message.includes("OVER_QUERY_LIMIT") ||
    message.includes("OverQuotaMapError") ||
    message.includes("QuotaExceededError") ||
    /\b429\b/.test(message)
  );
}

export function handleMapsApiError(error: unknown): boolean {
  if (isMapsQuotaError(error)) {
    dispatchMapsQuotaExceeded();
    return true;
  }
  return false;
}

export function installMapsQuotaInterceptors(): void {
  if (typeof window === "undefined" || quotaInterceptorsInstalled) return;
  quotaInterceptorsInstalled = true;

  const globalWindow = window as Window & { gm_authFailure?: () => void };
  const previousAuthFailure = globalWindow.gm_authFailure;
  globalWindow.gm_authFailure = () => {
    if (typeof previousAuthFailure === "function") {
      previousAuthFailure();
    }
    dispatchMapsQuotaExceeded();
  };

  const originalConsoleError = console.error;
  console.error = (...args: unknown[]) => {
    originalConsoleError.apply(console, args);
    const joined = args
      .map((item) => {
        if (item instanceof Error) return `${item.name} ${item.message}`;
        return String(item);
      })
      .join(" ");

    if (
      joined.includes("OverQuotaMapError") ||
      joined.includes("QuotaExceededError")
    ) {
      dispatchMapsQuotaExceeded();
    }
  };
}
