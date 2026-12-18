import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

export interface RazorpayOrderCreationResult {
  ok: true;
  razorpayOrderId: string;
  amountPaise: number;
  currency: "INR";
  receipt: string;
  mode: "live_api" | "sandbox_preview";
  checkoutKeyId: string | null;
}

export async function createRazorpayGatewayOrder(input: {
  invoiceNumber: string;
  amountPaise: number;
}): Promise<RazorpayOrderCreationResult | { ok: false; error: string }> {
  if (!Number.isInteger(input.amountPaise) || input.amountPaise <= 0) {
    return { ok: false, error: "Authoritative invoice amount in paise must be positive." };
  }

  const receipt = input.invoiceNumber.replace(/[^a-zA-Z0-9/_-]/g, "").slice(0, 40);
  const keyId = process.env.RAZORPAY_KEY_ID?.trim() ?? "";
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() ?? "";

  if (keyId && keySecret) {
    try {
      const credentials = Buffer.from(`${keyId}:${keySecret}`, "utf8").toString("base64");
      const res = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: {
          Authorization: `Basic ${credentials}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: input.amountPaise,
          currency: "INR",
          receipt,
          payment_capture: 1,
        }),
      });

      if (!res.ok) {
        return {
          ok: false,
          error: "Razorpay gateway rejected the INR order request.",
        };
      }

      const data = (await res.json()) as { id?: string };
      if (!data.id) {
        return {
          ok: false,
          error: "Razorpay order response did not include an order identifier.",
        };
      }

      return {
        ok: true,
        razorpayOrderId: data.id,
        amountPaise: input.amountPaise,
        currency: "INR",
        receipt,
        mode: "live_api",
        checkoutKeyId: keyId,
      };
    } catch {
      return {
        ok: false,
        error: "Unable to reach Razorpay Orders API.",
      };
    }
  }

  if (
    process.env.YCS_STRICT_PRODUCTION?.trim().toLowerCase() === "true" ||
    (process.env.NODE_ENV === "production" &&
      process.env.NEXT_PHASE !== "phase-production-build" &&
      !process.env.VITEST)
  ) {
    return {
      ok: false,
      error:
        "Razorpay live API credentials (RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET) are required in production.",
    };
  }

  return {
    ok: true,
    razorpayOrderId: `order_ycs_preview_${Date.now()}`,
    amountPaise: input.amountPaise,
    currency: "INR",
    receipt,
    mode: "sandbox_preview",
    checkoutKeyId: null,
  };
}

export function verifyRazorpayWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  secretOverride?: string,
):
  | { verified: true }
  | { verified: false; reason: "missing_secret" | "missing_signature" | "invalid_signature" } {
  const secret = (secretOverride ?? process.env.RAZORPAY_WEBHOOK_SECRET ?? "").trim();
  if (!secret) {
    return { verified: false, reason: "missing_secret" };
  }

  const provided = signatureHeader?.trim().toLowerCase() ?? "";
  if (!provided) {
    return { verified: false, reason: "missing_signature" };
  }

  const expectedHex = createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
  const expectedBuf = Buffer.from(expectedHex, "utf8");
  const providedBuf = Buffer.from(provided, "utf8");

  if (
    expectedBuf.length !== providedBuf.length ||
    !timingSafeEqual(expectedBuf, providedBuf)
  ) {
    return { verified: false, reason: "invalid_signature" };
  }

  return { verified: true };
}
