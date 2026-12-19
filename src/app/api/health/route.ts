import { NextResponse } from "next/server";
import {
  isProductionStrictMode,
  validateProductionRuntimeConfig,
} from "@/lib/config/production-guard";
import {
  dbVerifyRateLimitTableReady,
  executeParameterizedSql,
  getPersistenceRuntimeStatus,
} from "@/lib/database/ycs-repository";
import { isTurnstileConfigured } from "@/lib/security/public-form-guard";

export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  const strictProduction = isProductionStrictMode();
  const runtime = await getPersistenceRuntimeStatus();
  const configCheck = validateProductionRuntimeConfig({
    hasHyperdrive: runtime.postgresMode === "hyperdrive",
  });

  if (strictProduction) {
    const dbPing = await executeParameterizedSql<{ ok: number }>(
      "SELECT 1 AS ok",
      [],
      { operation: "health_ping", throwOnError: false },
    );
    const databaseConnected = dbPing.ok && dbPing.rows.length > 0;
    const rateLimitStoreReady = databaseConnected
      ? await dbVerifyRateLimitTableReady()
      : false;
    const ready = configCheck.ok && databaseConnected && rateLimitStoreReady;

    return NextResponse.json(
      {
        status: ready ? "ok" : "degraded",
        strictProduction: true,
        ready,
        databaseConnected,
        rateLimitStoreReady,
        rateLimitStoreMode: rateLimitStoreReady ? "postgres" : "unavailable",
        configReady: configCheck.ok,
        missingKeysCount: configCheck.missingKeys.length,
        invalidSettingsCount: configCheck.invalidSettings.length,
        internationalRecruitmentEnabled: false,
      },
      { status: ready ? 200 : 503 },
    );
  }

  return NextResponse.json(
    {
      status: "ok",
      strictProduction: false,
      ready: true,
      runtime: {
        postgresMode: runtime.postgresMode,
        rateLimitStoreMode: runtime.rateLimitStoreMode,
        supabaseConfigured: runtime.supabaseConfigured,
        emailProviderReady: runtime.emailProviderReady,
        razorpayCheckoutReady: runtime.razorpayCheckoutReady,
        turnstileConfigured: isTurnstileConfigured(),
      },
      internationalRecruitmentEnabled: false,
    },
    { status: 200 },
  );
}
