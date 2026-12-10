import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  COOKIE_CONSENT_STORAGE_KEY,
  CookieConsentProvider,
  CookiePreferencesPanel,
} from "./cookie-consent-provider";

describe("Interactive Cookie Preference & Privacy Consent Controls", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it("offers equal-choice consent actions without dark patterns and supports withdrawal & reset", () => {
    render(
      <CookieConsentProvider>
        <CookiePreferencesPanel />
      </CookieConsentProvider>,
    );

    expect(
      screen.getByRole("button", { name: "Save Preferences" }),
    ).toBeInTheDocument();

    // Choose Essential Only from the floating prompt or panel
    const essentialButtons = screen.getAllByRole("button", {
      name: "Essential Only",
    });
    fireEvent.click(essentialButtons[0]);

    const afterEssential = JSON.parse(
      window.localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY) || "{}",
    );
    expect(afterEssential.status).toBe("essential_only");
    expect(afterEssential.analytics).toBe(false);
    expect(afterEssential.mapsInteractive).toBe(false);

    // Grant optional preferences
    fireEvent.click(screen.getByRole("button", { name: "Accept Optional" }));
    const afterGrant = JSON.parse(
      window.localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY) || "{}",
    );
    expect(afterGrant.status).toBe("granted");
    expect(afterGrant.analytics).toBe(true);
    expect(afterGrant.mapsInteractive).toBe(true);

    // Withdraw optional consent
    fireEvent.click(screen.getByRole("button", { name: "Withdraw Consent" }));
    const afterWithdraw = JSON.parse(
      window.localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY) || "{}",
    );
    expect(afterWithdraw.status).toBe("withdrawn");
    expect(afterWithdraw.analytics).toBe(false);
    expect(afterWithdraw.mapsInteractive).toBe(false);

    // Reset choice clears local preference
    fireEvent.click(screen.getByRole("button", { name: "Reset Choice" }));
    expect(window.localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY)).toBeNull();
  });
});
