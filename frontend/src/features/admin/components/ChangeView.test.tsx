import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ChangeView } from "./ChangeView";

describe("ChangeView", () => {
  it("shows the old and new value of a change", () => {
    render(
      <ChangeView
        details={[{ label: "Rating", from: "Optional", to: "Best" }]}
      />,
    );
    expect(screen.getByText("Rating")).toBeInTheDocument();
    expect(screen.getByText("Optional").tagName).toBe("DEL");
    expect(screen.getByText("Best").tagName).toBe("INS");
  });

  it("lists plain values", () => {
    render(<ChangeView details={[{ label: "Name", value: "Ana" }]} />);
    expect(screen.getByText("Ana")).toBeInTheDocument();
  });

  it("renders nothing without details", () => {
    const { container } = render(<ChangeView details={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
