import { Link } from "react-router-dom";
import { Tooltip } from "../../../components/ui/Tooltip";
import type { CategoryMatchup, HeroCategory } from "../../../types/hero";
import { categoryStyleOf } from "../utils/categoryStyle";
import { CategoryTip } from "./CategoryTip";

interface CategoryAvatarProps {
  category: HeroCategory;
  matchup: CategoryMatchup;
  to?: string;
  nameOnly?: boolean;
}

export function CategoryAvatar({
  category,
  matchup,
  to,
  nameOnly = false,
}: CategoryAvatarProps) {
  const { icon: Icon, group } = categoryStyleOf(category.slug);
  return (
    <Tooltip
      interactive={!nameOnly}
      placement="side"
      mount="open"
      role={nameOnly ? "tooltip" : "dialog"}
      label={nameOnly ? undefined : `${category.name}: heroes`}
      tipClassName={
        nameOnly
          ? "info-chip__tip"
          : `perk-tip perk-tip--interactive category-tip category-tip--${group}`
      }
      openTipClassName={nameOnly ? "info-chip__tip--open" : undefined}
      content={
        nameOnly ? (
          category.name
        ) : (
          <CategoryTip category={category} matchup={matchup} />
        )
      }
    >
      {({ describedBy }) => {
        const content = (
          <>
            <span className="category-icon">
              <Icon className="category-icon__glyph" aria-hidden="true" />
            </span>
            <span className="relation-avatar__name">{category.name}</span>
          </>
        );
        const className = "relation-avatar relation-avatar--category";
        return to ? (
          <Link
            className={className}
            data-group={group}
            to={to}
            title={nameOnly ? undefined : category.name}
            aria-describedby={describedBy}
          >
            {content}
          </Link>
        ) : (
          <button
            type="button"
            className={className}
            data-group={group}
            title={nameOnly ? undefined : category.name}
            aria-describedby={describedBy}
          >
            {content}
          </button>
        );
      }}
    </Tooltip>
  );
}
