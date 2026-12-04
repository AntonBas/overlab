import { SectionLink } from "../../../components/ui/SectionLink";
import clsx from "clsx";
import {
  Handshake,
  TrendingDown,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import { Link } from "react-router-dom";
import { HeroPortrait } from "../../../components/ui/HeroPortrait";
import type { RelatedHero } from "../../../types/hero";
import { ROLES } from "../../stats";
import { relationPath, type RelationTabId } from "../utils/relationPaths";
import { relationsTitle } from "../utils/relationsTitle";

interface RelationsOverviewProps {
  heroSlug: string;
  heroName: string;
  strongAgainst: RelatedHero[];
  counteredBy: RelatedHero[];
  synergies: RelatedHero[];
  moreHref: string;
}

interface OverviewRow {
  key: RelationTabId;
  label: string;
  heroes: RelatedHero[];
}

function byRole(heroes: RelatedHero[]): RelatedHero[] {
  return [...heroes].sort(
    (first, second) => ROLES.indexOf(first.role) - ROLES.indexOf(second.role),
  );
}

const ROW_ICONS: Record<RelationTabId, LucideIcon> = {
  strong: TrendingUp,
  struggles: TrendingDown,
  synergies: Handshake,
};

export function RelationsOverview({
  heroSlug,
  heroName,
  strongAgainst,
  counteredBy,
  synergies,
  moreHref,
}: RelationsOverviewProps) {
  const candidates: OverviewRow[] = [
    { key: "strong", label: "Strong against", heroes: strongAgainst },
    { key: "struggles", label: "Struggles against", heroes: counteredBy },
    { key: "synergies", label: "Works well with", heroes: synergies },
  ];
  const rows = candidates.filter((row) => row.heroes.length > 0);

  if (rows.length === 0) {
    return null;
  }
  const hasSynergies = rows.some((row) => row.key === "synergies");

  return (
    <section className="section">
      <div className="section__heading">
        <div className="section__title">
          <h2>{relationsTitle(heroName, hasSynergies)}</h2>
          <p className="muted section__description">
            Curated recommendations, not statistics.
          </p>
        </div>
        <SectionLink to={moreHref}>All counters</SectionLink>
      </div>
      <ul className="relations-overview">
        {rows.map((row) => {
          const RowIcon = ROW_ICONS[row.key];
          return (
            <li
              key={row.key}
              className={clsx(
                "relations-overview__row",
                `relations-overview__row--${row.key}`,
              )}
            >
              <span className="relations-overview__label">
                <RowIcon
                  className="relations-overview__label-icon"
                  aria-hidden="true"
                />
                {row.label}
              </span>
              <span className="relations-overview__heroes">
                {byRole(row.heroes).map((hero) => (
                  <Link
                    key={hero.slug}
                    className={clsx(
                      "relation-avatar",
                      `relation-avatar--${hero.role.toLowerCase()}`,
                    )}
                    to={relationPath(heroSlug, row.key, hero.slug)}
                    title={hero.name}
                  >
                    <span className="relation-avatar__image">
                      <HeroPortrait
                        name={hero.name}
                        url={hero.portraitUrl}
                        size={32}
                      />
                    </span>
                    <span className="relation-avatar__name">{hero.name}</span>
                  </Link>
                ))}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
