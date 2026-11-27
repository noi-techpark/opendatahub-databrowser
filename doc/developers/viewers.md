<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

# Distribution viewers

A catalog distribution opens one page: the shell (`DatasetBaseLayout`: dataset header, toolbox,
footer, record sub-bar) plus one **body** chosen by the format. This document defines how a format
plugs its body into that shell, so a new format is one folder and one registry entry. Target UX:
`doc/redesign/pass2/01-distribution-detail-shell.md` and `02-timeseries.md` in the worktree
`~/git/opendatahub-databrowser-wt-viewer`. Symbols marked *(new)* do not exist yet.

**Hard requirement: legacy URLs.** Every table, detail, edit, new and raw URL that `main` served before
the catalog integration (`/dataset/<view>/:domain/:pathSegments+[/:id]`) keeps opening the same view,
with its filters, paging, sort, search and language. Content and static timeseries views stay
identical. A realtime (`*.latest`) URL keeps showing the same records, as the series list, and keeps
`limit`, `offset` and `where`. The routing guard `legacyUrls.test.ts` and the render guard
`configuredBodies.render.test.ts` (§6) come first, on today's code, and every migration step and every
new viewer keeps them green.

## 1. What exists

**Strengths, to keep.** The body is chosen from the catalog (`standard`, `nature`), never from the
shape of a URL (`src/domain/catalog/adapters.ts:10-18`). View lookup is exact, with an explicit "no
view" state (`config/registry/resolveView.ts:30-69`). Coverage is checked against a committed catalog
snapshot on every PR and against the live catalog nightly (`viewRegistry.coverage.test.ts`,
`scripts/catalog-check.mjs`). The legacy guard never guesses (`legacyRouteGuard.ts:66-112`,
`distributionLookup.ts`). Only two catalog routes (`routes.ts:56-64`).

**Problems.**
1. *Two lists claim the standards*: `adapters.ts:56-77` and `viewRegistry.ts:19`. Nothing checks they agree.
2. *"Supported" is decided in four places*: `datasetOptions.ts:42-44`, `distributionRoute.ts:30-33`,
   `CatalogRouteGate.vue:72`, `DatasetBaseLayout.vue:51`.
3. *Three vocabularies* (standard, `ApiType` `content|timeseries`, domain `tourism|mobility`), translated
   in `adapters.ts:79-87` and `metaDataConfig/utils.ts:8-25`. 24 files switch on domain or api type, e.g.
   `api/apiAuth.ts:44-49`, `pagination/usePagination.ts:35`, `datasets/utils.ts:19-23`,
   `location/recordPath.ts:17`, `ui/tableView/filter/builder/filterBuilder.ts:14-17`,
   `ui/tableView/filter/parser/filterParser.ts:14-17`, `mapView/store/computeMapSource.ts:323-332`.
4. *The shell assumes a `DatasetConfig` body.* `DatasetBaseLayout.vue:21` renders the slot only when
   `hasConfig`. `DatasetHeader.vue` always shows View and Attributes (`showViewPicker`, line 230), binds
   Search to `searchfilter` (218) and Filters to `tableFilterStore` (196), and decides the language picker
   by domain (229). Export's `DownloadCard.vue:141-150` switches on `datasetDomain`. The table is
   coupled too: `TableLinks.vue:81-89` reads the dataset store for record links, `SortAndFilterHeader.vue:154`
   the filter store, and `TableFooter.vue:61-69` the catalog store and a required `totalItems`.
5. *Bodies are hard-wired*: `CatalogDistributionPage.vue` always renders `DatasetTablePage`,
   `CatalogRecordPage.vue` always `DatasetDetailPage`.
6. *Nature list duplicated*: `viewRegistryCoverage.ts:26` repeats `CatalogNature` (`catalog/types.ts:10`).
7. *Row actions are fixed*: `DetailsLinksDropdown.vue` has a closed set of emits (two of them TODO,
   `TableLinks.vue:172-177`); a view config cannot add one.

