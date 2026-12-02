package gg.overlab.backend.hero;

import java.time.Instant;
import java.util.List;
import java.util.Set;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface HeroRoleChangeRepository extends JpaRepository<HeroRoleChange, Long> {

    List<HeroRoleChange> findAllByChangedAtGreaterThanAndChangedAtLessThanEqualOrderByChangedAtDesc(
            Instant after, Instant until);

    @Query("select distinct entry.hero.id from HeroRoleChange entry where entry.changedAt > :since")
    Set<Long> findHeroIdsChangedAfter(@Param("since") Instant since);
}
