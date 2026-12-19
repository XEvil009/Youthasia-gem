import { expect, test } from "@playwright/test";

test.describe("YCS Auth Hardening & Portal Security Gates", () => {
  test("blocks unauthenticated admin bootstrap, hides OTP from register UI/JSON, gates unverified candidates, and rate-limits bad logins", async ({
    page,
    request,
  }) => {
    const uniqueEmail = `e2e.cand.${Date.now()}@example.org`;

    // 1. Fail-closed admin bootstrap without valid YCS_ADMIN_BOOTSTRAP_TOKEN
    const bootstrapRes = await request.post("/api/auth/bootstrap-admin", {
      data: {
        email: "stranger@evil.example.org",
        fullName: "Stranger Admin",
        password: "Password#2026",
      },
    });
    expect(bootstrapRes.status()).toBe(403);

    // 2. Register via UI -> must NOT reveal verification code and must gate operational workspace
    await page.goto("/portal", { waitUntil: "load" });

    const registerResponsePromise = page.waitForResponse(
      (res) =>
        res.url().includes("/api/auth/register") &&
        res.request().method() === "POST",
    );

    const registerTab = page.getByRole("tab", { name: /create account/i });
    await expect(registerTab).toBeVisible();
    await expect(async () => {
      await registerTab.click();
      await expect(page.locator("#auth-reg-name")).toBeVisible({ timeout: 1_500 });
    }).toPass({ timeout: 5_000 });

    await page.locator("#auth-reg-name").fill("E2E Candidate Tester");
    await page.locator("#auth-reg-email").fill(uniqueEmail);
    await page.locator("#auth-reg-pass").fill("StrongPass#2026");

    await page.getByRole("button", { name: /register candidate account/i }).click();

    const regResponse = await registerResponsePromise;
    expect(regResponse.status()).toBe(201);
    const regJson = (await regResponse.json()) as Record<string, unknown>;
    expect("verificationCodePreview" in regJson).toBe(false);
    expect(regJson.verificationRequired).toBe(true);

    // Unverified candidate sees Email Confirmation gate instead of private operational panels
    await expect(
      page.getByText(/email confirmation required/i),
    ).toBeVisible({ timeout: 10_000 });
    await expect(
      page.getByRole("button", { name: /resend code/i }),
    ).toBeVisible();
    await expect(page.getByText(/verified private cv/i)).toHaveCount(0);

    // 3. Repeated invalid password attempts trigger HTTP 429 rate-limit lockout
    const statuses: number[] = [];
    for (let i = 0; i < 6; i += 1) {
      const loginRes = await request.post("/api/auth/login", {
        headers: { "x-forwarded-for": `198.51.100.77` },
        data: {
          email: uniqueEmail,
          password: `WrongPass#${i}`,
        },
      });
      statuses.push(loginRes.status());
    }
    expect(statuses[0]).toBe(401);
    expect(statuses[statuses.length - 1]).toBe(429);
  });
});
