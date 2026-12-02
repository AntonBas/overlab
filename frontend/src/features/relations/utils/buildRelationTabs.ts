import type {
  CategoryMatchup,
  CategoryMatchupType,
  HeroCategory,
  RelatedHero,
} from "../../../types/hero";
import type { RelatedGroup } from "../components/RelatedHeroes";
import type { RelationTabId } from "./relationPaths";

export interface RelationTab {
  id: RelationTabId;
  label: string;
  heroes: RelatedHero[];
  matchups: CategoryMatchup[];
  groups: RelatedGroup[];
}

const MATCHUP_TYPES: Record<RelationTabId, CategoryMatchupType> = {
  strong: "STRONG_AGAINST",
  struggles: "WEAK_AGAINST",
  synergies: "WORKS_WITH",
};

interface RelationTabsInput {
  strongAgainst: RelatedHero[];
  counteredBy: RelatedHero[];
  synergies: RelatedHero[];
  categoryMatchups: CategoryMatchup[];
  categories: HeroCategory[];
}

export function buildRelationTabs({
  strongAgainst,
  counteredBy,
  synergies,
  categoryMatchups,
  categories,
}: RelationTabsInput): RelationTab[] {
  const categoriesBySlug = new Map(
    categories.map((category) => [category.slug, category]),
  );
  const matchupsOf = (id: RelationTabId) =>
    categoryMatchups.filter(
      (matchup) =>
        matchup.type === MATCHUP_TYPES[id] &&
        categoriesBySlug.has(matchup.categorySlug),
    );
  const groupsOf = (matchups: CategoryMatchup[]) =>
    matchups.flatMap((matchup) => {
      const category = categoriesBySlug.get(matchup.categorySlug);
      return category ? [{ category, note: matchup.note }] : [];
    });
  const entries: Array<[RelationTabId, string, RelatedHero[]]> = [
    ["strong", "Strong against", strongAgainst],
    ["struggles", "Struggles against", counteredBy],
    ["synergies", "Works well with", synergies],
  ];
  return entries
    .map(([id, label, heroes]) => {
      const matchups = matchupsOf(id);
      return { id, label, heroes, matchups, groups: groupsOf(matchups) };
    })
    .filter((tab) => tab.heroes.length + tab.matchups.length > 0);
}
