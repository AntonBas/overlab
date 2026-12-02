package gg.overlab.backend.collector.imports;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import gg.overlab.backend.collector.CollectorProperties;
import gg.overlab.backend.hero.Hero;
import gg.overlab.backend.hero.HeroRepository;
import gg.overlab.backend.hero.ability.HeroAbilityRepository;
import gg.overlab.backend.hero.perk.PerkRepository;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;

class HeroContentRetrySchedulerTest {

    private final HeroRepository heroRepository = mock(HeroRepository.class);
    private final HeroAbilityRepository abilityRepository = mock(HeroAbilityRepository.class);
    private final PerkRepository perkRepository = mock(PerkRepository.class);
    private final HeroContentImportService importService = mock(HeroContentImportService.class);

    private HeroContentRetryScheduler scheduler(boolean importPerks) {
        CollectorProperties properties = new CollectorProperties("https://overwatch.example", "agent",
                Duration.ZERO, null, null, false, importPerks, null, null, 3, null, List.of());
        return new HeroContentRetryScheduler(properties, heroRepository, abilityRepository, perkRepository,
                importService, Duration.ofDays(30));
    }

    private Hero hero(long id, String slug) {
        Hero hero = new Hero();
        hero.setId(id);
        hero.setSlug(slug);
        return hero;
    }

    @Test
    void retriesOnlyRecentHeroesWithoutAbilitiesAndPerks() {
        when(heroRepository.findAllByActiveTrueAndIntroducedAtAfter(any(Instant.class)))
                .thenReturn(List.of(hero(1, "empty"), hero(2, "with-ability"), hero(3, "with-perk")));
        when(abilityRepository.existsByHeroId(2L)).thenReturn(true);
        when(perkRepository.existsByHeroId(3L)).thenReturn(true);

        scheduler(true).run();

        verify(importService).startAsync(List.of("empty"));
    }

    @Test
    void doesNothingWhenEveryHeroHasContent() {
        when(heroRepository.findAllByActiveTrueAndIntroducedAtAfter(any(Instant.class)))
                .thenReturn(List.of(hero(2, "with-ability")));
        when(abilityRepository.existsByHeroId(2L)).thenReturn(true);

        scheduler(true).run();

        verify(importService, never()).startAsync(anyList());
    }

    @Test
    void doesNothingWhileImportIsDisabled() {
        scheduler(false).run();

        verify(heroRepository, never()).findAllByActiveTrueAndIntroducedAtAfter(any());
    }
}
