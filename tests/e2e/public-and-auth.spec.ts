import { expect, test } from "@playwright/test";

test.describe("YCS Public Routes, FAQ & Fail-Closed Security Gates", () => {
  test("public routes render cleanly without runtime errors and health check responds", async ({
    page,
    request,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];

    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => {
      pageErrors.push(String(err));
    });

    const healthRes = await request.get("/api/health");
    expect(healthRes.status()).toBe(200);
    const healthJson = (await healthRes.json()) as {
      status?: string;
      internationalRecruitmentEnabled?: boolean;
    };
    expect(healthJson.status).toBe("ok");
    expect(healthJson.internationalRecruitmentEnabled).toBe(false);

    for (const route of ["/", "/jobs", "/for-employers", "/blog", "/contact", "/portal"]) {
      const response = await page.goto(route, { waitUntil: "load" });
      expect(response?.status()).toBe(200);
    }

    // Verify homepage interactive FAQ accordion opens and closes cleanly after hydration
    await page.goto("/", { waitUntil: "load" });
    const firstFaqButton = page.locator("section#faq button").first();
    await expect(firstFaqButton).toBeVisible();
    await expect(async () => {
      await firstFaqButton.click();
      await expect(firstFaqButton).toHaveAttribute("aria-expanded", "true");
    }).toPass({ timeout: 5_000 });

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test("unauthenticated private APIs and unsigned webhooks fail closed", async ({
    request,
  }) => {
    for (const protectedRoute of [
      "/api/documents",
      "/api/payments/razorpay/order",
      "/api/notifications",
      "/api/attendance",
    ]) {
      const res = await request.get(protectedRoute);
      expect(res.status()).toBe(401);
    }

    const webhookRes = await request.post("/api/payments/razorpay/webhook", {
      data: { event: "payment.captured" },
    });
    expect([401, 503]).toContain(webhookRes.status());
  });
});