Saved custom views are keyed by distribution id (`viewSettingsKey`, `datasetBaseInfo.ts:40-44`). The
registry key only feeds the base fingerprint (`datasetBaseInfo.ts:93-97`): renaming it shows "base
changed" to users with a saved view, it loses nothing.

## 2. The viewer contract

`src/domain/viewers/` holds `types.ts`, `registry.ts`, `shell/` and one folder per format or family.
Only `registry.ts` imports the folders' `index.ts`. Folders never import each other.

```ts
// src/domain/viewers/types.ts
import type { Component, Ref } from 'vue';
import type { CatalogNature, Distribution } from '../catalog/types';
import type { DistributionAdapter } from '../catalog/adapters';

type Lazy = () => Promise<Component>;

export interface Capabilities {
  export: boolean;    // Export panel
  edit: boolean;      // Edit, New, Duplicate, Delete (with a token)
  languages: boolean; // language picker and the `language` key
  search: boolean;    // header search box
  filters: boolean;   // Filters toolbox section and filter chips
  columns: boolean;   // View (authored/generated) and Attributes
  charts: boolean;    // its records are series the charts page draws and inspects
}

export type RealtimeEntity = 'vehicles' | 'trips' | 'alerts';

// Omitted lists take every value
export interface ViewerMatch {
  standard: string;
  natures?: readonly CatalogNature[];
  mediaTypes?: readonly string[];         // without parameters, in lower case
  entities?: readonly RealtimeEntity[];
}

export interface Viewer {
  id: string;                         // kebab; also the i18n namespace viewers.<id>
  family?: DistributionAdapter['id']; // set for the configured bodies (TableView, DetailView)
  match: ViewerMatch;
  body: { list: Lazy; record?: Lazy };
  // The record body brings its own record sub-bar for this record: the shell renders no
  // DatasetNavigation and the header loads no configured record. Decided from the route alone,
  // before the body mounts
  ownsRecordNavigation?: (recordId: string, distribution: Pick<Distribution, 'standard'>) => boolean;
  capabilities: Capabilities;
}

export type ViewerResolution =
  | { kind: 'viewer'; viewer: Viewer }
  | { kind: 'unsupported-standard'; standard: string }
  | { kind: 'unsupported-nature'; standard: string; nature: CatalogNature } // e.g. archive, derived
  | { kind: 'unsupported-format'; standard: string }; // a media type or an entity no viewer reads

/** Bindings a body hands the header; `provideBodyHeader()` in the body, `useBodyHeader()` in the header. */
export interface BodyHeader {
  search?: Ref<string | undefined>; // two-way, on the body's own URL key
  activeFilters?: Ref<number>;
  exportUrl?: Ref<string | undefined>;
}
```

**Matching.** `resolveViewer(distribution): ViewerResolution` in `registry.ts` is the only place
that compares a standard, a nature, a media type or an entity to pick a body. The media type is the
distribution's, without parameters. The realtime entity comes from `distributionKind.ts`: the catalog's
`standard.entity` (`VehiclePosition`, `TripUpdate`, `Alert`; `VM`, `ET`, `SX`), else the last path
segment of the access URL (`vehicle-positions`, `vm`, …). A viewer that lists `mediaTypes` or
`entities` takes a distribution only when it has one of them; a nature a viewer takes in another media
type or of another entity is `unsupported-format`, "this kind of feed has no view yet". The one exception is the family module's legacy
lookup (`distributionLookup.ts:121`), which maps an old path route to its distribution. Matches must not
overlap (a test). A supported standard with a nature no viewer takes (`archive`, `derived`) is
`unsupported-nature`: the picker lists it, and opening it shows "not supported yet" in the gate.
Matching is never by id. Per-distribution overrides stay in `viewRegistry.distributions`: they choose columns, never a viewer.

**API families.** `src/domain/catalog/adapters.ts` stays the small family module (`content`,
`timeseries`: `standard`, `domain`, `combinableParameters`, `applyArea`). Its `adapterForDomain`
callers stay as they are: `legacyRouteGuard.ts:84,120`, `distributionLookup.ts:113`, `apiLocation.ts:48`.
It grows only for the configured bodies, one domain switch at a time: export's "all rows" parameter
(`pagesize` / `limit`), geometry for `computeMapSource`, auth. `viewRegistry.standards` is derived from
the viewers that have a `family`, so the coverage check never claims GTFS.

