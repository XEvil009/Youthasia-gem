import { NextRequest, NextResponse } from "next/server";
import {
  ProductionConfigurationError,
  productionMisconfiguredResponse,
} from "@/lib/config/production-guard";
import {
  databaseErrorResponse,
  isDatabasePersistenceError,
} from "@/lib/database/ycs-repository";
import {
  extractPublicClientIpKey,
  getPublicCaptchaConfig,
  recordPublicRateHit,
} from "@/lib/security/public-form-guard";

export async function GET(request: NextRequest) {
  const ipKey = extractPublicClientIpKey(request);

  try {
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
  } catch (error) {
    if (error instanceof ProductionConfigurationError) {
      return productionMisconfiguredResponse(error);
    }
    if (isDatabasePersistenceError(error)) {
      return databaseErrorResponse(error);
    }
    throw error;
  }
}
