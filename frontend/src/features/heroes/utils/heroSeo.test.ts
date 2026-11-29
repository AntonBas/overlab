import { describe, expect, it } from "vitest";
import { heroPageDescription, heroPageTitle } from "./heroSeo";

describe("hero seo copy", () => {
  it("puts the searched topics in the hero title", () => {
    expect(heroPageTitle("Ana")).toBe(
      "Ana stats, perks, counters and best maps",
    );
  });

  it("adds only whole sentences of the hero description", () => {
    const lead = heroPageDescription("Ana", null);

    expect(
      heroPageDescription(
        "Ana",
        "Uses [[ana/sleep-dart]]. " + "word ".repeat(40),
      ),
    ).toBe(
      lead.replace(" Numbers from Blizzard public data.", "") +
        " Uses Sleep Dart.",
    );
    expect(lead.endsWith("Numbers from Blizzard public data.")).toBe(true);
    expect(lead).not.toContain("…");
  });

  it("keeps descriptions within the search snippet length", () => {
    const description = heroPageDescription("Ana", "word ".repeat(100));

    expect(description.length).toBeLessThanOrEqual(160);
    expect(description).toContain("Ana Overwatch stats");
  });
});
