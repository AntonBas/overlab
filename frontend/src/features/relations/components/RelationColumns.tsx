import clsx from "clsx";
import {
  ChevronLeft,
  ChevronRight,
  Crosshair,
  ShieldOff,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import type {
  CategoryMatchup,
  HeroCategory,
  RelatedHero,
} from "../../../types/hero";
import { KEEP_SCROLL_STATE } from "../../../utils/keepScroll";
import type { RelationFeedback } from "../hooks/useRelationFeedback";
import { buildRelationTabs } from "../utils/buildRelationTabs";
import { resolveRelatedSelection } from "../utils/relatedSelection";
import {
  countersPath,
  relationPath,
  relationTabIdOf,
  type RelationTabId,
} from "../utils/relationPaths";
import { RelatedDetail } from "./RelatedHeroes";
import { RelationChips } from "./RelationChips";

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

const SECTION_ICONS: Record<RelationTabId, LucideIcon> = {
  strong: Crosshair,
  struggles: ShieldOff,
  synergies: Users,
};

function sectionHint(id: RelationTabId, heroName: string) {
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
  const navigate = useNavigate();
  const { tab: requestedTab, related: requestedRelated } = useParams();
  const tabs = buildRelationTabs({
    strongAgainst,
    counteredBy,
    synergies,
    categoryMatchups,
    categories,
  });
  const requested = relationTabIdOf(requestedTab);
  const active = tabs.find((tab) => tab.id === requested) ?? tabs[0];
  const selection = active
    ? resolveRelatedSelection(active.heroes, active.groups, requestedRelated)
    : {};
  const itemSlugs = active
    ? [
        ...active.groups.map((group) => group.category.slug),
        ...active.heroes.map((hero) => hero.slug),
      ]
    : [];
  const selectedSlug = selection.group?.category.slug ?? selection.hero?.slug;
  const selectedIndex = itemSlugs.indexOf(selectedSlug ?? "");
  const activeId = active?.id;
  const itemKey = itemSlugs.join(",");
  const itemCount = itemSlugs.length;
  const stepSlug = (offset: number) =>
    itemSlugs[(selectedIndex + offset + itemCount) % itemCount];

  useEffect(() => {
    if (!activeId || itemCount < 2 || selectedIndex < 0) {
      return;
    }
    function onKeyDown(event: KeyboardEvent) {
      const offset =
        event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
      const target = event.target;
      if (
        offset === 0 ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        (target instanceof Element &&
          target.closest("input, textarea, select, [contenteditable]"))
      ) {
        return;
      }
      const slugs = itemKey.split(",");
      const slug = slugs[(selectedIndex + offset + itemCount) % itemCount];
      navigate(relationPath(heroSlug, activeId, slug), {
        state: KEEP_SCROLL_STATE,
      });
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeId, heroSlug, itemCount, itemKey, navigate, selectedIndex]);

  const detailOpen =
    requestedRelated !== undefined && selectedSlug === requestedRelated;

  useEffect(() => {
    if (!activeId || !detailOpen) {
      return;
    }
    function onEscape(event: KeyboardEvent) {
      const tipOpen = document.querySelector(
        ".perk-tip, .ability-chip__tip--open, .info-chip__tip--open",
      );
      if (event.key === "Escape" && !tipOpen) {
        navigate(relationPath(heroSlug, activeId), {
          state: KEEP_SCROLL_STATE,
        });
      }
    }
    window.addEventListener("keydown", onEscape);
    return () => window.removeEventListener("keydown", onEscape);
  }, [activeId, detailOpen, heroSlug, navigate]);

  if (!active) {
    return null;
  }

  const contextLabel = `${active.label} ${heroName}`;

  return (
    <section className="relation-columns">
      <div className="relation-columns__list">
        {tabs.map((tab) => {
          const Icon = SECTION_ICONS[tab.id];
          const isActive = tab.id === active.id;
          return (
            <section
              key={tab.id}
              className={clsx(
                "relation-section",
                `relation-section--${tab.id}`,
                {
                  "relation-section--active": isActive,
                },
              )}
              aria-label={tab.label}
            >
              <div className="relation-section__header">
                <Icon className="relation-section__icon" aria-hidden="true" />
                <h2 className="relation-section__title">
                  <Link
                    to={relationPath(heroSlug, tab.id)}
                    state={KEEP_SCROLL_STATE}
                    aria-current={isActive ? "true" : undefined}
                  >
                    {tab.label}
                  </Link>
                </h2>
                <span>{sectionHint(tab.id, heroName)}</span>
              </div>
              <RelationChips
                heroSlug={heroSlug}
                tab={tab.id}
                heroes={tab.heroes}
                groups={tab.groups}
                selection={isActive ? selection : undefined}
              />
            </section>
          );
        })}
      </div>
      <aside
        className={clsx(
          "relation-columns__detail",
          `relation-tabs__panel--${active.id}`,
          { "relation-columns__detail--open": detailOpen },
        )}
        aria-label="Selected matchup"
      >
        <div className="relation-card">
          <div className="relation-card__context">
            <span>{contextLabel}</span>
            {selectedIndex >= 0 && (
              <span>
                {selectedIndex + 1} of {itemCount}
              </span>
            )}
            <Link
              className="relation-columns__close"
              to={relationPath(heroSlug, active.id)}
              state={KEEP_SCROLL_STATE}
            >
              <X aria-hidden="true" /> Close
            </Link>
          </div>
          <div className="relation-card__body">
            <RelatedDetail
              selection={selection}
              type={active.id === "synergies" ? "SYNERGY" : "COUNTER"}
              feedback={feedback}
            />
          </div>
          <div className="relation-card__nav">
            {itemCount > 1 ? (
              <Link
                to={relationPath(heroSlug, active.id, stepSlug(-1))}
                state={KEEP_SCROLL_STATE}
                aria-label="Previous"
              >
                <ChevronLeft aria-hidden="true" /> Previous
              </Link>
            ) : (
              <span />
            )}
            {selection.hero && (
              <Link to={countersPath(selection.hero.slug)}>
                {selection.hero.name} counters
              </Link>
            )}
            {itemCount > 1 ? (
              <Link
                to={relationPath(heroSlug, active.id, stepSlug(1))}
                state={KEEP_SCROLL_STATE}
                aria-label="Next"
              >
                Next <ChevronRight aria-hidden="true" />
              </Link>
            ) : (
              <span />
            )}
          </div>
        </div>
      </aside>
    </section>
  );
}
