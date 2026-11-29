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
identical. A legacy URL of a station type's latest values (`/flat/<type>/*/latest`) keeps showing the same records, as the series list, and keeps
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

`src/domain/viewers/` holds `defineViewer.ts`, `registry.ts`, `extensions.ts`, `shell/`
and one folder per format or family. Only `registry.ts` imports the folders' `index.ts`, only
`extensions.ts` their `cells/` and row actions. Folders never import each other.

**Dependencies point inward.** The viewers plug into the dataset shell, never the reverse: the header's
contract lives beside the header in `datasets/ui/header/` (`bodyHeader.ts`, the bindings a body hands
the header; `headerCapabilities.ts`, the controls it shows, read from the catalog context store's
`capabilities`; `recordNavigation.ts`) and the viewer contract (`Viewer`, `Capabilities`,
`ViewerResolution`) lives in `catalog/viewerContract.ts` and a viewer imports it. `datasets/`, `cellComponents/`,
`catalog/` and `timeseries/` import no viewer; no module imports a page; only `pages/` and `routes.ts` import
`home/`. ESLint enforces these (`app/import-direction-*` in `eslint.config.js`, pinned by
`src/importDirection.lint.test.ts`).

```ts
// src/domain/catalog/viewerContract.ts, beside the catalog that reads it; HeaderCapabilities
// there holds export, edit, languages, search, filters and columns
export interface Capabilities extends HeaderCapabilities {
  charts: 'series' | 'stations' | 'none'; // what /charts draws of a record
  feed: boolean;      // the body reads the access URL as one feed: a pasted copy opens it
}

export interface Viewer {
  id: string;                         // unique among the viewers
  family?: DistributionAdapter['id']; // set for the configured bodies (TableView, DetailView)
  body: { list: Lazy; record?: Lazy };
  props: object;                      // what both bodies receive; defineViewer checks it
  ownsRecordNavigation: boolean;      // every record body brings its own sub-bar
  capabilities: Capabilities;
}
```

A folder defines its viewer with `defineViewer({ body, props, ... })`: `props` is type-checked
against the props its list and record bodies declare (a prop a body lacks, a required one missing or
a value of the wrong type fails `vue-tsc`), so the shell binds typed props.

**The table.** `registry.ts` holds `viewerTable`, one row per kind of distribution, keyed by the
catalog's facts and nothing else:

```ts
// standard                 nature      entity             mediaType                 viewer
{ standard: 'opendatahub-timeseries', nature: 'static',   entity: '*', mediaType: '*', viewer: timeseriesStationsViewer },
{ standard: 'opendatahub-timeseries', nature: 'realtime', entity: '*', mediaType: '*', viewer: timeseriesSeriesViewer },
{ standard: 'gtfs-rt', nature: 'realtime', entity: 'VehiclePosition', mediaType: 'application/json',
  viewer: realtimeVehicles('gtfsRtJson'), live: 'gtfs-rt-json' },
{ standard: 'gbfs',    nature: '*',        entity: '*', mediaType: 'application/json', viewer: gbfsViewer },
```

Each key column is an exact value or an explicit `*`. The facts are the catalog's own, as its seeds
register them: content is its standard with any entity; a station type's inventory is `static` and
its measurements `realtime`; GTFS and NeTEx archives are `static`; GTFS-RT and SIRI name their
entity (`VehiclePosition`, `TripUpdate`, `Alert`; `VM`, `ET`, `SX`) and the media type picks the
encoding; GBFS takes any nature, by the owner's decision. The media type is compared as the catalog
registers it. Nothing is read from an id, an access URL, a record or the row order.

**Lookup.** `findViewerRow(distribution)` tries the exact key, then the keys with `*` in place of the
nature, entity or media type. A test fails on two rows with one key or on rows that overlap (one
distribution could match both), so at most one row matches. `resolveViewer` returns its viewer, or
`unsupported-standard` (no row names the standard), `unsupported-nature` (no row of the standard
takes the nature) or `unsupported-format` (the entity or media type is in no row): the picker lists
these and the gate shows "not supported yet".

