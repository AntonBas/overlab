import clsx from "clsx";
import { Crosshair, ShieldOff, Users, type LucideIcon } from "lucide-react";
import type { CSSProperties } from "react";
import { Link, useParams } from "react-router-dom";
import type {
  CategoryMatchup,
  HeroCategory,
  RelatedHero,
} from "../../../types/hero";
import { KEEP_SCROLL_STATE } from "../../../utils/keepScroll";
import type { RelationFeedback } from "../hooks/useRelationFeedback";
import { buildRelationTabs } from "../utils/buildRelationTabs";
import {
  relationPath,
  relationTabIdOf,
  type RelationTabId,
} from "../utils/relationPaths";
import { resolveRelatedSelection } from "../utils/relatedSelection";
import { RelatedDetail, RelatedTiles } from "./RelatedHeroes";

interface RelationColumnsProps {
  heroSlug: string;
  heroName: string;
  strongAgainst: RelatedHero[];
  counteredBy: RelatedHero[];
  synergies: RelatedHero[];
  categoryMatchups?: CategoryMatchup[];
  categories?: HeroCategory[];
  feedback?: RelationFeedback;
}

const COLUMN_ICONS: Record<RelationTabId, LucideIcon> = {
  strong: Crosshair,
  struggles: ShieldOff,
  synergies: Users,
};

function columnHint(id: RelationTabId, heroName: string) {
  switch (id) {
    case "strong":
      return `Who ${heroName} beats`;
    case "struggles":
      return `Who beats ${heroName}`;
    case "synergies":
      return `Best partners for ${heroName}`;
  }
}

const NO_MATCHUPS: CategoryMatchup[] = [];
const NO_CATEGORIES: HeroCategory[] = [];

export function RelationColumns({
  heroSlug,
  heroName,
  strongAgainst,
  counteredBy,
  synergies,
  categoryMatchups = NO_MATCHUPS,
  categories = NO_CATEGORIES,
  feedback,
}: RelationColumnsProps) {
  const { tab: requestedTab, related: requestedRelated } = useParams();
  const tabs = buildRelationTabs({
    strongAgainst,
    counteredBy,
    synergies,
    categoryMatchups,
    categories,
  });

  if (tabs.length === 0) {
    return null;
  }

  const requested = relationTabIdOf(requestedTab);
  const active = tabs.find((tab) => tab.id === requested) ?? tabs[0];
  const selection = resolveRelatedSelection(
    active.heroes,
    active.groups,
    requestedRelated,
  );

  return (
    <section className="relation-columns">
      <div
        className="relation-columns__grid"
        style={{ "--column-count": tabs.length } as CSSProperties}
      >
        {tabs.map((tab) => {
          const Icon = COLUMN_ICONS[tab.id];
          const isActive = tab.id === active.id;
          return (
            <section
              key={tab.id}
              className={clsx("relation-column", `relation-column--${tab.id}`, {
                "relation-column--active": isActive,
              })}
              aria-label={tab.label}
            >
              <Link
                className="relation-column__header"
                to={relationPath(heroSlug, tab.id)}
                state={KEEP_SCROLL_STATE}
                aria-current={isActive ? "true" : undefined}
              >
                <Icon className="relation-column__icon" aria-hidden="true" />
                <span className="relation-column__title">
                  <strong>{tab.label}</strong>
                  <span>{columnHint(tab.id, heroName)}</span>
                </span>
              </Link>
              <RelatedTiles
                heroSlug={heroSlug}
                tab={tab.id}
                heroes={tab.heroes}
                groups={tab.groups}
                selection={isActive ? selection : undefined}
                compact
              />
            </section>
          );
        })}
      </div>
      <div
        className={`relation-columns__detail relation-tabs__panel--${active.id}`}
      >
        <RelatedDetail
          selection={selection}
          type={active.id === "synergies" ? "SYNERGY" : "COUNTER"}
          feedback={feedback}
        />
      </div>
    </section>
  );
}