**Bodies, shell, routes.** The two catalog routes stay the only ones. `ViewerListPage` and
`ViewerRecordPage` (in `shell/`) render `DatasetBaseLayout` and the record layout around
`viewer.body.list` / `.record`. A sub-page is a record body: the series page is the record of a series,
its id the series key. `/charts` is a top-level page of `src/domain/timeseries/`, fed by self-contained
series keys in its URL and `timeseriesApi.ts`. It is not a viewer, and the contract imports none of its types.
Archive tabs (GTFS and NeTEx tables) are the transit viewer's, below.

**Data.** Each body owns its load composable (the series list's wraps `fetchLatest`), paging, area, errors and URL keys.
The configured bodies keep TableView's loader. New list bodies render the existing `TableContent` and
`TableFooter`. `Column` (`ListElements & { firstPropertyPath }`) can be written in TypeScript with a
registered cell and an `objectMapping`, and rows come from `tableRows.ts`. What has to change is in
migration step 4.

**URL state.** A body documents its keys in its folder's `urlState.ts` (`decode`, `encode`, round-trip
tests). Keys a legacy URL can carry are kept verbatim. A key of a configured page that the API must not see
(the series table's `sel` and `ex` in a station detail) is listed in its family's `pageParameters` in
`adapters.ts`.

**i18n.** Plain files `src/domain/viewers/<folder>/en.json`, merged under `viewers.<folder>` by one
`import.meta.glob` in `src/i18n.ts`.

**Tests per folder.** `match.test.ts` (snapshot distributions resolve to it), load composable tests on
trimmed recorded responses (no network), `urlState.test.ts`, and a mount test of each body.
`viewers/registry.test.ts` checks unique ids, non-overlapping matches, `edit` implying `body.record`, and
that every non-retired snapshot distribution resolves to a viewer or an acknowledged unsupported
state. `catalog-check.mjs` runs it too.

### Content and timeseries on the contract

| Viewer (folder) | family | match | body | capabilities |
|---|---|---|---|---|
| `content` (`content/`) | content | `opendatahub-content` | TableView / DetailView | all true |
| `timeseries-stations` (`timeseries/`) | timeseries | `opendatahub-timeseries`, `static` | TableView / DetailView | export, search, filters, columns |
| `timeseries-series` (`timeseries/`) | timeseries | `opendatahub-timeseries`, `realtime` | SeriesList / SeriesPage or station DetailView | export, filters |

`timeseries-series` keeps `family: 'timeseries'`. Until step 8 it renders today's table. From step 8
only that table is retired. The `stationTypesLatest` config stays its station detail view, and coverage
keeps requiring it.

**SeriesList** *(new)* has one row per station × data type × period, exactly the records of
`/flat/<type>/*/latest` today, read as `SeriesSummary` through `fetchLatest`. Its URL keys are `limit`,
`offset`, `where`, `q`, `type`, `station`, `period`, `active`, `fc`, `sel`, `ex`. `where` is opaque and
and-ed with the series filters (`whereClause`). The forecast filter is
`or(ttype.eq.null,ttype.neq."Forecast")`, and `isForecast` reads `ttype` only. `limit`/`offset` stay its
paging keys, with no page/size mapping. `select` is kept in the URL and ignored, because it picks fields,
not records. The series list has fixed columns: `columns: false` hides View and Attributes, since nobody
has used saved views yet.

**SeriesPage** *(new)* is the chart plus the JSON leaf table (`t`, `tab`, `lv`). The 5-day range limit
applies to everyone, and errors are shown by their `reason` code (`timeseriesErrors.ts`). A record id
is a series only when `parseSeriesKey` reads it and its station type is the distribution's
`standard.entity` (`seriesOfRecord`); any other id renders the station detail, so old
`.latest/records/<scode>` links keep working. The series viewer's `ownsRecordNavigation` is the same
test: the series page renders its own Chart/JSON sub-bar.

### Live feeds: GTFS-RT, SIRI and GBFS

Three viewers read their feed in the browser, `gtfs-rt` and `siri` in `realtime/` and `gbfs` in `gbfs/`.
They match `entities` and `mediaTypes`: GTFS-RT as `application/json` or `application/x-protobuf`, SIRI as
XML or SIRI Lite JSON, GBFS on its standard alone, whatever its nature. The distribution's media type
decides the `Accept` header the page sends and the decoder; the protobuf decoder, with the vendored
`gtfs-realtime.proto`, is a chunk of its own that only a protobuf page loads. `protobufjs` builds its
decoders with `Function()`: a Content-Security-Policy without `'unsafe-eval'` breaks protobuf pages.

**One rule for every live page** (`src/domain/live/`). `createLiveReader` reads one feed again and again:
the first read always happens and is never cut short, bodies are decoded as they stream
(`liveStream.ts`: the elements of named JSON arrays or XML elements one by one, so the raw text held is
one entity), a read that receives nothing for 15 s times out, failures back off to five minutes and
honour Retry-After, a hidden tab reads nothing. A read above `largeFeedBytes` (3 MB, 1 MB on a phone,
measured by Content-Length, else by the bytes streamed) makes the feed large: the page says what it costs
per refresh and offers Keep live, Load once and Refresh manually, kept in the URL as `refresh`. A phone
polls three times slower and loads a large feed once unless told otherwise. A link with `pause=1` still
shows one read. Ages tick in their cells from one clock per page (`liveClock.ts`), so rows and map layers
change with the reads and the address only. The home's live layer
(`createLivePoller`, map features) and the viewers' document mode (`useLiveDocument`, the whole decoded
feed) are both built on it.

