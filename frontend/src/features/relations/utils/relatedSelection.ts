import type { RelatedHero } from "../../../types/hero";
import type {
  RelatedGroup,
  RelatedSelection,
} from "../components/RelatedHeroes";

export function resolveRelatedSelection(
  heroes: RelatedHero[],
  groups: RelatedGroup[],
  selectedSlug: string | undefined,
): RelatedSelection {
  const selectedHero = heroes.find((hero) => hero.slug === selectedSlug);
  const group = selectedHero
    ? undefined
    : (groups.find((entry) => entry.category.slug === selectedSlug) ??
      (heroes.length === 0 ? groups[0] : undefined));
  const hero = group ? undefined : (selectedHero ?? heroes[0]);
  return { hero, group };
}
