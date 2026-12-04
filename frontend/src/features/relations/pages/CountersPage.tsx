import clsx from "clsx";
import { Fragment, useEffect, useLayoutEffect, useState } from "react";
import { Link } from "react-router-dom";
import { EmptyState } from "../../../components/ui/EmptyState";
import { ErrorMessage } from "../../../components/ui/ErrorMessage";
import { HeroPortrait } from "../../../components/ui/HeroPortrait";
import { PageHeader } from "../../../components/ui/PageHeader";
import { RevealMore } from "../../../components/ui/RevealMore";
import { ListSkeleton } from "../../../components/ui/ListSkeleton";
import { RoleBadge } from "../../../components/ui/RoleBadge";
import { SubroleBadge } from "../../../components/ui/SubroleBadge";
import { useFetch } from "../../../hooks/useFetch";
import { usePageTitle } from "../../../hooks/usePageTitle";
import {
  breadcrumbList,
  useStructuredData,
} from "../../../hooks/useStructuredData";
import { usePageDescription } from "../../../hooks/usePageDescription";
import type { HeroRole } from "../../../types/hero";
import { ROLE_LABELS } from "../../../utils/format";
import { matchesName } from "../../../utils/search";
import { FavoriteButton } from "../../personal";
import { usePersonalData } from "../../personal";
import { ROLES } from "../../stats";
import { fetchHeroes } from "../../heroes";
import { HeroFilterBar } from "../../heroes/components/HeroFilterBar";
import { useHeroListView } from "../../heroes/hooks/useHeroListView";
import { fetchAllRelations } from "../api/relationsApi";
import { RelationAvatar } from "../components/RelationAvatar";
import { relationPath } from "../utils/relationPaths";
import { staticSeoPage } from "../../../utils/staticSeoPages";

const COLUMNS = [
  {
    key: "counters",
    tab: "strong",
    label: "Strong against",
  },
  {
    key: "counteredBy",
    tab: "struggles",
    label: "Struggles against",
  },
  {
    key: "synergies",
    tab: "synergies",
    label: "Works well with",
  },
] as const;

const ROWS_PER_STEP = 12;
const STICKY_TOLERANCE = 1;
const AVATAR_PITCH = 42;
const AVATAR_GAP = 6;
const MORE_CHIP_WIDTH = 34;
const ROLE_ICON_SPACE = 30;
const MIN_VISIBLE_AVATARS = 1;
const MAX_VISIBLE_AVATARS = 8;

interface RowCapacity {
  all: number;
  withMore: number;
}

function clampVisible(count: number) {
  return Math.min(MAX_VISIBLE_AVATARS, Math.max(MIN_VISIBLE_AVATARS, count));
}

interface HeaderState {
  role: HeroRole | null;
  stuck: boolean;
}

function measureHeader(rows: HTMLElement): HeaderState {
  const head =
    rows.parentElement?.querySelector<HTMLElement>(".matchups__head");
  if (!head) {
    return { role: null, stuck: false };
  }
  const headBottom = head.getBoundingClientRect().bottom;
  const headTop = head.getBoundingClientRect().top;
  const stickyTop = parseFloat(getComputedStyle(head).top) || 0;
  let role: HeroRole | null = null;
  rows.querySelectorAll<HTMLElement>(".matchups__role").forEach((marker) => {
    if (marker.getBoundingClientRect().top <= headBottom + STICKY_TOLERANCE) {
      role = (marker.dataset.role as HeroRole | undefined) ?? role;
    }
  });
  return {
    role,
    stuck: stickyTop > 0 && headTop <= stickyTop + STICKY_TOLERANCE,
  };
}

function measureCapacity(rows: HTMLElement): RowCapacity | null {
  const cell = rows.querySelector<HTMLElement>(".matchup__cell");
  if (!cell) {
    return null;
  }
  const style = getComputedStyle(cell);
  const available =
    cell.clientWidth -
    parseFloat(style.paddingLeft) -
    parseFloat(style.paddingRight) -
    ROLE_ICON_SPACE;
  return {
    all: clampVisible(Math.floor((available + AVATAR_GAP) / AVATAR_PITCH)),
    withMore: clampVisible(
      Math.floor((available - MORE_CHIP_WIDTH) / AVATAR_PITCH),
    ),
  };
}