**Bodies.** One distribution is one page: the sub-bar (`live/ui/LiveBar.vue`) holds the views of the feed
as tabs (Vehicles, Trips or Alerts, and Feed; GBFS: Stations, Free vehicles, System, Feeds), the read
state, Pause and Read now. Tables are `TableContent` with registered cells (`LiveNameCell`, `LiveAgeCell`,
`RealtimeDelayCell`, `RealtimePeriodCell`, `RealtimeRefsCell`, `GbfsAvailabilityCell`, `GbfsStateCell`);
a table beside a map selects through `selectedRecordId` and `select`, and the map's selection is the URL's
`sel`. Vehicle maps draw `marker: 'callout'` with `liveFeatureStyle`, as the home does. A trip or an alert
is a record with its own sub-bar. The alert texts are shown in a language of the feed (`lang`, Ladin
included), chosen in the Filters panel. Ids stay raw: names would need the static timetable.

### Transit archives: GTFS and NeTEx

`transit/` opens a static `gtfs` or `netex` distribution through the transit-graph service
(ADR 0041 of the catalog), whose contract is `transit-graph.openapi.yaml` of opendatahub-transit-graph.
Its URL is `VITE_APP_TRANSIT_GRAPH_URL`, by default `/transit-graph` on the catalog's origin. The
composed descriptor (`GET /{distribution}`) generates the configurations the content machinery
renders: a list configuration per entity type (`listConfig.ts`, through `computeTableCols`,
`TableContent` and `TableFooter`) and a detail configuration per entity (`detailConfig.ts`, through
`MainAndSubCategories`). Values are `StringCell`s, references and XML excerpts `TransitValueCell`,
lenses `TransitLensCell`.

