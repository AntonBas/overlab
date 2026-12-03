import type { AuditAction, AuditEntry } from "../types";
import { formatAuditValue, splitWords } from "./audit";

export interface AuditDetail {
  label: string;
  value?: string;
  from?: string;
  to?: string;
}

export interface AuditStory {
  verb: string;
  tone: "good" | "bad" | "info" | "neutral";
  headline: string;
  details: AuditDetail[];
}

const VERBS: Record<AuditAction, string> = {
  CREATE: "Added",
  UPDATE: "Changed",
  DELETE: "Removed",
  LOGIN: "Signed in",
  PASSWORD_CHANGE: "Password changed",
};

const TONES: Record<AuditAction, AuditStory["tone"]> = {
  CREATE: "good",
  UPDATE: "info",
  DELETE: "bad",
  LOGIN: "neutral",
  PASSWORD_CHANGE: "neutral",
};

const RELATION_PHRASES: Record<string, string> = {
  WORKS_WITH: "works well with",
  STRONG_AGAINST: "is strong against",
  STRUGGLES_AGAINST: "struggles against",
};

const THINGS: Record<string, string> = {
  Hero: "a hero",
  HeroAbility: "an ability",
  Perk: "a perk",
  Guide: "a guide",
  Patch: "a patch",
  Map: "a map",
  HeroRelation: "a hero matchup",
  HeroCategory: "a hero type",
  HeroCategoryRelation: "a hero type matchup",
  Feedback: "a feedback message",
  User: "an account",
  CollectorRun: "a data collection run",
};

const HIDDEN_FIELD =
  /^(about|id|sortOrder|youtubeId|startSeconds|endSeconds|embedUrl|path|slug|recently.*|.*Id|.*Url|.*Slug)$/;

const FIELD_LABELS: Record<string, string> = {
  recommendationNote: "Note",
  recommendation: "Rating",
};

function humanizeSlug(slug: string): string {
  return slug
    .split(/[-_]/)
    .filter((word) => word !== "")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function cleanText(text: string): string {
  return text.replace(/\[\[([^\]/]+)\/([^\]]+)]]/g, (_match, _hero, thing) =>
    humanizeSlug(thing),
  );
}

function isTransition(value: unknown): value is { from: unknown; to: unknown } {
  return (
    typeof value === "object" &&
    value !== null &&
    "from" in value &&
    "to" in value
  );
}

function present(value: unknown): string {
  const text = formatAuditValue(value);
  return typeof value === "string" ? cleanText(text) : text;
}

function latest(changes: Record<string, unknown>, field: string): unknown {
  const value = changes[field];
  return isTransition(value) ? value.to : value;
}

function text(changes: Record<string, unknown>, field: string): string | null {
  const value = latest(changes, field);
  return typeof value === "string" && value !== "" ? value : null;
}

function slugName(changes: Record<string, unknown>, field: string) {
  const value = text(changes, field);
  return value ? humanizeSlug(value) : null;
}

function quoted(value: string | null, fallback: string): string {
  return value ? `“${value}”` : fallback;
}

function ofHero(changes: Record<string, unknown>): string {
  const hero = text(changes, "heroName") ?? slugName(changes, "heroSlug");
  return hero ? ` of ${hero}` : "";
}

function subject(entry: AuditEntry, changes: Record<string, unknown>): string {
  switch (entry.entityType) {
    case "HeroCategoryRelation": {
      const hero = slugName(changes, "heroSlug");
      const category = slugName(changes, "categorySlug");
      const phrase = RELATION_PHRASES[text(changes, "type") ?? ""];
      return hero && category && phrase
        ? `${hero} ${phrase} ${category} heroes`
        : THINGS.HeroCategoryRelation;
    }
    case "HeroRelation": {
      const hero = slugName(changes, "heroSlug");
      const related = slugName(changes, "relatedHeroSlug");
      const phrase = RELATION_PHRASES[text(changes, "type") ?? ""];
      return hero && related && phrase
        ? `${hero} ${phrase} ${related}`
        : THINGS.HeroRelation;
    }
    case "HeroCategory":
      return `hero type ${quoted(text(changes, "name"), "")}`.trim();
    case "Perk":
      return `perk ${quoted(text(changes, "name"), "")}${ofHero(changes)}`.trim();
    case "HeroAbility":
      return `ability ${quoted(text(changes, "name"), "")}${ofHero(changes)}`.trim();
    case "Guide":
      return `guide ${quoted(text(changes, "title"), "")}${ofHero(changes)}`.trim();
    case "Patch":
      return `patch ${quoted(text(changes, "title") ?? text(changes, "version"), "")}`.trim();
    case "Hero":
    case "Map":
      return `${entry.entityType === "Hero" ? "hero" : "map"} ${
        entry.entityId ? humanizeSlug(entry.entityId) : ""
      }`.trim();
    default:
      return THINGS[entry.entityType] ?? "an item";
  }
}

function accountStory(
  changes: Record<string, unknown>,
): { verb: string; headline: string } | null {
  if ("enabled" in changes) {
    return {
      verb: latest(changes, "enabled") === false ? "Blocked" : "Unblocked",
      headline: "an account",
    };
  }
  if ("role" in changes) {
    return {
      verb: "Changed",
      headline: `an account role to ${present(latest(changes, "role"))}`,
    };
  }
  return null;
}

function detailsOf(
  action: AuditAction,
  changes: Record<string, unknown>,
): AuditDetail[] {
  const details: AuditDetail[] = [];
  for (const [field, value] of Object.entries(changes)) {
    if (HIDDEN_FIELD.test(field) && !(field in FIELD_LABELS)) {
      continue;
    }
    const label = FIELD_LABELS[field] ?? splitWords(field);
    if (action === "UPDATE" && isTransition(value)) {
      details.push({ label, from: present(value.from), to: present(value.to) });
    } else if (value !== null && value !== "" && value !== undefined) {
      details.push({ label, value: present(value) });
    }
  }
  return details;
}

function contextOf(changes: Record<string, unknown>): Record<string, unknown> {
  const about = changes.about;
  return typeof about === "object" && about !== null
    ? (about as Record<string, unknown>)
    : {};
}

export function tellAudit(entry: AuditEntry): AuditStory {
  const changes = entry.changes ?? {};
  const known = { ...contextOf(changes), ...changes };
  const verb = VERBS[entry.action];
  const tone = TONES[entry.action];
  if (entry.action === "LOGIN") {
    return { verb, tone, headline: "", details: [] };
  }
  if (entry.action === "PASSWORD_CHANGE") {
    return { verb, tone, headline: "", details: [] };
  }
  if (entry.entityType === "User" && entry.action === "UPDATE") {
    const story = accountStory(changes);
    if (story) {
      return { verb: story.verb, tone, headline: story.headline, details: [] };
    }
  }
  if (entry.entityType === "Feedback" && entry.action === "UPDATE") {
    return {
      verb,
      tone,
      headline: `feedback status to ${present(latest(changes, "status"))}`,
      details: [],
    };
  }
  const details = detailsOf(entry.action, changes);
  const relationText = ["HeroCategoryRelation", "HeroRelation"].includes(
    entry.entityType,
  );
  return {
    verb,
    tone,
    headline: subject(entry, known),
    details: relationText
      ? details.filter((detail) => detail.label !== "Type")
      : details,
  };
}
