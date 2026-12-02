import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SupportLink } from "./SupportLink";

describe("SupportLink", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("renders nothing without a support address", () => {
    const { container } = render(<SupportLink variant="header" />);

    expect(container).toBeEmptyDOMElement();
  });

  it("ignores addresses that are not https", () => {
    vi.stubEnv("VITE_SUPPORT_URL", "http://example.com");

    const { container } = render(<SupportLink variant="footer" />);

    expect(container).toBeEmptyDOMElement();
  });

  it("opens the header icon in a new tab without leaking the opener", () => {
    vi.stubEnv("VITE_SUPPORT_URL", "https://ko-fi.com/overlab");

    render(<SupportLink variant="header" />);

    const link = screen.getByRole("link", { name: "Support Overlab" });
    expect(link).toHaveAttribute("href", "https://ko-fi.com/overlab");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });
});
