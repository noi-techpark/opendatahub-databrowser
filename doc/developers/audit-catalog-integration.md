<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: CC0-1.0
-->

# Audit of the catalog integration

Scope: `feat/catalog-integration` against `main` (19 commits, 799 files, +79,005 / -4,191), read on
2026-11-28. Bar: the "Quality bar" of the Open Data Hub catalog `CLAUDE.md` and the owner's demand that the
format adapter be "understandable, extendible, isolated, maintainable and declarative, no code magic".
Paths are relative to `databrowser/src/`. Nothing was changed; no test was run.

## 1. The manual patterns on `main`

- **A view is data.** `config/<domain>/<name>/` holds `<name>.config.ts`, `.route.ts`, `.listView.ts`,
  `.detailView.ts`, `.operations.ts`; a list view is an array of `{ title, component: CellComponent.X,
  class, objectMapping, params }`, shared columns come from named builders (`config/builder/`).
- **Cells are registered once**: the `CellComponent` enum and `registerCellComponents.ts` (alphabetical),
  drawn by `ComponentRenderer`. A cell receives values and never fetches.
- **Small composables compose.** `TableView.vue` (125 lines) calls `useTableLoad` (data, cols, rows,
  permissions); `TableContent.vue` (126) only renders; the detail is `MainAndSubCategories`.
- **State**: one Pinia store per concern; filters, sort, page and language in the route query.
- **Size and controls**: nearly every `.vue` is under 200 lines; `src/components/*Custom` are the only form
  controls. `guideline.md`: reuse `src/components/`, no `any`, no fetching in components, all text in `en.json`.
- **Tests** cover pure logic only.

The branch honours much of this: `viewRegistry.ts` is an exact-key table; viewers reuse `TableContent`,
`TableFooter`, `ToolBox` and `MainAndSubCategories`; transit generates columns and detail configs from the
service descriptor; every body keeps its state in the URL.

## 2. Viewer selection

### 2.1 How a viewer is chosen today

`catalogContextStore.ts:60` calls `resolveViewer(distribution)` (`viewers/registry.ts:61-77`): filter the
`viewers` array by `match.standard`, take the **first** whose `natures`, `mediaTypes` and `entities` lists
accept the distribution (`registry.ts:44-54`). Selection logic lives in all of these places:

| # | Where | What it decides | How |
|---|---|---|---|
| 1 | `viewers/registry.ts:44-77` | viewer of a distribution | predicate over optional lists, first match |
| 2 | `viewers/*/index.ts` | each viewer's `match` | declared, but split over five files |
| 3 | `viewers/distributionKind.ts:13-50` | "entity" of a realtime feed | alias table, then **last path segment of `accessURL`** |
| 4 | `viewers/realtime/useRealtimeFeed.ts:26-33`, `gtfsRt.ts:137`, `siri.ts:188` | vehicles, trips or alerts view; decoder | re-derives entity and media type, defaults to `'vehicles'` |
| 5 | `viewers/realtime/RealtimeBody.vue:45,93,132-140` | which table and columns | `entity === ...` ternaries in the template |
| 6 | `viewers/timeseries/seriesRecord.ts:11-19`, `index.ts:40` | series page or station detail | **shape of the record id** |
| 7 | `live/liveFeed.ts:53-78` | which feed the home map can draw | second hand-written standard, entity and media switch |
| 8 | `home/resolveUrl.ts:22,49-52` | pasted URL is a realtime feed | hard-coded `['gtfs-rt','siri']` |
| 9 | `home/selectionActions.ts:42` | "Show in charts" on a selection | identity compare with `timeseriesStationsViewer` |
| 10 | `timeseries/charts/useSeriesDistributions.ts:22-37` | chartable, and "filtered" | `capabilities.charts`; **`accessURL` has a query** |
| 11 | `viewers/shell/viewerCapabilities.ts:37-41`, `registry.ts:38-39` | capabilities of a legacy path route | first viewer of the family, so array order |
| 12 | `pages/datasets/DatasetBaseLayout.vue:53`, `catalog/datasetOptions.ts:44-47`, `catalog/distributionRoute.ts:48` | configured body or not | `viewer.family != null` |
| 13 | `viewers/transit/useTransitContext.ts:58`, `listConfig.ts:45`, `detailConfig.ts:103` | a type is a NeTEx node | "has a column of type `xml`" |

