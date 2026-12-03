import clsx from "clsx";
import { Link } from "react-router-dom";
import { HeroPortrait } from "../../../components/ui/HeroPortrait";
import { Tooltip } from "../../../components/ui/Tooltip";
import type { RelatedHero } from "../../../types/hero";

interface RelationAvatarProps {
  hero: RelatedHero;
  to: string;
}

export function RelationAvatar({ hero, to }: RelationAvatarProps) {
  return (
    <li>
      <Tooltip
        placement="side"
        mount="open"
        content={hero.name}
        tipClassName="info-chip__tip"
        openTipClassName="info-chip__tip--open"
      >
        {({ describedBy }) => (
          <Link
            className={clsx(
              "relation-avatar",
              `relation-avatar--${hero.role.toLowerCase()}`,
            )}
            to={to}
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
