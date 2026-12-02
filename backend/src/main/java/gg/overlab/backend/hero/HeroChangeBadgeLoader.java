package gg.overlab.backend.hero;

import gg.overlab.backend.common.NewBadge;
import gg.overlab.backend.hero.ability.HeroAbilityRepository;
import java.time.Instant;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class HeroChangeBadgeLoader {

    private final HeroRoleChangeRepository roleChangeRepository;
    private final HeroAbilityRepository abilityRepository;

    public HeroChangeBadges load() {
        Instant since = Instant.now().minus(NewBadge.WINDOW);
        return new HeroChangeBadges(roleChangeRepository.findHeroIdsChangedAfter(since),
                abilityRepository.findHeroIdsIntroducedAfter(since));
    }
}
