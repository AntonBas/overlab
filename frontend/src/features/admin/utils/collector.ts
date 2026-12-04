import type { CollectorRunStatus, CollectorTrigger } from "../types";
import { humanize } from "../../../utils/format";

export interface CollectorIssue {
  where: string | null;
  message: string;
}

const TRIGGERS: Record<CollectorTrigger, string> = {
  SCHEDULED: "On schedule",
  MANUAL: "Started by hand",
  STARTUP: "When the server started",
  PATCH: "After a new patch",
  CHAINED: "After another job",
};

const RESULTS: Record<CollectorRunStatus, string> = {
  SUCCESS: "Done",
  PARTIAL: "Done with issues",
  FAILED: "Failed",
  RUNNING: "Running",
};

const ISSUE_SEPARATOR = /;\s+(?=[A-Z_]+\/[A-Z_]+\/)/;
const SCOPED_ISSUE = /^((?:[A-Za-z0-9_-]+\/){2,4}[A-Za-z0-9_-]+): (.*)$/s;
const QUARANTINED = /^Quarantined: (\d+) of (\d+) heroes jumped/;

export function describeTrigger(trigger: CollectorTrigger): string {
  return TRIGGERS[trigger];
}

export function describeResult(status: CollectorRunStatus): string {
  return RESULTS[status];
}

function slugWords(slug: string): string {
  return slug
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function describeScope(scope: string): string {
  return scope
    .split("/")
    .map((part) =>
      part === "PC"
        ? part
        : /^[A-Z_]+$/.test(part)
          ? humanize(part)
          : slugWords(part),
    )
    .join(" · ");
}

function describeMessage(message: string): string {
  const held = QUARANTINED.exec(message);
  if (held) {
    return `Held back: ${held[1]} of ${held[2]} heroes changed too much since the last check. The numbers are saved only if the next run confirms them.`;
  }
  return message;
}

export function parseIssues(summary: string | null): CollectorIssue[] {
  if (!summary) {
    return [];
  }
  return summary
    .split(ISSUE_SEPARATOR)
    .map((part) => part.trim())
    .filter((part) => part !== "")
    .map((part) => {
      const scoped = SCOPED_ISSUE.exec(part);
      return scoped
        ? {
            where: describeScope(scoped[1]),
            message: describeMessage(scoped[2]),
          }
        : { where: null, message: describeMessage(part) };
    });
}
