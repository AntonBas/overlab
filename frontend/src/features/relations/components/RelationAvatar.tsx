import clsx from "clsx";
import { Link } from "react-router-dom";
import { HeroPortrait } from "../../../components/ui/HeroPortrait";
import { RoleBadge } from "../../../components/ui/RoleBadge";
import { Tooltip } from "../../../components/ui/Tooltip";
import type { RelatedHero } from "../../../types/hero";
import { countersPath, type RelationTabId } from "../utils/relationPaths";
import { RELATION_LABELS } from "../utils/relationLabels";
import { TipNote } from "./TipNote";

interface RelationAvatarProps {
  hero: RelatedHero;
  to: string;
  tab: RelationTabId;
}

export function RelationAvatar({ hero, to, tab }: RelationAvatarProps) {
  return (
    <li>
      <Tooltip
        interactive
        placement="side"
        mount="open"
        role="dialog"
        label={`${hero.name}: note`}
        tipClassName={`perk-tip perk-tip--interactive relation-tip relation-tip--${tab}`}
        content={
          <>
            <span className="relation-tip__header">
              <HeroPortrait name={hero.name} url={hero.portraitUrl} size={40} />
              <span className="relation-tip__title">
                <Link className="relation-tip__name" to={to}>
                  {hero.name}
                </Link>
                <RoleBadge role={hero.role} compact />
              </span>
              <span className="relation-tip__badge">
                {RELATION_LABELS[tab]}
              </span>
            </span>
            {hero.note ? (
              <TipNote note={hero.note} />
            ) : (
              <span className="muted">No note yet.</span>
            )}
            <Link className="relation-tip__more" to={countersPath(hero.slug)}>
              Open {hero.name} counters
            </Link>
          </>
        }
      >
        {({ describedBy }) => (
          <Link
            className={clsx(
              "relation-avatar",
              `relation-avatar--${hero.role.toLowerCase()}`,
            )}
            to={to}
            title={hero.name}
            aria-describedby={describedBy}
          >
            <span className="relation-avatar__image">
              <HeroPortrait name={hero.name} url={hero.portraitUrl} size={32} />
            </span>
            <span className="relation-avatar__name">{hero.name}</span>
          </Link>
        )}
      </Tooltip>
    </li>
  );
}
