import clsx from "clsx";
import { Link } from "react-router-dom";
import { HeroPortrait } from "../../../components/ui/HeroPortrait";
import { RoleBadge } from "../../../components/ui/RoleBadge";
import { AbilityText } from "../../abilities";
import type { HeroCategory, RelatedHero } from "../../../types/hero";
import type { RelationKind } from "../api/relationFeedbackApi";
import type { RelationFeedback } from "../hooks/useRelationFeedback";
import { ROLE_LABELS } from "../../../utils/format";
import { KEEP_SCROLL_STATE } from "../../../utils/keepScroll";
import { CATEGORY_GROUP_LABELS, categoryStyleOf } from "../utils/categoryStyle";
import { resolveRelatedSelection } from "../utils/relatedSelection";
import { splitRelationNote } from "../utils/relationNote";
import {
  countersPath,
  relationPath,
  type RelationTabId,
} from "../utils/relationPaths";
import { RelationVoteButtons } from "./RelationVoteButtons";

export interface RelatedGroup {
  category: HeroCategory;
  note: string | null;
}

export interface RelatedSelection {
  hero?: RelatedHero;
  group?: RelatedGroup;
}

interface RelatedHeroesProps {
  heroSlug: string;
  tab: RelationTabId;
  selectedSlug?: string;
  heroes: RelatedHero[];
  groups?: RelatedGroup[];
  type: RelationKind;
  feedback?: RelationFeedback;
}

function NoteBlocks({ note }: { note: string | null }) {
  if (!note) {
    return null;
  }
  const parts = splitRelationNote(note);
  return (
    <div className="relation-detail__body">
      {parts.reason && (
        <div className="relation-detail__block relation-detail__block--reason">
          {parts.limits && (
            <span className="relation-detail__label">Why it works</span>
          )}
          <AbilityText text={parts.reason} />
        </div>
      )}
      {parts.limits && (
        <div className="relation-detail__block relation-detail__block--limits">
          <span className="relation-detail__label">Limits</span>
          <AbilityText text={parts.limits} />
        </div>
      )}
    </div>
  );
}

