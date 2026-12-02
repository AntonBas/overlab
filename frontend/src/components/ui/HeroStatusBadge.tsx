import {
  HERO_STATUS_TEXT,
  heroStatusOf,
  type HeroStatusFlags,
} from "./heroStatus";

interface HeroStatusBadgeProps extends HeroStatusFlags {
  variant: "label" | "tag";
}

export function HeroStatusBadge({ variant, ...flags }: HeroStatusBadgeProps) {
  const status = heroStatusOf(flags);
  if (!status) {
    return null;
  }
  const text = HERO_STATUS_TEXT[status];
  if (variant === "tag") {
    return (
      <span
        className={`new-badge hero-status-tag hero-status-tag--${status}`}
        title={text.tip}
      >
        {text.full}
      </span>
    );
  }
  return (
    <span
      className={`new-label new-label--${status}`}
      role="img"
      aria-label={text.full}
      title={text.tip}
    >
      {text.short}
    </span>
  );
}

export function HeroStatusRibbon(flags: HeroStatusFlags) {
  const status = heroStatusOf(flags);
  if (!status) {
    return null;
  }
  const text = HERO_STATUS_TEXT[status];
  return (
    <span
      className={`hero-tile__ribbon hero-tile__ribbon--${status}`}
      role="img"
      aria-label={text.full}
      title={text.tip}
    >
      {text.short}
    </span>
  );
}
