import clsx from "clsx";
import { Crosshair, ShieldOff, Users, type LucideIcon } from "lucide-react";
import { useId, type KeyboardEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import type {
  CategoryMatchup,
  HeroCategory,
  RelatedHero,
} from "../../../types/hero";
import type { RelationFeedback } from "../hooks/useRelationFeedback";
import {
  relationPath,
  relationTabIdOf,
  type RelationTabId,
} from "../utils/relationPaths";
import { KEEP_SCROLL_STATE } from "../../../utils/keepScroll";
import { RelatedHeroes } from "./RelatedHeroes";
import { relationsTitle } from "../utils/relationsTitle";
import { buildRelationTabs } from "../utils/buildRelationTabs";

interface RelationTabsProps {
  heroSlug: string;
  strongAgainst: RelatedHero[];
  counteredBy: RelatedHero[];
  synergies: RelatedHero[];
  categoryMatchups?: CategoryMatchup[];
  categories?: HeroCategory[];
  feedback?: RelationFeedback;
  heroName?: string;
  description?: string;
  showHeading?: boolean;
}

const TAB_ICONS: Record<RelationTabId, LucideIcon> = {
  strong: Crosshair,
  struggles: ShieldOff,
  synergies: Users,
};

const NO_MATCHUPS: CategoryMatchup[] = [];
const NO_CATEGORIES: HeroCategory[] = [];

export function RelationTabs({
  heroSlug,
  strongAgainst,
  counteredBy,
  synergies,
  categoryMatchups = NO_MATCHUPS,
  categories = NO_CATEGORIES,
  feedback,
  heroName,
  description,
  showHeading = true,
}: RelationTabsProps) {
  const baseId = useId();
  const navigate = useNavigate();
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

  const hasSynergies = tabs.some((tab) => tab.id === "synergies");
  const sectionLabel = hasSynergies ? "Counters and synergies" : "Counters";
  const requested = relationTabIdOf(requestedTab);
  const active = tabs.find((tab) => tab.id === requested) ?? tabs[0];

  function move(event: KeyboardEvent, offset: number) {
    event.preventDefault();
    const index = tabs.findIndex((tab) => tab.id === active.id);
    const target = tabs[(index + offset + tabs.length) % tabs.length];
    navigate(relationPath(heroSlug, target.id), { state: KEEP_SCROLL_STATE });
    document.getElementById(`${baseId}-tab-${target.id}`)?.focus();
  }

  return (
    <section className="section">
      {showHeading && (
        <div className="section__heading">
          <h2>
            {heroName ? relationsTitle(heroName, hasSynergies) : sectionLabel}
          </h2>
        </div>
      )}
      {description && (
        <p className="muted section__description">{description}</p>
      )}
      <div
        className="relation-tabs__list"
        role="tablist"
        aria-label={sectionLabel}
      >
        {tabs.map((tab) => {
          const Icon = TAB_ICONS[tab.id];
          return (
            <Link
              key={tab.id}
              id={`${baseId}-tab-${tab.id}`}
              to={relationPath(heroSlug, tab.id)}
              state={KEEP_SCROLL_STATE}
              role="tab"
              className={clsx("relation-tab", `relation-tab--${tab.id}`, {
                "relation-tab--active": tab.id === active.id,
              })}
              aria-selected={tab.id === active.id}
              aria-controls={`${baseId}-panel`}
              tabIndex={tab.id === active.id ? 0 : -1}
              onKeyDown={(event) => {
                if (event.key === "ArrowRight") {
                  move(event, 1);
                } else if (event.key === "ArrowLeft") {
                  move(event, -1);
                }
              }}
            >
              <Icon className="relation-tab__icon" aria-hidden="true" />
              {tab.label}{" "}
              <span className="relation-tab__count">
                {tab.heroes.length + tab.matchups.length}
              </span>
            </Link>
          );
        })}
      </div>
      <div
        id={`${baseId}-panel`}
        role="tabpanel"
        aria-labelledby={`${baseId}-tab-${active.id}`}
        className={`relation-tabs__panel relation-tabs__panel--${active.id}`}
      >
        {active.heroes.length + active.groups.length > 0 && (
          <RelatedHeroes
            key={active.id}
            heroSlug={heroSlug}
            tab={active.id}
            selectedSlug={requestedRelated}
            heroes={active.heroes}
            groups={active.groups}
            type={active.id === "synergies" ? "SYNERGY" : "COUNTER"}
            feedback={feedback}
          />
        )}
      </div>
    </section>
  );
}