### 2.2 Answers

- **One visible declaration per format?** No. A reader must open `registry.ts`, five `index.ts` files and
  `distributionKind.ts`, then follow the entity into `RealtimeBody.vue`. GTFS and NeTEx are produced by a
  `.map()` (`transit/index.ts:28-36`) and GTFS-RT and SIRI share anonymous lists (`realtime/index.ts:19`).
- **Does selection depend on URL shapes, path segments, ids or ordering?** Yes: path segments (row 3), id
  shape (row 6), query presence (row 10), array order (rows 1 and 11; a test forbids overlap on standard and
  nature only, `registry.test.ts:55`, not on media type or entity).
- **One module and one registry line for a new format?** No. A viewer with cells also edits the
  `CellComponent` enum and `cellComponents/plugins/registerCellComponents.ts:72-85` (which now imports from
  `viewers/`), row actions edit `datasets/ui/tableView/rowActions/registerRowActions.ts`, a live map layer
  edits `live/liveFeed.ts`, pasted URLs edit `home/resolveUrl.ts:22`, and an API family widens the
  `'content' | 'timeseries'` union in `catalog/adapters.ts:22`. `doc/developers/viewers.md` §4 claims
  "nothing else changes"; that is not true today.
- The lint rule against standard comparisons covers only `datasets/**` and `pages/**`
  (`eslint.config.js`), so rows 7 and 8 pass it.

### 2.3 Target: one declarative table

One file, `viewers/registry.ts`, holds every row. A row is an exact key of catalog facts and the body it
opens with its declared parameters. Lookup is string equality, as in `viewRegistry.ts`; `*` is written
explicitly; two rows with one key fail a test.

```ts
export const viewerTable: readonly ViewerRow[] = [
  // standard                  nature      entity             mediaType                   viewer
  { standard: 'opendatahub-content',    nature: '*',        entity: '*', mediaType: '*', viewer: content },
  { standard: 'opendatahub-timeseries', nature: 'static',   entity: '*', mediaType: '*', viewer: timeseriesStations },
  { standard: 'opendatahub-timeseries', nature: 'realtime', entity: '*', mediaType: '*', viewer: timeseriesSeries },
  { standard: 'gtfs-rt', nature: 'realtime', entity: 'VehiclePosition', mediaType: 'application/json',       viewer: realtimeVehicles(gtfsRtJson) },
  { standard: 'gtfs-rt', nature: 'realtime', entity: 'VehiclePosition', mediaType: 'application/x-protobuf', viewer: realtimeVehicles(gtfsRtProtobuf) },
  { standard: 'gtfs-rt', nature: 'realtime', entity: 'TripUpdate',      mediaType: 'application/json',       viewer: realtimeTrips(gtfsRtJson) },
  // ... Alert, SIRI VM / ET / SX in XML and JSON, one row each
  { standard: 'gbfs',  nature: '*',      entity: '*', mediaType: 'application/json', viewer: gbfs },
  { standard: 'gtfs',  nature: 'static', entity: '*', mediaType: '*',                viewer: transitViewer },
  { standard: 'netex', nature: 'static', entity: '*', mediaType: '*',                viewer: transitViewer },
];
```

- `resolveViewer` is exact lookups (full key, then the declared `*` columns) with the same `unsupported-*`
  states: no predicate, no order.
