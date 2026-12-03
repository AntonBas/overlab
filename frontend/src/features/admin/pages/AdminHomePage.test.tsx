import { screen } from "@testing-library/react";
import { axe } from "vitest-axe";
import { describe, expect, it, vi } from "vitest";
import { renderWithRouter } from "../../../test/render";
import { ADMIN_SECTIONS } from "../components/adminSections";
vi.mock("../api/adminApi", () => ({
  fetchAuditLog: vi.fn().mockResolvedValue({
    content: [],
    page: 0,
    size: 25,
    totalElements: 0,
    totalPages: 1,
  }),
  fetchCollectorRuns: vi.fn().mockResolvedValue([]),
}));
vi.mock("../../feedback/admin/api/feedbackAdminApi", () => ({
  fetchFeedback: vi.fn().mockResolvedValue([]),
}));

import { AdminHomePage } from "./AdminHomePage";

describe("AdminHomePage", () => {
  it("has no accessibility violations", async () => {
    const { container } = renderWithRouter(<AdminHomePage />, "/admin");

    expect(await axe(container)).toHaveNoViolations();
  });

  it("links to every admin section", () => {
    renderWithRouter(<AdminHomePage />, "/admin");

    ADMIN_SECTIONS.forEach((section) => {
      expect(
        screen.getByRole("link", { name: new RegExp(section.label) }),
      ).toHaveAttribute("href", section.to);
    });
  });
});
