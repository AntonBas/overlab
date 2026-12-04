import { SectionLink } from "../../../components/ui/SectionLink";
import clsx from "clsx";
import {
  ChevronRight,
  Handshake,
  TrendingDown,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import { Link } from "react-router-dom";
import { HeroPortrait } from "../../../components/ui/HeroPortrait";
import { RoleBadge } from "../../../components/ui/RoleBadge";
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

const HEROES_PER_ROW = 6;

function pickBalanced(heroes: RelatedHero[], limit: number): RelatedHero[] {
  const queues = ROLES.map((role) =>
    heroes.filter((hero) => hero.role === role),
  );
  const picked: RelatedHero[] = [];
  for (let round = 0; picked.length < limit; round += 1) {
    const before = picked.length;
    for (const queue of queues) {
      if (queue[round] && picked.length < limit) {
        picked.push(queue[round]);
      }
    }
    if (picked.length === before) {
      break;
    }
  }
  return picked.sort(
    (first, second) => ROLES.indexOf(first.role) - ROLES.indexOf(second.role),
  );
}

function roleGroups(heroes: RelatedHero[]) {
  return ROLES.map((role) => ({
    role,
    heroes: heroes.filter((hero) => hero.role === role),
  })).filter((group) => group.heroes.length > 0);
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
          const hidden = Math.max(0, row.heroes.length - HEROES_PER_ROW);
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
                {roleGroups(pickBalanced(row.heroes, HEROES_PER_ROW)).map(
                  (group) => (
                    <span
                      key={group.role}
                      className="relations-overview__group"
                    >
                      <span className="relations-overview__role">
                        <RoleBadge role={group.role} />
                      </span>
                      {group.heroes.map((hero) => (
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
                          <span className="relation-avatar__name">
                            {hero.name}
                          </span>
                        </Link>
                      ))}
                    </span>
                  ),
                )}
                {hidden > 0 && (
                  <Link
                    className="relations-overview__more"
                    to={relationPath(heroSlug, row.key)}
                    aria-label={`See ${hidden} more`}
                    title="See all"
                  >
                    <ChevronRight size={16} aria-hidden="true" />
                  </Link>
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
