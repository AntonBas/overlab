package gg.overlab.backend.collector.imports;

import gg.overlab.backend.collector.CollectorProperties;
import gg.overlab.backend.hero.Hero;
import gg.overlab.backend.hero.HeroRepository;
import gg.overlab.backend.hero.ability.HeroAbilityRepository;
import gg.overlab.backend.hero.perk.PerkRepository;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Retries the perk and ability import for recently discovered heroes that still have neither, for example because
 * Blizzard published the hero page after the hero appeared in the statistics.
 */
@Slf4j
@Component
public class HeroContentRetryScheduler {

    private final CollectorProperties properties;
    private final HeroRepository heroRepository;
    private final HeroAbilityRepository abilityRepository;
    private final PerkRepository perkRepository;
    private final HeroContentImportService importService;
    private final Duration window;

    public HeroContentRetryScheduler(CollectorProperties properties, HeroRepository heroRepository,
                                     HeroAbilityRepository abilityRepository, PerkRepository perkRepository,
                                     HeroContentImportService importService,
                                     @Value("${collector.hero-content-retry.window:30d}") Duration window) {
        this.properties = properties;
        this.heroRepository = heroRepository;
        this.abilityRepository = abilityRepository;
        this.perkRepository = perkRepository;
        this.importService = importService;
        this.window = window;
    }

    @Scheduled(cron = "${collector.hero-content-retry.cron:0 50 3 * * *}")
    public void run() {
        if (!properties.importPerks()) {
            return;
        }
        List<String> slugs = heroRepository.findAllByActiveTrueAndIntroducedAtAfter(Instant.now().minus(window))
                .stream()
                .filter(hero -> !abilityRepository.existsByHeroId(hero.getId())
                        && !perkRepository.existsByHeroId(hero.getId()))
                .map(Hero::getSlug)
                .toList();
        if (slugs.isEmpty()) {
            return;
        }
        log.info("Retrying the perk and ability import for heroes without content: {}", slugs);
        try {
            importService.startAsync(slugs);
        } catch (RuntimeException exception) {
            log.warn("Hero content retry was not started: {}", exception.getMessage());
        }
    }
}
