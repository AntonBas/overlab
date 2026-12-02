import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { HeroStatusBadge, HeroStatusRibbon } from "./HeroStatusBadge";
import { heroStatusOf } from "./heroStatus";

describe("heroStatusOf", () => {
  it("returns nothing without flags", () => {
    expect(heroStatusOf({})).toBeNull();
  });

  it("prefers new over role change over rework", () => {
    expect(
      heroStatusOf({
        recentlyAdded: true,
        recentlyRoleChanged: true,
        recentlyReworked: true,
      }),
    ).toBe("new");
    expect(
      heroStatusOf({ recentlyRoleChanged: true, recentlyReworked: true }),
    ).toBe("role");
    expect(heroStatusOf({ recentlyReworked: true })).toBe("reworked");
  });
});

describe("HeroStatusBadge", () => {
  it("renders nothing without flags", () => {
    const { container } = render(<HeroStatusBadge variant="label" />);

    expect(container).toBeEmptyDOMElement();
  });

  it("shows one short label for the strongest status", () => {
    render(
      <HeroStatusBadge variant="label" recentlyRoleChanged recentlyReworked />,
    );

    expect(screen.getByRole("img", { name: "Role changed" })).toHaveTextContent(
      "ROLE",
    );
    expect(screen.queryByRole("img", { name: "Reworked" })).toBeNull();
  });

  it("shows the full text as a tag", () => {
    render(<HeroStatusBadge variant="tag" recentlyReworked />);

    expect(screen.getByText("Reworked")).toBeInTheDocument();
  });
});

describe("HeroStatusRibbon", () => {
  it("renders a ribbon for a new hero", () => {
    render(<HeroStatusRibbon recentlyAdded />);

    expect(screen.getByRole("img", { name: "New" })).toHaveTextContent("NEW");
  });
});
