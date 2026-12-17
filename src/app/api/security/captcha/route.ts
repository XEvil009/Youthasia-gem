import { NextRequest, NextResponse } from "next/server";
import {
  extractPublicClientIpKey,
  getPublicCaptchaConfig,
  recordPublicRateHit,
} from "@/lib/security/public-form-guard";

export async function GET(request: NextRequest) {
  const ipKey = extractPublicClientIpKey(request);
  const limit = await recordPublicRateHit({
    scopeKey: `pub:captcha_mint:ip:${ipKey}`,
    maxHits: 40,
  });
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many verification challenge requests. Please wait a moment." },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      },
    );
  }

  const config = getPublicCaptchaConfig();
  return NextResponse.json(config, {
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}
