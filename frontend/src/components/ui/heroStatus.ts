export type HeroStatus = "new" | "role" | "reworked";

export interface HeroStatusFlags {
  recentlyAdded?: boolean;
  recentlyRoleChanged?: boolean;
  recentlyReworked?: boolean;
}

interface HeroStatusText {
  short: string;
  full: string;
  tip: string;
}

export const HERO_STATUS_TEXT: Record<HeroStatus, HeroStatusText> = {
  new: { short: "NEW", full: "New", tip: "Added in the last two weeks" },
  role: {
    short: "ROLE",
    full: "Role changed",
    tip: "Changed its role in the last two weeks",
  },
  reworked: {
    short: "REWORK",
    full: "Reworked",
    tip: "Got a new ability in the last two weeks",
  },
};

export function heroStatusOf(flags: HeroStatusFlags): HeroStatus | null {
  if (flags.recentlyAdded) {
    return "new";
  }
  if (flags.recentlyRoleChanged) {
    return "role";
  }
  return flags.recentlyReworked ? "reworked" : null;
}