**What reads the table.** The catalog reads it through `catalog/viewerLookup.ts` (`resolveViewer`,
`familyCapabilities`, `listedStandards`, `chartsOf`), a port the registry fills at wiring time
(`appExtensions.ts` calls `registerViewerLookup(viewerLookup)`; tests do it in
`src/test/viewerLookup.setup.ts`), so `catalog/` never imports a viewer. The catalog store, the picker and the route gate use it;
the home map through a row's `live` layer (`viewers/distributionLiveFeed.ts`; `live/` imports no
viewer); a pasted URL through
`capabilities.feed` (`home/resolveUrl.ts`); the charts page (`chartsOf`)
and the home's "Show in charts" through `capabilities.charts`; a legacy path route without a distribution through `familyCapabilities`, which the registry
answers from `familyViewers`, the explicit viewer of each API family. ESLint forbids comparing a standard-name literal anywhere in
`src/domain/**` and `src/pages/**` outside tests: only the rows name standards.

**Cells and row actions.** A folder declares its cells in `cells/names.ts` (the names its columns put
in `component`) and `cells/index.ts` (the registrations), its row actions as a name → action map.
`extensions.ts` lists the folders that bring any as one plugin. They are registered at wiring time:
`src/appExtensions.ts` installs the core cells (`registerCells(coreCells)`), the live cells and the
viewers' plugin, and `main.ts` installs it; `cellComponents/` and `datasets/` import no viewer and
read what was registered (`useRegisteredCells`, `useRowActionRegistry`). A name taken twice is
refused at install and by `extensions.test.ts`. The page harness of the tests installs the cells by
the core plugin's path, which `vitest.config.ts` points at `appExtensions.ts`.

**API families.** `src/domain/catalog/adapters.ts` stays the small family module (`content`,
`timeseries`: `standard`, `domain`, `combinableParameters`, `applyArea`). Its `adapterForDomain`
callers stay as they are: `legacyRouteGuard.ts:84,120`, `distributionLookup.ts:113`, `apiLocation.ts:48`.
The view registry claims no standard itself: its coverage check takes `configuredStandards`, the
standards of the rows whose viewer has a `family`, so it never claims GTFS.

**Bodies, shell, routes.** The two catalog routes stay the only ones. Their pages
(`pages/CatalogDistributionPage.vue`, `CatalogRecordPage.vue`) put `ViewerBody` (in `shell/`), which
renders `viewer.body.list` / `.record` bound to `viewer.props`, in `DatasetBaseLayout` and the record
layout. A record body that owns its navigation draws `RecordSubBar` (`datasets/ui/header/`), the bar
the configured detail draws too. A sub-page is a record body: the series page
is the record of a series, its id the series key. `/charts` is a top-level page of
`src/domain/timeseries/`, fed by chart keys in its URL, `<distribution>@<series key>`, and
`timeseriesApi.ts`. It is not a viewer, and the contract imports none of its types.

**Timeseries scope.** A timeseries distribution is one origin of a station type (ADR 0042 of the
catalog): its access URL carries a fixed query such as `where=sorigin.eq.SBB`. `seriesScopeOf` builds
`{ stype, fixed }` once from `computeDistributionTarget(...).query`, and every request builder of
`timeseriesApi.ts` (latest, station latest, history, sparkline, data types) takes that scope and
merges its own parameters through `mergeFixedQuery`: every key is carried, a filter of the API's
language narrows the fixed one, nothing reads `where` by name. A series on the charts names the
distribution that holds it, which the picker, the chart requests and the inspect link use. A link
made before that, or a station of a `static` distribution sent to the charts, finds its distribution
by asking each series distribution of the station type (of the dataset, when known) for the station,
`limit=1` (`findSeriesDistribution`). The series page finds the station of its series the same way,
asking each station distribution of the dataset's station type for one inventory row
(`findStationDistribution`). A record of a series distribution is a series only when its
scoped latest value exists.

