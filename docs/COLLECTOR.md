# Statistics collector

How the site gets its numbers. Back to the [README](../README.md).

The collector is a scheduled backend job. It reads Blizzard's public hero statistics page, pauses between requests, and saves a snapshot for every filter combination (mode, platform, region, rank, map). It is the only part of the system that talks to Blizzard; user requests never do.

## Jobs

Jobs are defined in `backend/src/main/resources/collector.yaml`. Scheduled, startup, manual and chained runs all use one single-threaded collector executor (queue of 4). They never use the shared scheduler threads, so a long run cannot delay token cleanup or retention. If the queue is full, the run is recorded as failed and can be started again.

**Chained jobs.** A job with `after: <job name>` instead of `cron` is chained:

- it starts when the job it follows saved new rows;
- it skips itself if its last successful run is younger than `min-interval` (the check allows for the previous run having finished later in the day: up to 6 hours, never more than a quarter of the interval);
- the admin panel shows it as "After ... finds changes";
- runs started by a patch are not chained, because a patch already runs every job.

**PC, Europe**

| Job | What it collects | How often |
|---|---|---|
| `daily-overview` | All ranks for Competitive and the overview for Quick Play, all maps combined | On schedule |
| `daily-maps` | Every map, rank `ALL`, both queues (about 62 requests) | After `daily-overview` found changes, at most once per 2 days |
| `weekly-maps` | Every map and every rank from Bronze to Grandmaster for Competitive (about 248 requests, roughly 12 minutes with the 3 s pause) | After `daily-overview` found changes, at most once per 7 days |

**PC, Americas and Asia**

| Job | What it collects | How often |
|---|---|---|
| `daily-other-regions` | Both regions, both queues, rank `ALL`, all maps combined | On schedule |
| `other-regions-ranks` | Both regions, Competitive, every rank (16 requests), all maps combined | After `daily-other-regions` |
| `americas-maps` | Americas, every map, rank `ALL`, both queues (62 requests) | After `daily-other-regions`, at most once per 2 days |
| `asia-maps` | The same for Asia | At most once per 7 days: the sample is smaller and the numbers change slower |
| `americas-rank-maps` | Americas, every map and every rank for Competitive (248 requests, about 12 minutes) | At most once per 7 days. Not started by a patch (`run-on-patch: false`) |

**Console**

| Job | What it collects | How often |
|---|---|---|
| `daily-console` | Every region, both queues, rank `ALL`, all maps combined | On schedule |
| `console-ranks` | Europe and Americas, Competitive, every rank, all maps combined | After `daily-console` |
| `console-asia-ranks` | The same for Asia | At most once per 7 days |

Maps and rank-by-map for Console, and rank-by-map for Asia, are not collected: the samples are too small to be reliable.

To run one job when the backend starts:

```bash
COLLECTOR_STARTUP_JOB=daily-overview ./gradlew bootRun
```

## What the site shows by default

**Which filters are enabled.** `GET /api/stats/coverage` lists which platform, region and queue combinations have ranks (`tiers`, all maps combined) and which have maps (`mapTiers`). It is read from `snapshot_checks` and cached with the other statistics. The statistics, map, hero and changes pages use it to enable only the filters that have data, so a new job in `collector.yaml` needs no frontend change. While the request is loading or failing, the pages fall back to the old rule: ranks and maps only for PC in Europe.

**Which region is shown.** The first match in this list wins:

1. the region saved in the browser after the visitor picked one (`localStorage` key `overlab.region`);
2. the default region from the visitor's profile;
3. the region of the browser time zone (`frontend/src/features/stats/region.ts`): the Americas, including Oceania, for `America/*` and `Australia/*`; Asia for `Asia/*` except the Middle East, the Caucasus and Russia; Europe for the rest;
4. Europe.

The header has a region switch that works on every page. For a signed-in visitor it also saves the choice as the profile's default region. The hero page and the hero history chart follow it; the statistics, map and changes pages read it when the address has no `region` parameter. So an address without `region` means "the visitor's own region".

## Reliability

- The collector retries temporary Blizzard errors and uses connect and read timeouts.
- A response that looks wrong (too few heroes, percentages outside 0-100, unknown roles, duplicates) is rejected instead of stored.
- Every run is recorded in `collector_runs` with its status (`SUCCESS`, `PARTIAL` or `FAILED`), requests, failures and rows.
- Counters are saved after every request, so a run interrupted by a restart (marked `FAILED`, "Interrupted by a backend restart") still shows how far it got.
- A job never runs twice at the same time.

## What is stored

One row per hero for every combination of mode (Quick Play or Competitive), platform, region, rank and map. A row has win rate, pick rate, ban rate (Competitive only), the capture time, the game format and the source (`COLLECTOR` or `ARCHIVE`).

