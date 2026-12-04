import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { FilterPopover } from "./FilterPopover";

describe("FilterPopover", () => {
  it("opens below the button, shows how many filters are active and closes on Escape", async () => {
    render(
      <FilterPopover label="More filters" count={2}>
        <p>Extra filter</p>
      </FilterPopover>,
    );

    expect(screen.queryByText("Extra filter")).toBeNull();
    expect(screen.getByText("2")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /More filters/ }));
    expect(screen.getByText("Extra filter")).toBeInTheDocument();

    await userEvent.keyboard("{Escape}");
    expect(screen.queryByText("Extra filter")).toBeNull();
  });

  it("closes when the visitor clicks elsewhere", async () => {
    render(
      <>
        <p>Outside</p>
        <FilterPopover label="More filters" count={0}>
          <p>Extra filter</p>
        </FilterPopover>
      </>,
    );

    await userEvent.click(screen.getByRole("button", { name: /More filters/ }));
    await userEvent.click(screen.getByText("Outside"));

    expect(screen.queryByText("Extra filter")).toBeNull();
  });
});