export function CountersPage() {
  const page = staticSeoPage("/counters");
  usePageTitle(page.title);
  usePageDescription(page.description);
  useStructuredData(
    breadcrumbList(
      [
        { name: "Overlab", path: "/" },
        { name: "Counters", path: "/counters" },
      ],
      window.location.origin,
    ),
  );
  const heroes = useFetch(fetchHeroes, []);
  const relations = useFetch(fetchAllRelations, []);
  const {
    role,
    query,
    onlyFavorites,
    shownRows,
    setRole,
    setQuery,
    setOnlyFavorites,
    showMore,
  } = useHeroListView(ROWS_PER_STEP);
  const { favoriteHeroes } = usePersonalData();
  const [rowsElement, setRowsElement] = useState<HTMLUListElement | null>(null);
  const [capacity, setCapacity] = useState<RowCapacity>({
    all: 3,
    withMore: 2,
  });

  const [header, setHeader] = useState<HeaderState>({
    role: null,
    stuck: false,
  });

  useEffect(() => {
    if (!rowsElement) {
      return undefined;
    }
    const update = () => {
      const measured = measureHeader(rowsElement);
      setHeader((current) =>
        current.role === measured.role && current.stuck === measured.stuck
          ? current
          : measured,
      );
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [rowsElement, shownRows, onlyFavorites, query, role]);

  useLayoutEffect(() => {
    if (!rowsElement) {
      return undefined;
    }
    const update = () => {
      const measured = measureCapacity(rowsElement);
      if (measured) {
        setCapacity((current) =>
          current.all === measured.all && current.withMore === measured.withMore
            ? current
            : measured,
        );
      }
    };
    update();
    if (typeof ResizeObserver === "undefined") {
      return undefined;
    }
    const observer = new ResizeObserver(update);
    observer.observe(rowsElement);
    return () => observer.disconnect();
  }, [rowsElement]);

  if (heroes.loading || relations.loading) {
    return <ListSkeleton kind="hero-tiles" label="Loading counters" />;
  }
  const failure = heroes.error ?? relations.error;
  if (failure || !heroes.data || !relations.data) {
    return failure ? (
      <ErrorMessage
        failure={failure}
        onRetry={() => {
          heroes.reload();
          relations.reload();
        }}
      />
    ) : null;
  }
  const relationsByHero = new Map(
    relations.data.map((entry) => [entry.heroSlug, entry]),
  );

  const visibleHeroes = heroes.data
    .filter((hero) => {
      const entry = relationsByHero.get(hero.slug);
      return (
        (role === null || hero.role === role) &&
        (!onlyFavorites || favoriteHeroes.has(hero.slug)) &&
        matchesName(hero.name, query) &&
        entry !== undefined &&
        entry.counters.length +
          entry.counteredBy.length +
          entry.synergies.length >
          0
      );
    })
    .sort(
      (first, second) =>
        ROLES.indexOf(first.role) - ROLES.indexOf(second.role) ||
        first.name.localeCompare(second.name),
    );

  return (
    <>
      <PageHeader
        title="Counters and synergies"
        subtitle="Curated recommendations, not statistics: who every hero is strong against, who counters them and who they work well with"
      />
      <HeroFilterBar
        query={query}
        onQueryChange={setQuery}
        role={role}
        onRoleChange={setRole}
        onlyFavorites={onlyFavorites}
        onOnlyFavoritesChange={setOnlyFavorites}
      />
      {visibleHeroes.length === 0 ? (
        <EmptyState
          kind={
            onlyFavorites && favoriteHeroes.size === 0 ? "empty" : "no-match"
          }
        >
          {onlyFavorites && favoriteHeroes.size === 0
            ? "You have no favorite heroes yet. Use the star on a hero card to add one."
            : "No heroes match the filters."}
        </EmptyState>
      ) : (
        <div className="matchups">
          <div
            className="matchups__head"
            aria-hidden="true"
            data-stuck={header.stuck}
          >
            <span
              className={clsx(
                "matchups__head-hero",
                header.role &&
                  `matchups__head-hero--${header.role.toLowerCase()}`,
              )}
            >
              {header.role && (
                <>
                  <RoleBadge role={header.role} />
                </>
              )}
              <span>Hero</span>
            </span>
            {COLUMNS.map((column) => (
              <span
                key={column.key}
                className={`matchups__head-label matchups__head-label--${column.key}`}
              >
                {column.label}
              </span>
            ))}
          </div>
          <ul className="matchups__rows" ref={setRowsElement}>
            {visibleHeroes.slice(0, shownRows).map((hero, index, shown) => {
              const entry = relationsByHero.get(hero.slug);
              const startsRole =
                index === 0 || shown[index - 1].role !== hero.role;
              return (
                <Fragment key={hero.slug}>
                  {startsRole && (
                    <li
                      className={clsx(
                        "matchups__role",
                        `matchups__role--${hero.role.toLowerCase()}`,
                      )}
                      data-role={hero.role}
                    >
                      <RoleBadge role={hero.role} />
                    </li>
                  )}
                  <li
                    className={clsx(
                      "matchup",
                      `matchup--${hero.role.toLowerCase()}`,
                    )}
                  >
                    <div className="matchup__hero">
                      <Link
                        className="matchup__identity"
                        to={`/heroes/${hero.slug}/counters`}
                      >
                        <HeroPortrait
                          name={hero.name}
                          url={hero.portraitUrl}
                          size={48}
                        />
                        <span className="matchup__title">
                          <strong>{hero.name}</strong>
                          <span className="muted">
                            {hero.subrole ? (
                              <SubroleBadge subrole={hero.subrole} />
                            ) : (
                              ROLE_LABELS[hero.role]
                            )}
                          </span>
                        </span>
                      </Link>
                      <FavoriteButton
                        compact
                        kind="hero"
                        slug={hero.slug}
                        name={hero.name}
                      />
                    </div>
                    {COLUMNS.map((column) => {
                      const related = entry?.[column.key] ?? [];
                      const roleRows = ROLES.map((cellRole) => {
                        const members = related.filter(
                          (relatedHero) => relatedHero.role === cellRole,
                        );
                        const shown =
                          members.length <= capacity.all
                            ? members
                            : members.slice(0, capacity.withMore);
                        return {
                          role: cellRole,
                          shown,
                          hidden: members.length - shown.length,
                        };
                      });
                      return (
                        <div
                          key={column.key}
                          className={`matchup__cell matchup__cell--${column.key}`}
                        >
                          <span className="matchup__label">{column.label}</span>
                          {related.length === 0 ? (
                            <span className="matchup__empty">
                              No recommendations yet
                            </span>
                          ) : (
                            <div className="matchup__role-rows">
                              {roleRows.map((row) => (
                                <div
                                  key={row.role}
                                  className={`matchup__role-row matchup__role-row--${row.role.toLowerCase()}`}
                                >
                                  <span
                                    className="matchup__role-icon"
                                    title={ROLE_LABELS[row.role]}
                                  >
                                    <RoleBadge role={row.role} compact />
                                  </span>
                                  <ul className="matchup__list">
                                    {row.shown.map((relatedHero) => (
                                      <RelationAvatar
                                        key={relatedHero.slug}
                                        hero={relatedHero}
                                        to={relationPath(
                                          hero.slug,
                                          column.tab,
                                          relatedHero.slug,
                                        )}
                                      />
                                    ))}
                                    {row.hidden > 0 && (
                                      <li>
                                        <Link
                                          className="matchup__more"
                                          to={relationPath(
                                            hero.slug,
                                            column.tab,
                                          )}
                                        >
                                          +{row.hidden}
                                        </Link>
                                      </li>
                                    )}
                                  </ul>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </li>
                </Fragment>
              );
            })}
          </ul>
          <RevealMore
            remaining={visibleHeroes.length - shownRows}
            shown={shownRows}
            noun="heroes"
            onMore={showMore}
          />
        </div>
      )}
    </>
  );
}
