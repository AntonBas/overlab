package gg.overlab.backend.seo;

import gg.overlab.backend.exception.core.EntityNotFoundException;
import gg.overlab.backend.gamemap.MapService;
import gg.overlab.backend.gamemap.dto.MapDto;
import gg.overlab.backend.guide.GuideService;
import gg.overlab.backend.guide.dto.GuideDto;
import gg.overlab.backend.hero.HeroService;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.stereotype.Service;

@Service
public class SeoPageResolver {

    static final String SITE_NAME = StaticSeoPage.SITE_NAME;

    private static final int MIN_DESCRIPTION_LENGTH = 90;
    private static final int MAX_DESCRIPTION_LENGTH = 160;
    private static final Pattern SENTENCE_BREAK = Pattern.compile("(?<=[.!?])\\s+");
    private static final String DATA_SOURCE_SENTENCE = " Numbers from Blizzard public data.";
    private static final Pattern PAGE_PATH =
            Pattern.compile("^/(heroes|maps|guides)/([A-Za-z0-9-]+)(?:/(perks|counters|maps|guides)"
                    + "(?:/(strong-against|struggles-against|synergies)(?:/[A-Za-z0-9-]+)?)?)?$");

    private final HeroService heroService;
    private final MapService mapService;
    private final GuideService guideService;
    private final SiteUrl siteUrl;
    private final SeoContentBuilder contentBuilder;

    public SeoPageResolver(HeroService heroService, MapService mapService, GuideService guideService,
                           SiteUrl siteUrl, SeoContentBuilder contentBuilder) {
        this.heroService = heroService;
        this.mapService = mapService;
        this.guideService = guideService;
        this.siteUrl = siteUrl;
        this.contentBuilder = contentBuilder;
    }

    public static String cacheKey(String requestedPath) {
        return normalize(requestedPath);
    }

    public Optional<SeoPage> resolve(String requestedPath) {
        String path = normalize(requestedPath);
        Optional<StaticSeoPage> fixed = StaticSeoPage.find(path);
        if (fixed.isPresent()) {
            if ("/guides".equals(path) && contentBuilder.guideHub().isEmpty()) {
                return Optional.empty();
            }
            return fixed.map(this::staticPage);
        }
        Matcher matcher = PAGE_PATH.matcher(path);
        if (!matcher.matches()) {
            return Optional.empty();
        }
        String section = matcher.group(1);
        String key = matcher.group(2);
        if (matcher.group(4) != null && !"counters".equals(matcher.group(3))) {
            return Optional.empty();
        }
        if (matcher.group(3) != null) {
            return switch (section) {
                case "heroes" -> heroSubPage(key, matcher.group(3), matcher.group(4));
                case "maps" -> "guides".equals(matcher.group(3)) ? mapGuidesPage(key) : Optional.empty();
                default -> Optional.empty();
            };
        }
        return switch (section) {
            case "heroes" -> heroPage(key);
            case "maps" -> mapPage(key);
            default -> guidePage(key);
        };
    }

    static String normalize(String path) {
        if (path == null || path.isBlank()) {
            return "/";
        }
        String trimmed = path.length() > 1 && path.endsWith("/") ? path.substring(0, path.length() - 1) : path;
        return trimmed.startsWith("/") ? trimmed : "/" + trimmed;
    }

    private SeoPage staticPage(StaticSeoPage page) {
        List<String> data = switch (page.path()) {
            case "/" -> List.of(websiteData(), datasetData(page));
            default -> List.of(breadcrumbs(page.path(), page.heading()));
        };
        return new SeoPage(page.path(), page.title(), page.description(), "website", page.heading(), data,
                staticSections(page.path()));
    }

    private List<SeoSection> staticSections(String path) {
        return switch (path) {
            case "/maps" -> contentBuilder.mapList();
            case "/guides" -> contentBuilder.guideHub();
            case "/privacy", "/terms", "/cookies", "/business" -> List.of();
            case "/" -> contentBuilder.statsOverview();
            case "/counters" -> contentBuilder.countersOverview();
            case "/perks" -> contentBuilder.perksOverview();
            case "/changes" -> contentBuilder.changesOverview();
            default -> contentBuilder.heroList();
        };
    }

