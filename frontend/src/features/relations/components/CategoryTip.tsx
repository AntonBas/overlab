import { Link } from "react-router-dom";
import { HeroPortrait } from "../../../components/ui/HeroPortrait";
import type {
  CategoryMatchup,
  CategoryMatchupType,
  HeroCategory,
} from "../../../types/hero";
import { CATEGORY_GROUP_LABELS, categoryStyleOf } from "../utils/categoryStyle";
import { countersPath } from "../utils/relationPaths";
import { TipNote } from "./TipNote";

const MATCHUP_LABELS: Record<CategoryMatchupType, string> = {
  STRONG_AGAINST: "Strong against",
  WEAK_AGAINST: "Struggles against",
  WORKS_WITH: "Works well with",
};

const VISIBLE_HEROES = 6;

interface CategoryTipProps {
  category: HeroCategory;
  matchup?: CategoryMatchup;
}

export function CategoryTip({ category, matchup }: CategoryTipProps) {
  const { icon: Icon, group } = categoryStyleOf(category.slug);
  const heroCount = category.heroes.length;
  const hiddenHeroes = Math.max(0, heroCount - VISIBLE_HEROES);
  return (
    <>
      <span className="category-tip__header">
        <span className="category-tip__icon">
          <Icon className="category-tip__glyph" aria-hidden="true" />
        </span>
        <span className="category-tip__title">
          <strong>{category.name}</strong>
          <span className="category-tip__meta">
            {CATEGORY_GROUP_LABELS[group]} · {heroCount}{" "}
            {heroCount === 1 ? "hero" : "heroes"}
          </span>
        </span>
        {matchup && (
          <span
            className={`category-tip__badge category-tip__badge--${matchup.type.toLowerCase()}`}
          >
            {MATCHUP_LABELS[matchup.type]}
          </span>
        )}
      </span>
      {category.description && (
        <span className="category-tip__description">
          {category.description}
        </span>
      )}
      {matchup?.note && <TipNote note={matchup.note} />}
      <span className="category-tip__heroes-label">
        Heroes in this category
      </span>
      <span className="category-tip__heroes">
        {category.heroes.slice(0, VISIBLE_HEROES).map((hero) => (
          <Link
            key={hero.slug}
            className={`category-tip__hero category-tip__hero--${hero.role.toLowerCase()}`}
            to={countersPath(hero.slug)}
          >
            <HeroPortrait name={hero.name} url={hero.portraitUrl} size={24} />
            {hero.name}
          </Link>
        ))}
        {hiddenHeroes > 0 && (
          <span className="category-tip__more">+{hiddenHeroes}</span>
        )}
      </span>
    </>
  );
}