- A viewer keeps `id`, `body`, `capabilities` and declares what rows 7 to 11 infer: `liveLayer` (the home
  map's decoder), `recordKinds`, `family`, and its `cells`, `rowActions` and lenses, registered by one loop
  so `cellComponents/` and `datasets/` stop importing `viewers/`. Realtime bodies get `entity` and `format`
  as props; `distributionKind.ts`, `FormatOf` and the `?? 'vehicles'` default go away.
- Rows 7 to 10 read the table instead of comparing standards or viewer identity; the lint rule then covers
  all of `src/` except `registry.ts`.

### 2.4 Catalog contract questions (flagged, not invented)

1. **`standard.entity` is free text** (`catalog.openapi.yaml:2026-2032`), required only for content and
   timeseries. Needed: required and enumerated for `gtfs-rt` and `siri`, one spelling each (the seeds
   already carry them). That removes the alias table and the path fallback (`distributionKind.ts:13-32`).
2. **GBFS is registered `static`** (catalog `seed/i-bike-sharing.yaml:7`) while the viewer polls it
   (`gbfs/index.ts:7-8`): the seed says `realtime`, or the contract states what `static` means here.
3. **`derived` nature** is in `catalog/types.ts:21` but not in the contract (`static|realtime|archive`).
4. **`mediaType` normal form**: lower-cased and stripped in two places (`distributionKind.ts:8`,
   `liveFeed.ts:64`). The contract promises the bare type, or the catalog client normalises once.
5. **"Filtered" timeseries distributions** are guessed from an `accessURL` query (row 10). ADR 0021 keeps
   upstream filters out of the catalog, so the charts page needs another fact or drops the preference.
6. **Series or station record** (row 6) is an app routing question: give the series page an explicit
   record form (a declared prefix or query key) instead of parsing ids.
7. **public-transport-querify descriptor**: a node type should be declared rather than read off an `xml` column
   (row 13). A public-transport-querify contract question.

## 3. Module findings

**Shell and shared table**
- **High** `viewers/shell/ViewerListPage.vue:14` and `ViewerRecordPage.vue:14` import
  `pages/datasets/*Layout.vue`: a domain module imports pages.
- **High** `datasets/` and `cellComponents/` import `viewers/` (`DatasetHeader.vue:198-200`,
  `TableView.vue:102`, `datasetPermissionStore.ts:7`, `viewRegistry.ts:7`, `registerRowActions.ts:5-8`,
  `registerCellComponents.ts:72-85`). The body-header contract (`shell/bodyHeader.ts`,
  `recordNavigation.ts`, `viewerCapabilities.ts`) belongs beside the header that consumes it.
- **Medium** `TableContent.vue` grew from 126 to 241 lines and 12 props, among them the layout flag
  `compactLinks` and a three-valued `selectedRecordId` (`:159-163`). `DatasetHeader.vue` is 415 lines.
- **Medium** `viewers/types.ts:45-48`: `ownsRecordNavigation` is a function of the record id; make it a
  declared fact per record kind.

**viewers/realtime**
- **High** `RealtimeBody.vue` (319 lines) is three views behind `entity` switches (`:45`, `:93`,
  `:130-147`) plus map layers, stale styling, scroll-into-view by DOM row index (`:284-291`) and tabs.
- **High** `useRealtimeRows.ts:71-233`: text formatting, three filter and sort pipelines, language choice
  and chips in one composable; `humanize` and `textIn` (`:23-34`) are unrelated exports of the same file.
- **Medium** Copied three times: the LiveBar wiring (`RealtimeBody.vue:29-53`, `RealtimeRecordBody.vue:15-44`,
  `gbfs/GbfsBody.vue:15-36`); twice: the stale alert (`RealtimeBody.vue:82-89`, `GbfsBody.vue:48-62`) and
  the tab-location helper (`RealtimeBody.vue:229-233`, `GbfsBody.vue:135-139`).
- **Medium** `RealtimeFilters.vue:17,36,53,74,94`: raw `<select>` and `<input>` with casts on
  `$event.target`, although `SelectCustom`, `InputCustom`, `ToggleCustom` and `CheckboxCustom` exist. Same
  in `timeseries/series/SeriesFilters.vue:15-102`, `gbfs/GbfsFilters.vue:17,31`, `transit/TransitFilters.vue:44-76`.
- **Medium** `useRealtimeFeed.ts:8`, `gbfs/GbfsBody.vue:85` and `datasets/ui/header/DatasetHeaderButton.vue:40`
  import `home/useNarrowScreen`; `live/ui/LiveMap.vue:42` imports `home/ui/designLabels`. Shared
  mechanisms must not live in `home/`.

**viewers/gbfs**
- **Medium** `GbfsBody.vue:43` hard-codes the untranslated `format="GBFS JSON"`, `:99` a 60 s interval,
  `:142` feed file names. `gbfs.ts` (344 lines) mixes discovery, fetching and row models.
- **Medium** `GbfsSystem.vue` and `GbfsFeeds.vue` hand-build label and value grids instead of a generated
  detail config on `MainAndSubCategories`, which transit proves possible.

**viewers/timeseries, domain/timeseries, components/chart**
- **High** `components/chart/TimeseriesChart.vue` is 841 lines (scales, cursor, legend, bands, keyboard,
  touch). The pure helpers are extracted (`lines.ts`, `scales.ts`, ...); the component is not split.
- **High** `series/SeriesPage.vue` (381 lines: sub-bar, range, chart, table, toolbox, export),
  `timeseries/charts/ChartsSeriesPicker.vue` (352) and `useChartsPage.ts:119-373` (URL codec, clock,
  clamping, queries, panel and card models) each do several jobs.
- **Medium** `series/SeriesFilterChips.vue:7-34` duplicates `live/ui/FilterChips.vue:9-31` (whose comment
  says so) with another event shape.
- **Medium** Cross-domain reach both ways: `timeseries/charts/ChartsPage.vue:170` imports
  `home/ui/ViewSwitch.vue`; `home/ui/SelectionCard.vue:111` imports `viewers/timeseries/rowActions`.

**viewers/transit**
- **High** `TransitRecord.vue` (422 lines) runs four queries in the component (`:237-336`), resolves bare
  keys by search and `router.replace` (`:228-263`), pages references through a watcher (`:308-327`), and
  re-implements the raw JSON tab (`:96-107`) that `JsonView` provides. `guideline.md`: no data retrieval
  in components.
- **Medium** The record sub-bar exists four times: `datasets/ui/header/DatasetNavigation.vue`,
  `TransitRecord.vue:12-47`, `timeseries/series/SeriesPage.vue:9-35`, `realtime/RealtimeRecordBody.vue:29-43`.
- **Medium** `useTransitList.ts` (270 lines) holds list query, search query, pagination, header search,
  filter drafts and chips. `TransitFilters.vue` (236) and `TransitListBody.vue` (210) exceed the size bar.
- **Medium** The service's id escaping is re-stated in the client (`useTransitContext.ts:52-64`).
- **Good** `lenses/lensComponents.ts` is the declarative shape the rest should copy.

**domain/live and domain/home**
- **High** `live/liveFeed.ts:53-78` with `liveDecode.ts` is a second, smaller realtime adapter beside
  `viewers/realtime` (row 7). `liveFeed.ts` also mixes policy constants and `FeedError`.
- **Medium** `home/useHomeSelection.ts` (257 lines, five local refs `:46-51`), `ui/HomeSearch.vue` (295)
  and `ui/HomeMap.vue` (256) exceed the bar; `HomeMap.vue:161-163` holds applied and pending filters in
  refs, to be checked against the "every setting in the URL" claim.
- **Medium** `home/resolveUrl.ts:44-70` matches pasted URLs by path and query. Legitimate as a reverse
  lookup, but it should read the registry (row 8) and share the matcher of `catalog/distributionLookup.ts`.
- **Low** Non-null assertions (`home/rail.ts:17`, `home/layers.ts:202`, `home/useHomeSelection.ts:118,156`,
  `timeseries/series/SeriesFilters.vue:179-180`, `live/livePoller.ts:312-313`);
  `pages/datasets/DatasetBaseLayout.vue:68` logs `--------ERROR CAPTURED` (older than the branch).

**Tests** are mostly at the boundary (mounted bodies, the registry against a catalog snapshot, the legacy
URL corpus). Exceptions: `home/ui/HomeMap.test.ts:124-145` and `transit/transitBodies.test.ts:306` emit from
child components; `registry.test.ts:132` pins the path fallback that 2.4 removes.

## 4. UI and UX

Screenshots under the session scratchpad: `realtime-build/`, `transit-browser/`, `netex-browser/`,
`phase4/final/`, `callout/`.

1. **Phone tables are close to unusable** (`realtime-build/02-gtfs-rt-json-trips-390x844.png`,
   `transit-browser/01-gtfs-p.png`). The sticky Detail column stacks DETAIL and ACTIONS: a one-line row is
   about 105 px tall, five rows fit a screen, and the column covers the third data column. On a phone the
   row should be the link and the actions one overflow button.
2. **Five rows of chrome before data on a phone** (`transit-browser/01-gtfs-p.png`): app bar, dataset
   picker, a row with two lone icon buttons, the version line, the tabs.
3. **Three detail looks.** Content and transit use the category rail (`netex-browser/04-sj-references-d.png`).
   The alert record (`realtime-build/03-gtfs-rt-json-alert-record-1440x900.png`) and GBFS System
   (`realtime-build/08-gbfs-system-1440x900.png`) are free-form label and value grids with their own label
   widths and heading sizes and a mostly empty page. The home selection card
   (`phase4/final/station-card-1440x900.png`) is a third.
4. **Raw values beside humanised ones.** The alert list says "No service", its record `CONSTRUCTION`,
   `NO_SERVICE`, `INFO`; GBFS shows `electric_assist`, `ios`; transit tabs read "STOP TIMES" over columns
   named `route_id` (`transit-browser/01-gtfs-d.png`); trips lead with a bold stop id and `direction 0`
   (`realtime-build/02-gtfs-rt-json-trips-filters-1440x900.png`).
5. **Implementation vocabulary in user copy**: "Lens of the gtfs layer"
   (`transit-browser/07-station-departures-d.png`), "No layer types this kind: the element as it came"
   (`netex-browser/10-p-node-xml.png`), "Version sha256:5bb5f2d3c · loaded ..." as the first line of every
   transit page. This reads as generated; the hash belongs in the info popup.
6. **Three date formats**: `10.11.2026 00:05:00` (alert record), `2026-11-27 15:23` (version bar), a native
   date input showing `11/27/2026` (departures lens).
7. **Header controls that do nothing.** Filters stays enabled on GBFS System; Search and Filters sit greyed
   on every record page; the alert record keeps the language picker ("EN") while it lists all four languages.
8. **The live status line** is the smallest text on the page, with two tiny buttons at the far right
   (`realtime-build/01-gtfs-rt-json-vehicles-1440x900.png`). On a phone it wraps under the tabs and the
   large-feed choice adds two more rows (`realtime-build/10-large-feed-390x844.png`). The most important
   state of a live page is its least visible.
9. **GBFS stations** (`realtime-build/08-gbfs-stations-1440x900.png`): "0 bikes · 1000 docks" and an empty
   bar on every row, four state chips per row, red station callouts that read as errors, pins overlapping
   their own free-vehicle dots.
10. **Empty cells** are blank or "–" within one table (`transit-browser/01-gtfs-d.png`); an empty
    "TRANSLATIONS 0" tab is offered.
11. **Home** (`phase4/final/empty-1440x900.png`): the rail is a long list of "1 distribution" rows; the logo
    sits about 80 px further right than on every other page; the map filters use the design system's black
    segmented control (`phase4/final/filters-390x844.png`) while the toolbox filters are plain native
    selects: two visual languages one click apart.
12. **Charts empty state** (`phase4/final/switch-charts-1440x900.png`): a wide dashed box, an empty rail,
    and a request-limit note before the user has a reason to care.
13. **Stray text** `noindex` / `%VITE_APP_META_ROBOTS%` at the top-left of the home captures
    (`phase4/final/*`, `callout/home-z13.png`): `index.html:21` (unchanged from `main`) expects a whole
    `<meta>` tag in that variable and the capture builds set a bare word.

## 5. Refactor plan

Each package is one implementor round, keeps `legacyUrls.test.ts` and the render guards green, and ends
with `npm run build`, lint and the touched test files.

Status on 2026-11-29 (`feat/catalog-integration`). The findings above describe the code before these
commits:

| Package | Status |
|---|---|
| WP1 Registry table, WP2 Catalog facts, WP3 Realtime by declaration, WP5 Viewer-declared extensions | done, `82dacd18` |
| WP4 One realtime adapter | open: no viewer declares `liveLayer`, and `live/liveFeed.ts` and `home/resolveUrl.ts` still choose feeds without the registry's declaration |
| WP6 Dependency direction, WP7 Shared page parts, WP8 Transit record | done, `b161c8e2` |
| WP9 Timeseries sizes, WP10 Detail consistency, WP11 Phone and copy, WP12 Home | done, `e40301f6` |
| WP13 Station reference on the series page | done, `ae24cc66` |
| WP14 One timeseries table | done, `299950ef` (row links) and `d77a56b8` (column sizing) |

1. **WP1 Registry table.** The exact-key table of 2.3, rows written out, duplicate-key test, lookup only.
2. **WP2 Catalog facts** (blocked on 2.4 items 1 to 4). Delete `distributionKind.ts` and the path fallback;
   normalise media type once in the catalog client.
3. **WP3 Realtime by declaration.** Rows pass `entity` and `format`; three views replace `RealtimeBody`;
   `useRealtimeRows` split per entity plus a text module.
4. **WP4 One realtime adapter.** `liveLayer` on the viewer; `live/liveFeed.ts`, `home/resolveUrl.ts:22` and
   `home/selectionActions.ts:42` read the registry; the lint rule covers all of `src/`.
5. **WP5 Viewer-declared extensions.** Cells and row actions declared in the viewer module, registered by
   one loop; `cellComponents/` and `datasets/` stop importing `viewers/`.
6. **WP6 Dependency direction.** Layouts out of `pages/` (or the shell into it); the body-header contract
   next to the header; `useNarrowScreen`, `designLabels`, `ViewSwitch` out of `home/`.
7. **WP7 Shared page parts.** `RecordSubBar`, `LivePageFrame` with `useLivePage`, one `FilterChips`, one
   toolbox filter form on the `*Custom` controls.
8. **WP8 Transit record.** `useTransitRecord` for queries, key resolution and reference paging; shared
   sub-bar and `JsonView`; explicit node kind once the descriptor has it (2.4 item 7).
9. **WP9 Timeseries sizes.** Split `SeriesPage`, `ChartsSeriesPicker`, `useChartsPage`, `TimeseriesChart`;
   settle 2.4 items 5 and 6.
10. **WP10 Detail consistency.** Alert record, GBFS System and Feeds as generated detail configs on the
    category rail; one date formatter; humanised enums with the raw value beside.
11. **WP11 Phone and copy.** Row-as-link tables on narrow screens, collapsed header chrome, visible live
    status; rewrite lens, layer and version copy; `index.html:21`, empty cells, empty tabs.
12. **WP12 Home.** Split `useHomeSelection`, `HomeSearch`, `HomeMap`; one filter look; align the app bar;
    then correct `doc/developers/viewers.md` §4 and §7 to the delivered design.
13. **WP13 Station reference on the series page (queued by the owner, 2026-11-29).** The station that owns a
    series (`SeriesFacts.vue`, today plain text: name, type and code) becomes the reference component the
    detail views use for references to another record, so the user reaches the station's detail from it. Reuse
    the existing reference pieces (`ShowReferencesFields`, the reference cells); no new link style.
14. **WP14 One timeseries table (queued by the owner, 2026-11-29).** The Timeseries category of a station's detail
    (`config/mobility/timeseriesCategory.ts`, `SeriesTableCell`) renders the same table component as the
    timeseries table view (the series list), for consistency, instead of its own table.