**Data.** Each body owns its load composable (the series list's wraps `fetchLatest`), paging, area, errors and URL keys.
The configured bodies keep TableView's loader. New list bodies render the existing `TableContent` and
`TableFooter`.

**URL state.** A body documents its keys in its folder's `urlState.ts` (`decode`, `encode`, round-trip
tests). Keys a legacy URL can carry are kept verbatim. A key of a configured page that the API must not see
(the series table's `sel` and `ex` in a station detail) is listed in its family's `pageParameters` in
`adapters.ts`.

**i18n.** Plain files `src/domain/viewers/<folder>/en.json`, merged under `viewers.<folder>` by one
`import.meta.glob` in `src/i18n.ts`.

**Tests.** `viewers/registry.test.ts` finds every row by its key, fails on overlapping keys, opens
one distribution of each kind the catalog seeds register (`__fixtures__/seed-distributions.json`)
with its viewer, covers the three unsupported states, and checks that every non-retired snapshot
distribution opens; `catalog-check.mjs` runs it against the live catalog. `standardComparison.lint.test.ts`
proves the lint rule. Per folder: load composable tests on trimmed recorded responses (no network),
`urlState.test.ts`, and a mount test of each body.

### Content and timeseries on the contract

| Viewer (folder) | family | row | body | capabilities |
|---|---|---|---|---|
| `content` (`content/`) | content | `opendatahub-content`, `static` | TableView / DetailView | all but charts and feed |
| `timeseries-stations` (`timeseries/`) | timeseries | `opendatahub-timeseries`, `static` | TableView / DetailView | export, search, filters, columns; charts `stations` |
| `timeseries-series` (`timeseries/`) | timeseries | `opendatahub-timeseries`, `realtime` | SeriesList / SeriesPage | export, filters; charts `series` |

`timeseries-series` keeps `family: 'timeseries'`: its records are read through the timeseries API
family. Its record is always a series.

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
is a series when `parseSeriesKey` reads it and its station type is the distribution's
`standard.entity`; any other id says "not a series of this distribution". Stations open in the
inventory distribution, never in the series one: `SeriesFacts` names the station with the reference
box of the generated detail views (`SubCategoryItem` with `internalReference`), a router link to the
station's record once `findStationDistribution` has found its inventory, plain text otherwise. The
series page renders its own Chart/JSON sub-bar.

### Live feeds: GTFS-RT, SIRI and GBFS

`realtime/` and `gbfs/` read their feed in the browser. A GTFS-RT or SIRI row names the viewer of
its entity, `realtimeVehicles`, `realtimeTrips` or `realtimeAlerts`, each with its own list body,
filters and (for trips and alerts) record body around shared frames (`RealtimeListFrame`,
`RealtimeRecordFrame`), and the format it is read in (`gtfsRtJson`, `gtfsRtProtobuf`, `siriXml`,
`siriJson`, in `realtime/formats.ts`), which picks the `Accept` header and the decoder and reaches
the bodies as their `format` prop. GBFS has one row, whatever its nature. The protobuf decoder, with the vendored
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

**Bodies.** One distribution is one page: the sub-bar (`live/ui/LivePageBar.vue`, `LiveBar` wired to the
page's live document and its `tab`, `pause` and `refresh` keys) holds the views of the feed
as tabs (Vehicles, Trips or Alerts, and Feed; GBFS: Stations, Free vehicles, System, Feeds), the read
state, Pause and Read now. Tables are `TableContent` with registered cells (`LiveNameCell`, `LiveAgeCell`,
`RealtimeDelayCell`, `RealtimePeriodCell`, `RealtimeRefsCell`, `GbfsAvailabilityCell`, `GbfsStateCell`);
a table beside a map selects through `selectedRecordId` and `select`, and the map's selection is the URL's
`sel`. A table with no rows says so in its `#empty` slot. A map with nothing to place frames the `area` it is
given (GBFS: the distribution's catalog `bbox`), else the app's default view. Vehicle maps draw `marker: 'callout'` with `liveFeatureStyle`, as the home does. A trip or an alert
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
`stop-sequence`, `dates`, `passing-times`, `lenses/lensComponents.ts` by name) is a category, read
through the one lens operation, `transitGraphApi.lens(distribution, type, id, lens, { date })` at
`/{distribution}/{type}/{id}/lenses/{lens}`, whose answer names its `lens` and is refused when it names
another; a kind no layer types has an XML category. The category is
the hash, so it is valid before the references load.

**States.** A 404 on the descriptor is "no graph yet" with a link to the catalog; a 503 or no
answer is "unavailable" with Try again; any other failure shows the service's detail.

## 3. The station table and its detail (timeseries/)

**A. Sparkline cell** *(new)*. `viewers/timeseries/cells/TimeseriesSparklineCell.vue` is declared as
`timeseriesCell.TimeseriesSparklineCell` in the folder's `cells/`, the pattern every viewer cell follows.
It is configured in `config/mobility/stationTypes/stationTypes.listView.ts`.
The station type to data type map lives in `params`, with defaults set in that config:

```ts
{ title: 'Last 24 h', component: timeseriesCell.TimeseriesSparklineCell, class: 'w-40',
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
`recordLocation` is optional: a table whose rows open no record still runs its actions and shows no detail
link. The series table of a station opens each series in the series distribution that holds the station
(`useSeriesSource().holder`, the one "Show in charts" reads), once it is found.
`DetailsLinksDropdown` renders them after its fixed items. `viewers/timeseries/rowActions.ts` defines two:
- `timeseries.showInCharts` reads the station's series with `fetchStationLatest` (`limit=-1`). It plots every
  number and text series, the first 16 (`MAX_SERIES`), and opens `/charts` through `chartsLocation`, which
  adds `of=<count>` when more were sent so the page says "the first 16 of N".
- `timeseries.goToTimeseries` opens `recordLocation(scode)` with `#measurements`.

**C. Timeseries category.** One category, `config/mobility/timeseriesCategory.ts` *(new)*, replaces
"Measurements" in both `stationTypes.sharedView.ts:156-184` and `stationTypesLatest.sharedView.ts:163-191`.
It is labelled "Timeseries" and keeps the slug `measurements`, so old `#measurements` links still land.
Its one property uses `timeseriesCell.SeriesTableCell` *(new)*, `viewers/timeseries/cells/SeriesTableCell.vue`,
with `objectMapping: { stationType: 'data.0.stype', stationCode: 'data.0.scode' }`.

The cell reads that station's series with `fetchStationLatest` (`limit=-1`, as `SeriesSummary` via
`toSeriesSummary`). It does not use the record's `data`: the detail request carries no limit
(`apiLocation.ts:149-153`) and the API cuts it at 200. It renders `viewers/timeseries/series/SeriesTable.vue`
*(new)*. The SeriesList of a `timeseries` distribution renders the same component, fed page by page by `fetchLatest`. One
component, so the columns, JSON leaves (`ex`), row actions, "Add to chart" bar, text colour and the
failed read (its `error` prop) and the Detail link of each row to its series page are the same in both.

`MeasurementsCell.vue`, `MeasurementsCellTable.vue`, their `CellComponent` entry
(`cellComponents/types.ts:49`) and their registration (`registerCellComponents.ts:49,208-209`) are
removed.

## 4. Adding a format

1. Create `src/domain/viewers/<folder>/` with `index.ts` exporting `defineViewer({ body, props, capabilities, ... })`.
2. Put its bodies, load composables, `urlState.ts`, `en.json` and tests in the folder.
3. Add one row per catalog key to `viewerTable` in `registry.ts`; use `*` only for a fact it ignores.
4. Add one distribution per row to `__fixtures__/seed-distributions.json`, as the catalog seeds register it.
5. With cells or row actions: `cells/names.ts`, `cells/index.ts`, and one line in `extensions.ts`.
6. With a layer on the home map: `live` on the row names the decoder (`live/liveFeed.ts`).
7. A record body that is not the configured detail draws through the shared pieces, not a page of its
   own: `RecordSubBar`, `GeneratedDetail` with a config built from `datasets/ui/common/generatedDetail.ts`
   (`detailCategory`, `detailSection`, `textProperty`, `urlProperty`; see `realtime/alertDetail.ts`,
   `gbfs/systemDetail.ts`, `transit/detailConfig.ts`), `ToolBoxField` with the `*Custom` controls for its
   filters, `LivePageBar` for a live page, and the one date formatter `components/utils/dateTime.ts`.
   A viewer whose record bodies show less of the header than its list sets `recordCapabilities`.

Nothing in `pages/`, `routes.ts`, the shell, the header, `catalog/`, `cellComponents/`, `datasets/`,
`live/`, `home/` or another viewer changes: the catalog asks the viewers through
`catalog/viewerLookup.ts`, which `appExtensions.ts` fills with the registry.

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
   (selection) and `#row-after` (leaf rows) slots, and an `#empty` slot that replaces the page-wide empty state
   in a table that shares its page; `layout="content"` sizes its columns to their content (the series table). `TableFooter` takes `recordCount` and an optional
   `totalItems`, with "Next page" when it is absent. TableView passes today's values. Tests: render guard
   unchanged, component tests of the new props.
5. **Domain switches into the family**, only where a configured body needs it, one per PR. Each switch
   keeps its existing tests.
6. **Checks.** An ESLint `no-restricted-syntax` rule forbids comparing to a standard-name literal in
   `src/domain/datasets` and `src/pages`. `catalog-check.mjs` runs `src/domain/viewers`.
7. **`/charts` page** in `src/domain/timeseries/` (decoded `ChartsState`, `fetchHistory`), so every later
   link into it has a target. Tests: its own, including `/charts?p=…` route resolution (not part of the legacy corpus).
8. **Series list and series page**, with `SeriesTable` and its "Add to chart" bar. Test
   `seriesList.legacyQuery.test.ts` *(new)*: the legacy `limit`, `offset` and `where` of a legacy latest-values URL
   produce exactly today's API request for that URL. Mount tests: a record id that is not a series key
   of the distribution's station type says so.
9. **Station table** (§3): sparkline cell, row actions, the shared Timeseries category, removal of
   `MeasurementsCell`. The render-guard snapshots are updated once, for the new column, actions and
   category only.
10. **New formats**, one folder each.

## 6. Guards

**`legacyUrls.test.ts` (routing guard, exists).** Owned by a separate agent. It stubs the pages and
asserts only route name, params, query and hash. Its corpus `src/domain/catalog/__fixtures__/legacyUrls.json`
holds 311 URLs of the kinds `table|detail|edit|raw|new` (128, 91, 85, 3, 4), each with its source on
`main`. They are checked against the frozen catalog snapshot `__fixtures__/legacyUrls.catalog.json`, a copy
of the distribution summaries of the catalog seed under ADR 0042 (303 distributions cut by provider). Under it an
old URL that names no provider matches several distributions and stays on the legacy route, which keeps
rendering it: 165 expectations changed from a redirect (or an `edit` with `distributionId`) to `legacy`
(`Accommodation`, `AccommodationRoom`, `ODHActivityPoi` with or without `tagfilter`, `ParkingStation`,
`ParkingSensor`, `EChargingStation`, `EnvironmentStation`, and their `*/latest`). `Flight` and `ParkingFacility`
stay legacy too: their one distribution fixes a `where=sorigin…` the old URL does not carry. The endpoints that
now have exactly one distribution without a fixed query redirect (`District`, `Municipality`, `Region`,
`TourismAssociation`, `ExperienceArea`, `Trip`, `Weather`, `Weather/District`, `Weather/Measuringpoint`,
`WeatherHistory`, `WineAward`: 35 rows moved from `legacy`). Ten rows were added that name the provider
(`Accommodation?source=lts`, `ODHActivityPoi?tagfilter=museums&source=siag`, `ParkingStation?where=sorigin.eq.SBB`,
four `*/latest` with an origin and paging keys) and keep the redirect with the fixed query dropped covered. The preset-`distributionId` edit row names
`accommodation.lts.rooms`, as `accommodation.rooms` is gone.
Rows to add:
- the latest values of a station type with every legacy key, e.g.
  `/dataset/table/mobility/v2/flat/ParkingSensor/*/latest?where=sactive.eq.true&offset=200&limit=50&select=scode,mvalue`
  (in the corpus; under ADR 0042 two origins share the path, so it stays on the legacy route, and with
  `where=sorigin.eq.SBB` on `ParkingStation` it redirects to `parking-stations.sbb.timeseries`);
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

- No standard name outside the rows of `registry.ts`. No domain switch outside the family module.
  Consumers read the viewer, its `capabilities` or its row.
- No matching by id, id suffix (`.static`, `.timeseries`), access URL, record id shape or row order.
- No route, page under `pages/`, or header fork per format. No copy of `TableView`, `TableContent` or
  `DatasetBaseLayout`. A second series table next to `SeriesTable` is a copy too.
- No tabs between distributions, and no links between them except between a station and its series: the
  series page's station reference and the station table's series rows, each target found by asking the
  candidates, never by id.
- No rewrite of `TableView` or the `DatasetConfig` machinery to unify content and timeseries.
- No mandatory adapter interface or plugin hooks "for later". A viewer is the shape in §2, and its body owns its data.
- The viewer registry stays out of the map web component, which keeps reading catalog data
  (`preview != null`) and does not bundle it.
- No fetch in components and no network in tests.
- No state a reload loses: the filter, the tab and the feed or category a page shows are in its address
  (query or hash), never in a ref alone.
- No raw `<select>` or `<input>` in a viewer: `SelectCustom`, `InputCustom`, `CheckboxCustom` and
  `ToolBoxField`, so every filter looks alike.
- No layout flag on a shared table for the phone: `TableContent` decides from `useNarrowScreen` (the row is
  the link, the column holds the actions), so no viewer passes one.
- No second date format or enum label: `formatDateTime` and `enumText` (`live/liveText.ts`) write them.
- No import of a viewer from `catalog/`, `datasets/`, `cellComponents/` or `timeseries/`: they declare
  the contract (`catalog/viewerContract.ts`) and the viewers plug into it.
- No renamed registry key without accepting "base changed" for saved views.
- No category slug renamed (`#measurements` stays).
- No re-export shims left after a move.
