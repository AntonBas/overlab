import { describe, expect, it } from "vitest";
import { actorLabel, formatAuditValue, splitWords } from "./audit";

describe("audit formatting", () => {
  it("splits camel case identifiers into words", () => {
    expect(splitWords("rowsSaved")).toBe("Rows saved");
    expect(splitWords("CollectorRun")).toBe("Collector run");
  });

  it("names the actor", () => {
    expect(actorLabel(null)).toBe("System");
    expect(actorLabel(9)).toBe("User #9");
    expect(actorLabel(9, "Kullow")).toBe("Kullow");
  });

  it("formats values for reading", () => {
    expect(formatAuditValue(null)).toBe("empty");
    expect(formatAuditValue(true)).toBe("yes");
    expect(formatAuditValue("RECOMMENDED")).toBe("Recommended");
    expect(formatAuditValue("Ana")).toBe("Ana");
    expect(formatAuditValue(12)).toBe("12");
  });
});