    private Optional<SeoPage> heroPage(String slug) {
        return heroService.findAll().stream().filter(hero -> hero.slug().equals(slug)).findFirst().map(hero -> {
            String path = "/heroes/" + hero.slug();
            String description = heroDescription(hero.name(), contentBuilder.named(hero.description()));
            return new SeoPage(path, hero.name() + " stats, perks, counters and best maps", description,
                    "website", hero.name(),
                    List.of(breadcrumbs(path, hero.name(), "/heroes", "Heroes")), contentBuilder.heroDetails(hero),
                    imagePath(hero.portraitUrl()), imagePath(hero.portraitUrl()) != null);
        });
    }

    private Optional<SeoPage> heroSubPage(String slug, String kind, String counterTab) {
        return heroService.findAll().stream().filter(hero -> hero.slug().equals(slug)).findFirst().flatMap(hero -> {
            List<SeoSection> sections = switch (kind) {
                case "perks" -> contentBuilder.heroPerks(hero);
                case "counters" -> counterTab == null
                        ? contentBuilder.heroCounters(hero)
                        : contentBuilder.heroCounterTab(hero, counterTab);
                case "guides" -> contentBuilder.heroGuides(hero);
                default -> contentBuilder.heroMaps(hero);
            };
            if (sections.isEmpty()) {
                return Optional.<SeoPage>empty();
            }
            String path = "/heroes/" + hero.slug() + "/" + kind + (counterTab == null ? "" : "/" + counterTab);
            String name = hero.name();
            String title = switch (kind) {
                case "perks" -> name + " perks: best Minor and Major perks";
                case "counters" -> counterTab == null ? contentBuilder.relationsTitle(hero)
                        : counterTabTitle(name, counterTab);
                case "guides" -> name + " guides: spots, setups and tips";
                default -> "Best and worst maps for " + name;
            };
            String description = switch (kind) {
                case "perks" -> "Best Overwatch " + name + " perks: every Minor and Major perk with a description,"
                        + " a rating and why it is worth taking.";
                case "counters" -> counterTab == null
                        ? countersDescription(name, contentBuilder.hasSynergies(hero))
                        : counterTabDescription(name, counterTab);
                case "guides" -> "Overwatch " + name + " video guides: spots, setups, ultimates and tips for every"
                        + " map.";
                default -> "Best and worst Overwatch maps for " + name + ": win and pick rate on every map"
                        + " compared with " + name + "'s average.";
            };
            String heading = switch (kind) {
                case "perks" -> name + " perks";
                case "counters" -> counterTab == null ? contentBuilder.relationsTitle(hero)
                        : counterTabTitle(name, counterTab);
                case "guides" -> name + " guides";
                default -> name + " maps";
            };
            String crumb = switch (kind) {
                case "perks" -> "Perks";
                case "counters" -> "Counters";
                case "guides" -> "Guides";
                default -> "Maps";
            };
            List<String[]> crumbs = new ArrayList<>(List.of(new String[] {SITE_NAME, "/"},
                    new String[] {"Heroes", "/heroes"},
                    new String[] {name, "/heroes/" + hero.slug()}));
            if (counterTab == null) {
                crumbs.add(new String[] {crumb, path});
            } else {
                crumbs.add(new String[] {crumb, "/heroes/" + hero.slug() + "/counters"});
                crumbs.add(new String[] {counterTabTitle(name, counterTab), path});
            }
            String canonicalPath = counterTab == null ? path : "/heroes/" + hero.slug() + "/counters";
            return Optional.of(new SeoPage(canonicalPath, title, plain(description), "website", heading,
                    List.of(breadcrumbList(crumbs)),
                    sections, imagePath(hero.portraitUrl()), imagePath(hero.portraitUrl()) != null));
        });
    }

