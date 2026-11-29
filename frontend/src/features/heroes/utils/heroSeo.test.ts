import { describe, expect, it } from "vitest";
import { heroPageDescription, heroPageTitle } from "./heroSeo";

describe("hero seo copy", () => {
  it("puts the searched topics in the hero title", () => {
    expect(heroPageTitle("Ana")).toBe(
      "Ana stats, perks, counters and best maps",
    );
  });

  it("tells about the hero with whole sentences only", () => {
    const sentence =
      "A long-range healer who snipes with a [[ana/biotic-rifle]] from a safe distance.";

    expect(
      heroPageDescription("Ana", `${sentence} ${"word ".repeat(40)}`),
    ).toBe(
      "Ana Overwatch guide. A long-range healer who snipes with a Biotic Rifle from a safe distance.",
    );
  });

  it("uses the real ability name when it is known", () => {
    expect(
      heroPageDescription(
        "Ashe",
        "A sharpshooter who calls in [[ashe/bob]] to push the enemy team out of position.",
        new Map([["ashe/bob", "B.O.B."]]),
      ),
    ).toBe(
      "Ashe Overwatch guide. A sharpshooter who calls in B.O.B. to push the enemy team out of position.",
    );
  });

  it("falls back to the statistics sentence when nothing about the hero fits", () => {
    for (const text of [null, "Short.", "word ".repeat(100)]) {
      const description = heroPageDescription("Ana", text);

      expect(description).toBe(
        "Ana Overwatch stats: win, pick and ban rates, perks, counters and best maps. Numbers from Blizzard public data.",
      );
      expect(description.length).toBeLessThanOrEqual(160);
    }
  });
});
