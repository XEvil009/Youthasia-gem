export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME === "edge") {
    return;
  }

  const {
    assertProductionStartupConfig,
    isProductionStrictMode,
  } = await import("@/lib/config/production-guard");

  if (!isProductionStrictMode()) {
    return;
  }

  let hasHyperdrive = false;
  try {
    const cf = await import("@opennextjs/cloudflare");
    const ctx = cf.getCloudflareContext() as {
      env?: { HYPERDRIVE_PRIVATE?: { connectionString?: string } };
    };
    hasHyperdrive = Boolean(
      ctx?.env?.HYPERDRIVE_PRIVATE?.connectionString?.trim(),
    );
  } catch {
    hasHyperdrive = false;
  }

  assertProductionStartupConfig({ hasHyperdrive });
}