**List.** One tab per type the archive has (`present`), types no layer describes after a divider.
The header's sort and filter popovers drive the body's own URL keys through a `TableQueryBinding`
(`tableQueryBinding.ts`; the configured tables keep the dataset stores). Paging is keyset: the
footer takes `rowsOnPage` and steps back and forth, its total the exact `matched`, or "about" when
the service estimated it. The header search is a name search across types: `/search` counts the
hits per type for the tabs, and a tab without hits gives way to the first with hits.
A reference with one target type in the archive links there; one with several (`trips.service_id`:
`calendar` or `calendar_dates`) links where `/refs` of one row per distinct value resolves it, else
stays text. The departures
day defaults to today in the agency's timezone and is written into the URL.
NeTEx adds node types (an `xml` column, whose cut XML is marked), paged references with "Load
more" (the pages shown are `refpages` in the URL), ambiguous references listing their `candidates`,
and the `passing-times` lens of a service journey. Referrers open with the `filter` the service
names. A target keyed by several columns opens the entity when its type has `partialKey` (a NeTEx
line: the id alone, escaped as a key part, or the `id~version` `/refs` names), else its tab
filtered by the first key value; list cells of such a column are resolved through `/refs`.

**Entity.** Main holds the typed values; References (`/refs`) use the in-app reference box,
labelled by the target's name; Referenced by (`/referrers`) opens the referring tab filtered to the
entity (`eq`, `has` through an untyped reference list); each lens the viewer knows (`departures`,
`stop-sequence`, `dates`, `passing-times`) is a category; a kind no layer types has an XML category. The category is
the hash, so it is valid before the references load.

**States.** A 404 on the descriptor is "no graph yet" with a link to the catalog; a 503 or no
answer is "unavailable" with Try again; any other failure shows the service's detail.

## 3. The station table and its detail (timeseries/)

**A. Sparkline cell** *(new)*. `viewers/timeseries/cells/TimeseriesSparklineCell.vue` is registered as
`CellComponent.TimeseriesSparklineCell` in `cellComponents/types.ts` and `registerCellComponents.ts`, the
pattern every cell follows. It is configured in `config/mobility/stationTypes/stationTypes.listView.ts`.
The station type to data type map lives in `params`, with defaults set in that config:

```ts
{ title: 'Last 24 h', component: CellComponent.TimeseriesSparklineCell, class: 'w-40',
  sortable: false, filterable: false,
  objectMapping: { stationType: 'stype', stationCode: 'scode' },
  params: { ParkingStation: 'occupied', EChargingStation: 'number-available' } } // stype -> data type
```

`sortable` and `filterable` *(new, default true)* are column flags on `ListElements`.
`SortAndFilterHeader.vue:154` and `tableFilterStore.ts:43` honour them. Without them, `firstPropertyPath`
(`tableCols.ts:42`) would make the cell a second, filterable `stype` column.

The cell loads only when visible (`useIntersectionObserver`, @vueuse/core already a dependency), through
vue-query with a 5 min stale time. Cells that come on screen within 150 ms of each other share
requests (`sparklineBatch.ts`): 10 stations each for a data type not seen yet or with a period under
5 minutes, 50 otherwise; a request is aborted once every cell waiting for it is gone. Each is built by `sparklineUrl(stype, scodes, tname, range)`
in `domain/timeseries/timeseriesApi.ts`: last 24 h, `where=scode.in.(…)`,
`select=scode,mvalidtime,mvalue,mperiod`, `limit=-1`, split per station client-side. The cell keeps the smallest period client-side. It draws a tiny inline SVG polyline, decimated
with `decimateMinMax` to 60 points. That is simpler than the phase 2 chart primitive, whose axes a 24 h
cell does not need. A station type missing from `params`, no values, a non-number series or a failed
request all show "–".

**B. Row actions** *(new)*. `ListViewConfig.rowActions?: string[]` names actions registered like cells, in
`ui/tableView/rowActions/registerRowActions.ts` (`registeredRowActions`, a fixed name → action map, and
`rowActionsOf(names)`, which skips unknown names; a test checks every name a config uses). Each action is
`{ labelKey: string; run(row: unknown, ctx: { recordLocation?(id: string): RouteLocationRaw }): Promise<RouteLocationRaw> }`.
`recordLocation` is optional: a table whose rows open no record (the series table of an `.inventory`
station, which must not link into `.latest`) still runs its actions and shows no detail link.
`DetailsLinksDropdown` renders them after its fixed items. `viewers/timeseries/rowActions.ts` defines two:
- `timeseries.showInCharts` reads the station's series with `fetchStationLatest` (`limit=-1`). It plots every
  number and text series, the first 16 (`MAX_SERIES`), and opens `/charts` through `chartsLocation`, which
  adds `of=<count>` when more were sent so the page says "the first 16 of N".