    private static String countersDescription(String name, boolean hasSynergies) {
        String lead = "Overwatch " + name + " counters: the heroes " + name + " is strong against";
        return hasSynergies
                ? lead + ", the heroes that counter " + name + " and who works well with " + name + "."
                : lead + " and the heroes that counter " + name + ".";
    }

    private static String counterTabTitle(String name, String counterTab) {
        return switch (counterTab) {
            case "strong-against" -> "Heroes " + name + " is strong against";
            case "struggles-against" -> "Heroes that counter " + name;
            default -> name + " synergies";
        };
    }

    private static String counterTabDescription(String name, String counterTab) {
        return switch (counterTab) {
            case "strong-against" -> "Overwatch " + name + " counters: the heroes " + name + " is strong against"
                    + " and why.";
            case "struggles-against" -> "Overwatch heroes that counter " + name + ": who " + name + " struggles"
                    + " against and why.";
            default -> "Overwatch " + name + " synergies: the heroes that work well with " + name + " and why.";
        };
    }

    private Optional<SeoPage> mapGuidesPage(String slug) {
        try {
            MapDto map = mapService.getBySlug(slug);
            List<SeoSection> sections = contentBuilder.mapGuides(map);
            if (sections.isEmpty()) {
                return Optional.empty();
            }
            String path = "/maps/" + map.slug() + "/guides";
            String description = "Overwatch " + map.name() + " video guides: spots, setups, ultimates and tips for"
                    + " every hero on this map.";
            return Optional.of(new SeoPage(path, map.name() + " guides: spots, setups and tips", plain(description),
                    "website", map.name() + " guides",
                    List.of(breadcrumbList(List.of(new String[] {SITE_NAME, "/"}, new String[] {"Maps", "/maps"},
                            new String[] {map.name(), "/maps/" + map.slug()},
                            new String[] {"Guides", path}))),
                    sections));
        } catch (EntityNotFoundException exception) {
            return Optional.empty();
        }
    }

    private Optional<SeoPage> mapPage(String slug) {
        try {
            MapDto map = mapService.getBySlug(slug);
            String path = "/maps/" + map.slug();
            String modePart = map.mode() == null ? "" : " " + contentBuilder.modeLabel(map.mode());
            String description = map.name() + " Overwatch" + modePart + " map: win, pick and ban rates of every hero"
                    + " on it, plus the best and worst picks. Updated from Blizzard public data.";
            String imagePath = imagePath(map.imageUrl());
            return Optional.of(new SeoPage(path, map.name() + " map: hero win and pick rates", description,
                    "website", map.name(), List.of(breadcrumbs(path, map.name(), "/maps", "Maps")),
                    contentBuilder.mapDetails(map), imagePath));
        } catch (EntityNotFoundException exception) {
            return Optional.empty();
        }
    }

    private String imagePath(String url) {
        return url == null || url.isBlank() || url.endsWith(".svg") || !url.startsWith("/") ? null : url;
    }

    private Optional<SeoPage> guidePage(String key) {
        try {
            return Optional.of(toGuidePage(guideService.getPublishedByPath(key)));
        } catch (EntityNotFoundException exception) {
            return Optional.empty();
        }
    }

    private SeoPage toGuidePage(GuideDto guide) {
        String path = "/guides/" + guide.path();
        String mapPart = guide.mapName() == null ? "" : " for " + guide.mapName();
        String description = plain(guide.title() + ": a short " + guide.heroName() + " video guide" + mapPart + ".");
        return new SeoPage(path, guide.title(), description, "video.other", guide.title(),
                List.of(breadcrumbs(path, guide.title(), "/heroes/" + guide.heroSlug(), guide.heroName()),
                        videoData(guide, path, description)),
                guide.description() == null || guide.description().isBlank() ? List.of()
                        : List.of(new SeoSection("About this guide",
                                List.of(SeoItem.plain(SeoContentBuilder.readable(guide.description()))))));
    }