- **Only real changes.** A snapshot is stored only when its numbers differ from the previous snapshot of the same combination (a hash of every hero's win, pick and ban rate is compared). An unchanged run only moves `last_checked_at` in the `snapshot_checks` table.
- **ETag.** `snapshot_checks` also keeps the last Blizzard `ETag`. The next request sends it as `If-None-Match`, and a `304` answer skips parsing and storage altogether.
- **Freshness.** Pages show the check time ("Checked 5 hours ago") and, from `GET /api/stats/freshness`, when Blizzard last changed the numbers. History charts are extended to the last check.
- **Thinning.** Snapshots are kept as captured. Older than 180 days, they are thinned weekly to the latest snapshot of each combination in every UTC week. The deletion runs one week at a time in separate transactions, so it never holds a long lock.
- **Cache.** Responses are cached in Redis, and the caches are cleared after every run that saved rows.

**Not stored:**

- anything before the first collector run (Blizzard publishes only current values, and the Internet Archive holds too few copies of the data endpoint to import);
- individual matches and players;
- the game format is not detected automatically, because the Blizzard response does not contain it.

## Game format

The game format stored with every snapshot (`FIVE_VS_FIVE` or `SIX_VS_SIX`) is set with `COLLECTOR_GAME_FORMAT`. Change it by hand when the game switches format. Every statistics, history and comparison query reads only snapshots of the format of the most recent snapshot, so after the switch the site shows the new format and the old numbers stay in the database without mixing into charts.

## Quarantine: protection from bad data

Every snapshot is checked after validation. Suspicious ones are quarantined instead of stored.

**Pick rate sum.** Pick rates should add up to about 500 (5v5) or 600 (6v6). The sum is judged only for responses with at least 10 heroes.

- more than 3% off: counted in `collector_suspicious_snapshots_total`;
- more than 10% off: quarantined (real data has stayed within 3.5%).

A sum that stays wrong keeps the combination quarantined until the data is fixed or `COLLECTOR_GAME_FORMAT` matches the game again.

**Mass jump.** If at least half of the heroes jumped by more than 5 points in win rate or 8 points in pick rate against the previous snapshot of the same filters, the response is quarantined. It is stored only when the next run returns the same numbers (a real change after a large patch). Single heroes that jump are only counted in `collector_outliers_total` and logged.

**What quarantine means.**

- The snapshot is not stored, and the previous numbers stay on the site.
- The ETag is not saved, so the next run fetches the full response again.
- The request counts as rejected in the run history (the error summary says why), in `collector_rejected_snapshots_total` (which has an alert), and in `collector_quarantined_snapshots_total{reason}` (`pick_rate_sum` or `mass_jump`).

## New heroes, maps and role changes

- **New hero or map.** Counted in `collector_new_heroes_total` and `collector_new_maps_total` and logged as a warning. A new map needs an image in the admin panel.
- **Map list.** Jobs that collect `EACH` map first read the map list from Blizzard's rates page (`BlizzardRatesPageClient`, `MapListParser`). Maps missing in the database are created with their name and game mode, and a known map without a mode gets it. Names you edited are not touched.
- **Role change.** A hero whose role differs from the stored one is logged, counted in `collector_role_changes_total` and written to `hero_role_changes`. The role of past snapshots is not stored, so the site shows the new role everywhere. `/api/stats/compare` adds `roleChange` to a hero who moved between the two snapshots, and the changes page shows a "Role changed" tag.
- **Heroes without content.** Every day at 03:50 (`collector.hero-content-retry.cron`) heroes found in the last 30 days (`collector.hero-content-retry.window`) that still have no abilities and no perks are imported again, because Blizzard may publish the hero page after the hero appears in the statistics. Runs only with `COLLECTOR_IMPORT_PERKS=true`.
- **"New" tag.** A hero found after the very first collection, and a perk or ability added to a hero that already had some, get `introduced_at`. For 14 days (`NewBadge.WINDOW`) the API sets `recentlyAdded`, and the site shows a "New" tag (statistics table, heroes list, hero page, abilities, perks). Everything created by the first collection or the first import of a hero is not tagged.
- **Hero status tags.** A hero shows at most one status for 14 days, the strongest wins: a new hero ("New"), then a hero that moved to another role (a row in `hero_role_changes`; its abilities changing is implied), then a hero that already existed but gained an ability (a replaced ability counts, a changed description does not, `recentlyReworked`). Perks never set a status. The API sets `recentlyAdded`, `recentlyRoleChanged` and `recentlyReworked` so that only one is true. The statistics table shows a small coloured label (NEW, ROLE, REWORK), the heroes list a diagonal ribbon on the tile, the hero page a text tag.

## Admin endpoints

All need the `ADMIN` role.

| Endpoint | Description |
|---|---|
| `GET /api/admin/collector/jobs` | Configured jobs |
| `POST /api/admin/collector/jobs/{name}/run` | Start a job now (202, 409 if it is already running) |
| `GET /api/admin/collector/runs` | Latest 50 runs |
| `POST /api/admin/collector/perks/import` | Import perks from the Blizzard hero pages in the background (202; 400 while `COLLECTOR_IMPORT_PERKS` is off, 409 if already running) |
| `POST /api/admin/collector/patches/import` | Import new balance patches from the Blizzard patch notes page in the background, using the collector queue and pause (202 `{started}`; 409 when an import is already running or the queue is full) |

## Metrics and alerts

Prometheus gets these metrics:

- requests and rows: `collector_requests_total`, `collector_rows_saved_total`, `collector_unchanged_snapshots_total`;
- data quality: `collector_rejected_snapshots_total`, `collector_suspicious_snapshots_total`, `collector_quarantined_snapshots_total`, `collector_outliers_total`;
- new things: `collector_new_heroes_total`, `collector_new_maps_total`, `collector_role_changes_total`;
- timing: `collector_job_duration_seconds`, `collector_last_success_timestamp_seconds`, `collector_last_change_timestamp_seconds{queue}`;
- platform alerts: `audit_write_failed_total`, `cache_fallback_total`, `mail_dropped_total`.

The Grafana dashboard "Overlab: collector and API" is provisioned from `docker/grafana/dashboards/`. Grafana alerts (`docker/grafana/provisioning/alerting/`) fire for a stopped collector, rejected responses, a new hero, a new map and a role change. The Telegram and email contact points come from environment variables, see [Deployment](DEPLOY.md).
