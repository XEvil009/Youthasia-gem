export interface SecurityHeaderEntry {
  key: string;
  value: string;
}

export function buildContentSecurityPolicy(isProduction: boolean): string {
  const directives = [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    ...(isProduction ? ["frame-ancestors 'none'"] : []),
    "form-action 'self'",
    `script-src 'self' 'unsafe-inline'${isProduction ? "" : " 'unsafe-eval'"} https://challenges.cloudflare.com https://checkout.razorpay.com https://maps.googleapis.com`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' data: https://fonts.gstatic.com",
    "img-src 'self' data: blob: https://*.supabase.co https://maps.googleapis.com https://maps.gstatic.com https://*.ggpht.com https://*.googleusercontent.com https://checkout.razorpay.com",
    "media-src 'none'",
    "worker-src 'self' blob:",
    "connect-src 'self' https://challenges.cloudflare.com https://*.supabase.co https://api.razorpay.com https://lumberjack.razorpay.com https://maps.googleapis.com",
    "frame-src 'self' https://challenges.cloudflare.com https://api.razorpay.com https://checkout.razorpay.com",
    ...(isProduction ? ["upgrade-insecure-requests"] : []),
  ];
  return directives.join("; ");
}

export function getSecurityHeaders(
  isProduction = process.env.NODE_ENV === "production",
): readonly SecurityHeaderEntry[] {
  return [
    {
      key: "Content-Security-Policy",
      value: buildContentSecurityPolicy(isProduction),
    },
    ...(isProduction
      ? [
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains; preload",
          },
          { key: "X-Frame-Options", value: "DENY" },
        ]
      : []),
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    {
      key: "Permissions-Policy",
      value:
        'camera=(), microphone=(), geolocation=(self), payment=(self "https://checkout.razorpay.com")',
    },
    {
      key: "Cross-Origin-Opener-Policy",
      value: "same-origin-allow-popups",
    },
  ];
}

export const CONTENT_SECURITY_POLICY = buildContentSecurityPolicy(
  process.env.NODE_ENV === "production",
);

export const YCS_SECURITY_HEADERS: readonly SecurityHeaderEntry[] =
  getSecurityHeaders(process.env.NODE_ENV === "production");

export function applySecurityHeaders(headers: Headers): void {
  for (const entry of getSecurityHeaders()) {
    if (!headers.has(entry.key)) {
      headers.set(entry.key, entry.value);
    }
  }
}
