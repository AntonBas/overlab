package gg.overlab.backend.hero;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import gg.overlab.backend.hero.ability.HeroAbilityRepository;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Set;
import org.junit.jupiter.api.Test;

class HeroChangeBadgesTest {

    private Hero hero(long id, Instant introducedAt) {
        Hero hero = new Hero();
        hero.setId(id);
        hero.setIntroducedAt(introducedAt);
        return hero;
    }

    @Test
    void marksRoleChangeAndReworkOfExistingHeroes() {
        HeroChangeBadges badges = new HeroChangeBadges(Set.of(1L), Set.of(2L));

        assertThat(badges.roleChanged(hero(1, null))).isTrue();
        assertThat(badges.roleChanged(hero(2, null))).isFalse();
        assertThat(badges.reworked(hero(2, null))).isTrue();
        assertThat(badges.reworked(hero(1, null))).isFalse();
    }

    @Test
    void doesNotCallANewHeroReworked() {
        HeroChangeBadges badges = new HeroChangeBadges(Set.of(), Set.of(2L));

        assertThat(badges.reworked(hero(2, Instant.now().minus(2, ChronoUnit.DAYS)))).isFalse();
        assertThat(badges.reworked(hero(2, Instant.now().minus(60, ChronoUnit.DAYS)))).isTrue();
    }

    @Test
    void showsOnlyOneStatusPerHero() {
        HeroChangeBadges badges = new HeroChangeBadges(Set.of(1L, 2L), Set.of(1L, 2L, 3L));
        Hero newHero = hero(1, Instant.now().minus(2, ChronoUnit.DAYS));
        Hero roleChangedHero = hero(2, null);
        Hero reworkedHero = hero(3, null);

        assertThat(badges.roleChanged(newHero)).isFalse();
        assertThat(badges.reworked(newHero)).isFalse();
        assertThat(badges.roleChanged(roleChangedHero)).isTrue();
        assertThat(badges.reworked(roleChangedHero)).isFalse();
        assertThat(badges.roleChanged(reworkedHero)).isFalse();
        assertThat(badges.reworked(reworkedHero)).isTrue();
    }

    @Test
    void loaderReadsBothRepositories() {
        HeroRoleChangeRepository roleChanges = mock(HeroRoleChangeRepository.class);
        HeroAbilityRepository abilities = mock(HeroAbilityRepository.class);
        when(roleChanges.findHeroIdsChangedAfter(any())).thenReturn(Set.of(5L));
        when(abilities.findHeroIdsIntroducedAfter(any())).thenReturn(Set.of(6L));

        HeroChangeBadges badges = new HeroChangeBadgeLoader(roleChanges, abilities).load();

        assertThat(badges.roleChangedHeroIds()).containsExactly(5L);
        assertThat(badges.abilityAddedHeroIds()).containsExactly(6L);
    }
}
