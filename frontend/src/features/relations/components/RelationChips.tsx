import clsx from "clsx";
import { Layers } from "lucide-react";
import { Link } from "react-router-dom";
import { HeroPortrait } from "../../../components/ui/HeroPortrait";
import { RoleBadge } from "../../../components/ui/RoleBadge";
import type { RelatedHero } from "../../../types/hero";
import { ROLE_LABELS } from "../../../utils/format";
import { KEEP_SCROLL_STATE } from "../../../utils/keepScroll";
import { ROLES } from "../../stats";
import { categoryStyleOf } from "../utils/categoryStyle";
import { relationPath, type RelationTabId } from "../utils/relationPaths";
import type { RelatedGroup, RelatedSelection } from "./RelatedHeroes";

interface RelationChipsProps {
  heroSlug: string;
  tab: RelationTabId;
  heroes: RelatedHero[];
  groups: RelatedGroup[];
  selection?: RelatedSelection;
}

export function RelationChips({
  heroSlug,
  tab,
  heroes,
  groups,
  selection,
}: RelationChipsProps) {
  const heroRows = ROLES.map((role) => ({
    role,
    heroes: heroes.filter((hero) => hero.role === role),
  })).filter((row) => row.heroes.length > 0);
  return (
    <ul className="relation-chips">
      {groups.length > 0 && (
        <li className="relation-chips__row">
          <span className="relation-chips__marker" title="Categories">
            <Layers aria-hidden="true" />
          </span>
          <ul className="relation-chips__list">
            {groups.map((group) => {
              const active =
                group.category.slug === selection?.group?.category.slug;
              const { icon: Icon, group: styleGroup } = categoryStyleOf(
                group.category.slug,
              );
              return (
                <li key={group.category.slug}>
                  <Link
                    className={clsx(
                      "relation-chip",
                      "relation-chip--hero",
                      "relation-chip--group",
                      { "relation-chip--active": active },
                    )}
                    data-group={styleGroup}
                    aria-current={active ? "true" : undefined}
                    to={relationPath(heroSlug, tab, group.category.slug)}
                    state={KEEP_SCROLL_STATE}
                  >
                    <span className="relation-chip__icon">
                      <Icon aria-hidden="true" />
                    </span>
                    <span className="relation-chip__name">
                      {group.category.name}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </li>
      )}
      {heroRows.map((row) => (
        <li key={row.role} className="relation-chips__row">
          <span
            className="relation-chips__marker"
            title={ROLE_LABELS[row.role]}
          >
            <RoleBadge role={row.role} compact />
          </span>
          <ul className="relation-chips__list">
            {row.heroes.map((hero) => {
              const active = hero.slug === selection?.hero?.slug;
              return (
                <li key={hero.slug}>
                  <Link
                    className={clsx(
                      "relation-chip",
                      "relation-chip--hero",
                      `relation-chip--${hero.role.toLowerCase()}`,
                      { "relation-chip--active": active },
                    )}
                    aria-current={active ? "true" : undefined}
                    to={relationPath(heroSlug, tab, hero.slug)}
                    state={KEEP_SCROLL_STATE}
                  >
                    <HeroPortrait
                      name={hero.name}
                      url={hero.portraitUrl}
                      size={44}
                    />
                    <span className="relation-chip__name">{hero.name}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </li>
      ))}
    </ul>
  );
}