- `timeseries.goToTimeseries` opens `recordLocation(scode)` with `#measurements`.

**C. Timeseries category.** One category, `config/mobility/timeseriesCategory.ts` *(new)*, replaces
"Measurements" in both `stationTypes.sharedView.ts:156-184` and `stationTypesLatest.sharedView.ts:163-191`.
It is labelled "Timeseries" and keeps the slug `measurements`, so old `#measurements` links still land.
Its one property uses `CellComponent.SeriesTableCell` *(new)*, `viewers/timeseries/cells/SeriesTableCell.vue`,
with `objectMapping: { stationType: 'data.0.stype', stationCode: 'data.0.scode' }`.

The cell reads that station's series with `fetchStationLatest` (`limit=-1`, as `SeriesSummary` via
`toSeriesSummary`). It does not use the record's `data`: the detail request carries no limit
(`apiLocation.ts:149-153`) and the API cuts it at 200. It renders `viewers/timeseries/series/SeriesTable.vue`
*(new)*. The `.latest` SeriesList renders the same component, fed page by page by `fetchLatest`. One
component, so the columns, JSON leaves (`ex`), row actions and "Add to chart" bar are the same in both.

`MeasurementsCell.vue`, `MeasurementsCellTable.vue`, their `CellComponent` entry
(`cellComponents/types.ts:49`) and their registration (`registerCellComponents.ts:49,208-209`) are
removed.

## 4. Adding a format

GTFS and NeTEx were added this way, as `transit/` (§2):

```
src/domain/viewers/transit/
  index.ts            the viewers, one per standard, with their match and capabilities
  api/                the service's types and client
  useTransitGraph.ts  useTransitList.ts   load composables: requests, paging, errors
  listConfig.ts  detailConfig.ts          configurations generated from the descriptor
  urlState.ts         its keys
  TransitList.vue  TransitRecord.vue      the bodies
  cells/  lenses/  en.json  __fixtures__/  *.test.ts
src/domain/viewers/registry.ts   + import { transitViewers } and one entry in `viewers`
```

Nothing in `pages/`, `routes.ts`, the shell, the header, `adapters.ts` or another viewer changes. Its
cells are registered in `registerCellComponents.ts` like every cell, and its table and footer seams
(`tableQueryBinding.ts`, `rowsOnPage`, `totalEstimated`) serve any body that owns its query.

## 5. Migration

Each step lands green with both guards of §6. The realtime table snapshot is retired in step 8; the others change only in step 9, on purpose.

0. **Guards, no code change.** The missing `legacyUrls.test.ts` rows and `configuredBodies.render.test.ts`, on today's code.
1. **Registry.** `viewers/types.ts`, `registry.ts`, `content/`, `timeseries/` (all three viewers
   configured). `resolveViewer` replaces `adapterForStandard` in `catalogContextStore`, `datasetOptions`,
   `distributionRoute`. `viewRegistry.standards` is derived. The `adapterForDomain` callers are unchanged.
   Tests: `registry.test.ts`, existing coverage tests.
2. **Shell pages.** The catalog pages render `ViewerListPage` / `ViewerRecordPage`. Route names stay.
   The gate shows the three resolution states. Tests: mount tests (content renders TableView/DetailView).
3. **Header and layout from the viewer.** `DatasetBaseLayout` renders a body without a `DatasetConfig`.
   `DatasetHeader` shows Search, Filters, View/Attributes, language and Export by `capabilities` and binds
   them through `BodyHeader`. The configured bodies provide today's bindings (`searchfilter`,
   `tableFilterStore`, the DownloadCard URL with the family's "all rows" parameter instead of the switch
   at lines 141-150). Tests: header mount test per viewer (which controls show, what they bind).