    private String heroDescription(String name, String detail) {
        StringBuilder description = new StringBuilder(name + " Overwatch guide.");
        for (String sentence : SENTENCE_BREAK.split(detail == null ? "" : detail)) {
            if (sentence.isBlank() || description.length() + sentence.length() + 1 > MAX_DESCRIPTION_LENGTH) {
                break;
            }
            description.append(' ').append(sentence);
        }
        return description.length() >= MIN_DESCRIPTION_LENGTH ? description.toString()
                : name + " Overwatch stats: win, pick and ban rates, perks, counters and best maps."
                        + DATA_SOURCE_SENTENCE;
    }

    String plain(String text) {
        String readable = SeoContentBuilder.readable(text);
        return readable.length() > MAX_DESCRIPTION_LENGTH
                ? readable.substring(0, MAX_DESCRIPTION_LENGTH - 1).stripTrailing() + "…" : readable;
    }

    private String websiteData() {
        return "{\"@context\":\"https://schema.org\",\"@type\":\"WebSite\",\"name\":" + JsonText.quote(SITE_NAME)
                + ",\"url\":" + JsonText.quote(siteUrl.absolute("/")) + "}";
    }

    private String datasetData(StaticSeoPage page) {
        return "{\"@context\":\"https://schema.org\",\"@type\":\"Dataset\",\"name\":"
                + JsonText.quote("Overwatch hero win, pick and ban rates")
                + ",\"description\":" + JsonText.quote(page.description())
                + ",\"url\":" + JsonText.quote(siteUrl.absolute(page.path()))
                + ",\"isAccessibleForFree\":true"
                + ",\"variableMeasured\":[\"Win rate\",\"Pick rate\",\"Ban rate\"]"
                + ",\"creator\":{\"@type\":\"Organization\",\"name\":" + JsonText.quote(SITE_NAME)
                + ",\"url\":" + JsonText.quote(siteUrl.absolute("/")) + "}}";
    }

    private String breadcrumbs(String path, String title) {
        return breadcrumbList(List.of(new String[] {SITE_NAME, "/"}, new String[] {title, path}));
    }

    private String breadcrumbs(String path, String title, String parentPath, String parentTitle) {
        return breadcrumbList(List.of(new String[] {SITE_NAME, "/"}, new String[] {parentTitle, parentPath},
                new String[] {title, path}));
    }

    private String breadcrumbList(List<String[]> trail) {
        StringBuilder items = new StringBuilder();
        for (int index = 0; index < trail.size(); index++) {
            if (index > 0) {
                items.append(',');
            }
            items.append("{\"@type\":\"ListItem\",\"position\":").append(index + 1)
                    .append(",\"name\":").append(JsonText.quote(trail.get(index)[0]))
                    .append(",\"item\":").append(JsonText.quote(siteUrl.absolute(trail.get(index)[1]))).append('}');
        }
        return "{\"@context\":\"https://schema.org\",\"@type\":\"BreadcrumbList\",\"itemListElement\":["
                + items + "]}";
    }

    private String videoData(GuideDto guide, String path, String description) {
        StringBuilder json = new StringBuilder("{\"@context\":\"https://schema.org\",\"@type\":\"VideoObject\"")
                .append(",\"name\":").append(JsonText.quote(guide.title()))
                .append(",\"description\":").append(JsonText.quote(description))
                .append(",\"thumbnailUrl\":").append(JsonText.quote(
                        "https://i.ytimg.com/vi/" + guide.youtubeId() + "/hqdefault.jpg"))
                .append(",\"embedUrl\":").append(JsonText.quote(
                        "https://www.youtube-nocookie.com/embed/" + guide.youtubeId()))
                .append(",\"url\":").append(JsonText.quote(siteUrl.absolute(path)));
        if (guide.createdAt() != null) {
            json.append(",\"uploadDate\":").append(JsonText.quote(guide.createdAt().toString()));
        }
        return json.append('}').toString();
    }
}
