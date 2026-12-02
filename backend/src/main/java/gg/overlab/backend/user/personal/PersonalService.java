package gg.overlab.backend.user.personal;

import gg.overlab.backend.exception.core.BadRequestException;
import gg.overlab.backend.exception.core.EntityNotFoundException;
import gg.overlab.backend.gamemap.GameMap;
import gg.overlab.backend.common.UserScopedLock;
import gg.overlab.backend.gamemap.GameMapRepository;
import gg.overlab.backend.gamemap.MapMapper;
import gg.overlab.backend.hero.Hero;
import gg.overlab.backend.hero.HeroChangeBadgeLoader;
import gg.overlab.backend.hero.HeroChangeBadges;
import gg.overlab.backend.hero.HeroMapper;
import gg.overlab.backend.hero.HeroRepository;
import gg.overlab.backend.user.personal.dto.FavoritesDto;
import gg.overlab.backend.user.personal.dto.PreferencesDto;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class PersonalService {

    private static final String LOCK_SCOPE = "favorites";
    public static final int MAX_FAVORITES_PER_KIND = 200;

    private final UserFavoriteRepository favoriteRepository;
    private final UserPreferenceRepository preferenceRepository;
    private final HeroRepository heroRepository;
    private final UserScopedLock userScopedLock;
    private final GameMapRepository mapRepository;
    private final HeroMapper heroMapper;
    private final HeroChangeBadgeLoader badgeLoader;
    private final MapMapper mapMapper;

    @Transactional(readOnly = true)
    public FavoritesDto favorites(Long userId) {
        HeroChangeBadges badges = badgeLoader.load();
        return new FavoritesDto(
                favoriteRepository.findHeroFavorites(userId).stream()
                        .map(favorite -> heroMapper.toDto(favorite.getHero(), badges)).toList(),
                favoriteRepository.findMapFavorites(userId).stream()
                        .map(favorite -> mapMapper.toDto(favorite.getMap())).toList());
    }

    @Transactional
    public void addHeroFavorite(Long userId, String heroSlug) {
        Hero hero = findHero(heroSlug);
        userScopedLock.acquire(LOCK_SCOPE, userId);
        if (favoriteRepository.existsByUserIdAndHeroSlug(userId, heroSlug)) {
            return;
        }
        if (favoriteRepository.countByUserIdAndHeroIsNotNull(userId) >= MAX_FAVORITES_PER_KIND) {
            throw new BadRequestException("You can keep at most " + MAX_FAVORITES_PER_KIND + " favorite heroes");
        }
        UserFavorite favorite = new UserFavorite();
        favorite.setUserId(userId);
        favorite.setHero(hero);
        favoriteRepository.save(favorite);
    }

    @Transactional
    public void removeHeroFavorite(Long userId, String heroSlug) {
        favoriteRepository.deleteByUserIdAndHeroSlug(userId, heroSlug);
    }

    @Transactional
    public void addMapFavorite(Long userId, String mapSlug) {
        GameMap map = mapRepository.findBySlug(mapSlug)
                .orElseThrow(() -> new EntityNotFoundException("Map", mapSlug));
        userScopedLock.acquire(LOCK_SCOPE, userId);
        if (favoriteRepository.existsByUserIdAndMapSlug(userId, mapSlug)) {
            return;
        }
        if (favoriteRepository.countByUserIdAndMapIsNotNull(userId) >= MAX_FAVORITES_PER_KIND) {
            throw new BadRequestException("You can keep at most " + MAX_FAVORITES_PER_KIND + " favorite maps");
        }
        UserFavorite favorite = new UserFavorite();
        favorite.setUserId(userId);
        favorite.setMap(map);
        favoriteRepository.save(favorite);
    }

    @Transactional
    public void removeMapFavorite(Long userId, String mapSlug) {
        favoriteRepository.deleteByUserIdAndMapSlug(userId, mapSlug);
    }

    @Transactional(readOnly = true)
    public PreferencesDto preferences(Long userId) {
        return preferenceRepository.findById(userId).map(this::toDto)
                .orElseGet(() -> new PreferencesDto(null, null, null, null));
    }

    @Transactional
    public PreferencesDto savePreferences(Long userId, PreferencesDto request) {
        UserPreference preference = preferenceRepository.findById(userId).orElseGet(() -> {
            UserPreference created = new UserPreference();
            created.setUserId(userId);
            return created;
        });
        preference.setQueue(request.queue());
        preference.setPlatform(request.platform());
        preference.setRegion(request.region());
        preference.setTier(request.tier());
        return toDto(preferenceRepository.save(preference));
    }

    private Hero findHero(String heroSlug) {
        return heroRepository.findBySlug(heroSlug)
                .orElseThrow(() -> new EntityNotFoundException("Hero", heroSlug));
    }

    private PreferencesDto toDto(UserPreference preference) {
        return new PreferencesDto(preference.getQueue(), preference.getPlatform(), preference.getRegion(),
                preference.getTier());
    }
}
