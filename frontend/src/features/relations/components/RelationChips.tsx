import clsx from "clsx";
import { Link } from "react-router-dom";
import { HeroPortrait } from "../../../components/ui/HeroPortrait";
import type { RelatedHero } from "../../../types/hero";
import { KEEP_SCROLL_STATE } from "../../../utils/keepScroll";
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
  return (
    <ul className="relation-chips">
      {groups.map((group) => {
        const active = group.category.slug === selection?.group?.category.slug;
        const { icon: Icon, group: styleGroup } = categoryStyleOf(
          group.category.slug,
        );
        return (
          <li key={group.category.slug}>
            <Link
              className={clsx("relation-chip", "relation-chip--group", {
                "relation-chip--active": active,
              })}
              data-group={styleGroup}
              aria-current={active ? "true" : undefined}
              to={relationPath(heroSlug, tab, group.category.slug)}
              state={KEEP_SCROLL_STATE}
            >
              <span className="relation-chip__icon">
                <Icon aria-hidden="true" />
              </span>
              {group.category.name}
              <span className="relation-chip__size">
                {group.category.heroes.length}
              </span>
            </Link>
          </li>
        );
      })}
      {groups.length > 0 && heroes.length > 0 && (
        <li className="relation-chips__break" aria-hidden="true" />
      )}
      {heroes.map((hero) => {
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
              <HeroPortrait name={hero.name} url={hero.portraitUrl} size={44} />
              <span className="relation-chip__name">{hero.name}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
