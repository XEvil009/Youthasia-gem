import { expect, test } from "@playwright/test";

test.describe("YCS Candidate & Private Storage End-to-End Workflows", () => {
  test("candidate registers, verifies email, uploads private CV, and generates 5m signed download URL", async ({
    page,
    request,
  }) => {
    const uniqueEmail = `e2e.cand.${Date.now()}@example.org`;

    await page.goto("/portal", { waitUntil: "domcontentloaded" });

    // Switch to Create Account mode if Sign In is active
    const registerTab = page.getByRole("tab", { name: /create account/i });
    await registerTab.click();

    await page.locator("#auth-reg-name").fill("E2E Candidate Tester");
    await page.locator("#auth-reg-email").fill(uniqueEmail);
    await page.locator("#auth-reg-pass").fill("StrongPass#2026");

    await page.getByRole("button", { name: /register candidate account/i }).click();

    await expect(page.getByText(/verified private cv/i)).toBeVisible({
      timeout: 15_000,
    });

    // Verify private CV vault upload is visible inside Candidate Portal
    const fileInput = page.locator('input[type="file"]').first();
    await expect(fileInput).toBeVisible();
    await fileInput.setInputFiles({
      name: "e2e-verified-cv.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4\n%E2E Resume\n%%EOF"),
    });

    await page.getByRole("button", { name: /upload to private vault/i }).click();
    await expect(page.getByText("e2e-verified-cv.pdf")).toBeVisible({
      timeout: 10_000,
    });

    await page.getByRole("button", { name: /generate signed url/i }).first().click();
    const downloadLink = page.getByRole("link", { name: /download \(5m url\)/i }).first();
    await expect(downloadLink).toBeVisible({ timeout: 10_000 });

    const href = await downloadLink.getAttribute("href");
    expect(href).toBeTruthy();
    if (href) {
      const downloadRes = await request.get(href);
      expect(downloadRes.status()).toBe(200);
      expect(downloadRes.headers()["content-disposition"]).toContain("attachment");
    }
  });
});
