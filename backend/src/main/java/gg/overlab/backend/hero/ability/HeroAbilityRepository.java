package gg.overlab.backend.hero.ability;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface HeroAbilityRepository extends JpaRepository<HeroAbility, Long> {

    boolean existsByHeroId(Long heroId);

    @Query("select distinct ability.hero.id from HeroAbility ability where ability.introducedAt > :since")
    Set<Long> findHeroIdsIntroducedAfter(@Param("since") Instant since);

    @EntityGraph(attributePaths = "hero")
    List<HeroAbility> findAllByHeroActiveTrueOrderByHeroNameAscSortOrderAsc();

    @EntityGraph(attributePaths = "hero")
    List<HeroAbility> findAllByHeroSlugOrderBySortOrderAsc(String heroSlug);

    boolean existsByHeroIdAndSlug(Long heroId, String slug);

    Optional<HeroAbility> findByHeroIdAndSlug(Long heroId, String slug);
}