function GroupDetail({ group }: { group: RelatedGroup }) {
  const { category } = group;
  const { icon: Icon, group: styleGroup } = categoryStyleOf(category.slug);
  return (
    <div
      className="relation-detail relation-detail--group"
      data-group={styleGroup}
      role="region"
      aria-label={`${category.name} group`}
    >
      <div className="relation-detail__header">
        <span className="category-icon category-icon--large">
          <Icon className="category-icon__glyph" aria-hidden="true" />
        </span>
        <span className="relation-detail__title">
          <span className="relation-detail__name">{category.name}</span>
          <span className="relation-detail__meta">
            {CATEGORY_GROUP_LABELS[styleGroup]} · {category.heroes.length}{" "}
            {category.heroes.length === 1 ? "hero" : "heroes"}
          </span>
        </span>
      </div>
      <NoteBlocks note={group.note ?? category.description} />
      {category.heroes.length > 0 && (
        <div className="relation-detail__members">
          {category.heroes.map((member) => (
            <Link
              key={member.slug}
              className={clsx(
                "relation-detail__member",
                `relation-detail__member--${member.role.toLowerCase()}`,
              )}
              to={countersPath(member.slug)}
            >
              <HeroPortrait
                name={member.name}
                url={member.portraitUrl}
                size={30}
              />
              {member.name}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

const NO_GROUPS: RelatedGroup[] = [];
const NO_SELECTION: RelatedSelection = {};

interface RelatedTilesProps {
  heroSlug: string;
  tab: RelationTabId;
  heroes: RelatedHero[];
  groups?: RelatedGroup[];
  selection?: RelatedSelection;
  compact?: boolean;
}

export function RelatedTiles({
  heroSlug,
  tab,
  heroes,
  groups = NO_GROUPS,
  selection = NO_SELECTION,
  compact = false,
}: RelatedTilesProps) {
  const portraitSize = compact ? 44 : 60;
  return (
    <>
      {groups.length > 0 && (
        <div className="related-heroes__section">
          {heroes.length > 0 && (
            <span className="related-heroes__label">Hero types</span>
          )}
          <ul className="related-heroes__tiles">
            {groups.map((group) => {
              const active =
                group.category.slug === selection.group?.category.slug;
              const { icon: Icon, group: styleGroup } = categoryStyleOf(
                group.category.slug,
              );
              return (
                <li key={group.category.slug}>
                  <Link
                    className={clsx("related-tile", "related-tile--group", {
                      "related-tile--active": active,
                      "related-tile--compact": compact,
                    })}
                    data-group={styleGroup}
                    aria-current={active ? "true" : undefined}
                    to={relationPath(heroSlug, tab, group.category.slug)}
                    state={KEEP_SCROLL_STATE}
                  >
                    <span className="category-icon category-icon--tile">
                      <Icon
                        className="category-icon__glyph"
                        aria-hidden="true"
                      />
                      <span className="category-icon__count">
                        {group.category.heroes.length}
                      </span>
                    </span>
                    <span className="related-tile__name">
                      {group.category.name}
                    </span>
                    <span className="related-tile__count">
                      {group.category.heroes.length}{" "}
                      {group.category.heroes.length === 1 ? "hero" : "heroes"}
                    </span>
                    <span className="related-tile__kind">
                      {CATEGORY_GROUP_LABELS[styleGroup]}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {heroes.length > 0 && (
        <div className="related-heroes__section">
          {groups.length > 0 && (
            <span className="related-heroes__label">Heroes</span>
          )}
          <ul className="related-heroes__tiles">
            {heroes.map((entry) => {
              const active = entry.slug === selection.hero?.slug;
              return (
                <li key={entry.slug}>
                  <Link
                    className={clsx(
                      "related-tile",
                      `related-tile--${entry.role.toLowerCase()}`,
                      {
                        "related-tile--active": active,
                        "related-tile--compact": compact,
                      },
                    )}
                    aria-current={active ? "true" : undefined}
                    to={relationPath(heroSlug, tab, entry.slug)}
                    state={KEEP_SCROLL_STATE}
                  >
                    <HeroPortrait
                      name={entry.name}
                      url={entry.portraitUrl}
                      size={portraitSize}
                    />
                    <span className="related-tile__name">{entry.name}</span>
                    <span className="related-tile__kind">
                      {ROLE_LABELS[entry.role]}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </>
  );
}

interface RelatedDetailProps {
  selection: RelatedSelection;
  type: RelationKind;
  feedback?: RelationFeedback;
}

export function RelatedDetail({
  selection,
  type,
  feedback,
}: RelatedDetailProps) {
  const { hero, group } = selection;
  if (group) {
    return <GroupDetail group={group} />;
  }
  if (!hero) {
    return null;
  }
  return (
    <div
      className={clsx(
        "relation-detail",
        `relation-detail--${hero.role.toLowerCase()}`,
      )}
      role="region"
      aria-label={`${hero.name} matchup`}
    >
      <div className="relation-detail__header">
        <HeroPortrait name={hero.name} url={hero.portraitUrl} size={40} />
        <RoleBadge role={hero.role} compact />
        <Link className="relation-detail__name" to={countersPath(hero.slug)}>
          {hero.name}
        </Link>
        {feedback && (
          <RelationVoteButtons
            feedback={feedback}
            relatedHeroSlug={hero.slug}
            relatedHeroName={hero.name}
            type={type}
          />
        )}
      </div>
      {hero.note ? (
        <NoteBlocks note={hero.note} />
      ) : (
        <p className="muted">No note yet.</p>
      )}
    </div>
  );
}

export function RelatedHeroes({
  heroSlug,
  tab,
  selectedSlug,
  heroes,
  groups = NO_GROUPS,
  type,
  feedback,
}: RelatedHeroesProps) {
  const selection = resolveRelatedSelection(heroes, groups, selectedSlug);
  if (!selection.hero && !selection.group) {
    return null;
  }

  return (
    <div className="related-heroes">
      <RelatedTiles
        heroSlug={heroSlug}
        tab={tab}
        heroes={heroes}
        groups={groups}
        selection={selection}
      />
      <RelatedDetail selection={selection} type={type} feedback={feedback} />
    </div>
  );
}
