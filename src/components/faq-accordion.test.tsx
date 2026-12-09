import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { FaqAccordion } from "./faq-accordion";

afterEach(() => {
  cleanup();
});

describe("FaqAccordion", () => {
  it("filters questions by Candidates and Employers tabs and toggles items", async () => {
    const user = userEvent.setup();
    render(<FaqAccordion />);

    // Both Candidates and Employers starter entries are visible initially
    expect(
      screen.getByRole("button", {
        name: /What details and documents are needed during candidate onboarding/i,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: /What organization details are required for employer onboarding/i,
      }),
    ).toBeInTheDocument();

    // Filter strictly to Employers
    await user.click(screen.getByRole("tab", { name: /Employers/i }));
    expect(
      screen.queryByRole("button", {
        name: /Does Youthasia Consultancy Services charge candidates a job placement fee/i,
      }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: /How long does employer verification and vacancy approval take/i,
      }),
    ).toBeInTheDocument();

    // Expand all and collapse all
    await user.click(screen.getByRole("button", { name: /Expand all/i }));
    expect(
      screen.getByRole("button", { name: /Collapse all/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Vetted shortlisted profiles and coordinated interview slots/i),
    ).toBeInTheDocument();
  });

  it("filters onboarding questions by keyword search and resets empty state", async () => {
    const user = userEvent.setup();
    render(<FaqAccordion />);

    const searchInput = screen.getByLabelText(/Search onboarding questions/i);
    await user.type(searchInput, "GST billing");

    expect(
      screen.getByRole("button", {
        name: /How are shortlisting, interviews, and INR GST billing handled/i,
      }),
    ).toBeInTheDocument();

    await user.clear(searchInput);
    await user.type(searchInput, "zzzznonexistent");
    expect(screen.getByText(/No onboarding questions match/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Reset search/i }));
    expect(
      screen.getByRole("button", {
        name: /Does Youthasia Consultancy Services charge candidates a job placement fee/i,
      }),
    ).toBeInTheDocument();
  });
});
