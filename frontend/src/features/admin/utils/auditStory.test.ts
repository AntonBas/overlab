import { describe, expect, it } from "vitest";
import { auditEntry } from "../../../test/fixtures/admin";
import { tellAudit } from "./auditStory";

describe("tellAudit", () => {
  it("says in words who works well with whom and hides technical fields", () => {
    const story = tellAudit(
      auditEntry({
        action: "CREATE",
        entityType: "HeroCategoryRelation",
        entityId: "861",
        changes: {
          id: 861,
          note: "Why it works: [[wrecking-ball/piledriver]] launches enemies.",
          type: "WORKS_WITH",
          heroSlug: "wrecking-ball",
          categorySlug: "dive",
        },
      }),
    );

    expect(story.verb).toBe("Added");
    expect(story.headline).toBe("Wrecking Ball works well with Dive heroes");
    expect(story.details).toEqual([
      {
        label: "Note",
        value: "Why it works: Piledriver launches enemies.",
      },
    ]);
  });

  it("shows the old and the new value of an update", () => {
    const story = tellAudit(
      auditEntry({
        action: "UPDATE",
        entityType: "Perk",
        entityId: "5",
        changes: { recommendation: { from: "OPTIONAL", to: "RECOMMENDED" } },
      }),
    );

    expect(story.verb).toBe("Changed");
    expect(story.headline).toBe("perk");
    expect(story.details).toEqual([
      { label: "Rating", from: "Optional", to: "Recommended" },
    ]);
  });

  it("names the item of an update from what the server stored about it", () => {
    const story = tellAudit(
      auditEntry({
        action: "UPDATE",
        entityType: "Perk",
        entityId: "5",
        changes: {
          recommendation: { from: "OPTIONAL", to: "RECOMMENDED" },
          about: { name: "Quick Sleep", heroSlug: "ana" },
        },
      }),
    );

    expect(story.headline).toBe("perk \u201cQuick Sleep\u201d of Ana");
    expect(story.details).toEqual([
      { label: "Rating", from: "Optional", to: "Recommended" },
    ]);
  });

  it("names heroes and maps by their address", () => {
    expect(
      tellAudit(
        auditEntry({
          entityType: "Hero",
          entityId: "junker-queen",
          action: "UPDATE",
        }),
      ).headline,
    ).toBe("hero Junker Queen");
  });

  it("explains account changes without ids", () => {
    const blocked = tellAudit(
      auditEntry({
        entityType: "User",
        action: "UPDATE",
        changes: { enabled: { from: true, to: false } },
      }),
    );

    expect(blocked.verb).toBe("Blocked");
    expect(blocked.headline).toBe("an account");
  });

  it("keeps sign-ins short", () => {
    const story = tellAudit(
      auditEntry({ action: "LOGIN", entityType: "User" }),
    );

    expect(story.verb).toBe("Signed in");
    expect(story.headline).toBe("");
  });
});
