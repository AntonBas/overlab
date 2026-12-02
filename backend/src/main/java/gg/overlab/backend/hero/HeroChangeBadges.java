package gg.overlab.backend.hero;

import gg.overlab.backend.common.NewBadge;
import java.util.Set;

public record HeroChangeBadges(Set<Long> roleChangedHeroIds, Set<Long> abilityAddedHeroIds) {

    public static HeroChangeBadges none() {
        return new HeroChangeBadges(Set.of(), Set.of());
    }

    public boolean roleChanged(Hero hero) {
        return !isNew(hero) && hasId(hero) && roleChangedHeroIds.contains(hero.getId());
    }

    public boolean reworked(Hero hero) {
        return !isNew(hero) && !roleChanged(hero) && hasId(hero) && abilityAddedHeroIds.contains(hero.getId());
    }

    private boolean isNew(Hero hero) {
        return NewBadge.isRecent(hero.getIntroducedAt());
    }

    private boolean hasId(Hero hero) {
        return hero.getId() != null;
    }
}