4. **Table and footer reuse.** `TableContent` takes `recordLocation` and `rowActions` as props instead of
   reading stores in `TableLinks`. Its header cells read the `sortable`/`filterable` column flags (§3A). It gets `#row-start`
   (selection) and `#row-after` (leaf rows) slots. `TableFooter` takes `recordCount` and an optional
   `totalItems`, with "Next page" when it is absent. TableView passes today's values. Tests: render guard
   unchanged, component tests of the new props.
5. **Domain switches into the family**, only where a configured body needs it, one per PR. Each switch
   keeps its existing tests.
6. **Checks.** An ESLint `no-restricted-syntax` rule forbids comparing to a standard-name literal in
   `src/domain/datasets` and `src/pages`. `catalog-check.mjs` runs `src/domain/viewers`.
7. **`/charts` page** in `src/domain/timeseries/` (decoded `ChartsState`, `fetchHistory`), so every later
   link into it has a target. Tests: its own, including `/charts?p=…` route resolution (not part of the legacy corpus).
8. **Series list and series page**, with `SeriesTable` and its "Add to chart" bar. Test
   `seriesList.legacyQuery.test.ts` *(new)*: the legacy `limit`, `offset` and `where` of a `.latest` URL
   produce exactly today's API request for that URL. Mount tests: a record id rejected by `parseSeriesKey`
   renders the station detail.
9. **Station table** (§3): sparkline cell, row actions, the shared Timeseries category, removal of
   `MeasurementsCell`. The render-guard snapshots are updated once, for the new column, actions and
   category only.
10. **New formats**, one folder each.

## 6. Guards

**`legacyUrls.test.ts` (routing guard, exists).** Owned by a separate agent. It stubs the pages and
asserts only route name, params, query and hash. Its corpus `src/domain/catalog/__fixtures__/legacyUrls.json`
holds 301 URLs of the kinds `table|detail|edit|raw|new` (120, 90, 84, 3, 4), each with its source on
`main`. They are checked against the frozen catalog snapshot `__fixtures__/legacyUrls.catalog.json`.
Rows to add:
- `.latest` with every legacy key, e.g.
  `/dataset/table/mobility/v2/flat/ParkingSensor/*/latest?where=sactive.eq.true&offset=200&limit=50&select=scode,mvalue`
  → `/catalog/distributions/parking-sensors.latest?where=sactive.eq.true&offset=200&limit=50&select=scode,mvalue`;
- more `raw` and `new` rows, with a query (`tagfilter`, `language`), expecting the path route plus
  `distributionId`;
- `edit` with a query;
- a size guard counting `raw` and `new` (today it counts only table, detail and edit).

**`configuredBodies.render.test.ts` (render guard, written in step 0).** It mounts the header, TableView
and DetailView for content, static timeseries and the realtime table on recorded responses, and compares
the DOM with snapshots taken on today's code. It proves the configured pages render identically after
each step. Body, header and gate assertions live here and in the viewer mount tests: which body
renders, which header controls show per viewer, and the gate's "not found", "not supported" and "not
supported yet" states.

## 7. What not to do

- No standard-name comparison outside `registry.ts` and the family module's legacy lookup
  (`distributionLookup.ts:121`). No domain switch outside the family module. Consumers read `capabilities`.
- No matching by id or id suffix (`.latest`, `.inventory`).
- No route, page under `pages/`, or header fork per format. No copy of `TableView`, `TableContent` or
  `DatasetBaseLayout`. A second series table next to `SeriesTable` is a copy too.
- No tabs or links between distributions.
- No rewrite of `TableView` or the `DatasetConfig` machinery to unify content and timeseries.
- No mandatory adapter interface or plugin hooks "for later". A viewer is the shape in §2, and its body owns its data.
- The viewer registry stays out of the home and the map web component, which keep reading catalog data
  (`preview != null`) and do not bundle it.
- No fetch in components and no network in tests.
- No state a reload loses.
- No renamed registry key without accepting "base changed" for saved views.
- No category slug renamed (`#measurements` stays).
- No re-export shims left after a move.
