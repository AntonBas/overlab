import { describe, expect, it } from "vitest";
import { describeResult, describeTrigger, parseIssues } from "./collector";

describe("collector wording", () => {
  it("explains how a run started and how it ended", () => {
    expect(describeTrigger("CHAINED")).toBe("After another job");
    expect(describeTrigger("MANUAL")).toBe("Started by hand");
    expect(describeResult("PARTIAL")).toBe("Done with issues");
    expect(describeResult("FAILED")).toBe("Failed");
  });

  it("splits a long error text into readable issues", () => {
    const issues = parseIssues(
      "COMPETITIVE/PC/AMERICAS/MASTER/blizzard-world: Quarantined: 33 of 54 heroes jumped since the previous snapshot; it is stored only if the next run returns the same numbers; COMPETITIVE/PC/AMERICAS/GRANDMASTER/numbani: Quarantined: 39 of 54 heroes jumped since the previous snapshot; it is stored only if the next run returns the same numbers",
    );

    expect(issues).toHaveLength(2);
    expect(issues[0].where).toBe(
      "Competitive · PC · Americas · Master · Blizzard World",
    );
    expect(issues[0].message).toBe(
      "Held back: 33 of 54 heroes changed too much since the last check. The numbers are saved only if the next run confirms them.",
    );
    expect(issues[1].where).toContain("Numbani");
  });

  it("keeps an unknown error as it is", () => {
    expect(parseIssues("Blizzard answered 503")).toEqual([
      { where: null, message: "Blizzard answered 503" },
    ]);
    expect(parseIssues(null)).toEqual([]);
  });
});
