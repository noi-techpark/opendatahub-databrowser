# Add series: what data and APIs can feed the picker

Measured on 2026-12-01, anonymous requests, from one workstation, after a warm connection. Production timeseries API: `https://mobility.api.opendatahub.com`. Catalog: `https://catalog.opendatahub.testingmachine.eu/v1`. No production catalog host answered. The test timeseries instance differs in content (60 station types, 160,215 stations, 730 type pairs), so production is the reference.

## 1. How the picker gets its data today

- `usePickerDistribution.ts` takes the distributions from the catalog: `GET /v1/distributions?standard=...&lifecycle=...` in pages (`catalogApi.ts`, `loadDistributionSummaries`, cached once). `seriesDistributionsOf` keeps those whose viewer declares `charts: 'series'`. Each gets a `SeriesScope`: `standard.entity` (the station type) plus the fixed query of its `accessURL`, for example `where=sorigin.eq.SBB`.
- `usePickerItems.ts` asks one page (50) of `GET /v2/flat/{stype}/*/latest?where=...&limit=50&offset=N` (`timeseriesApi.ts`, `latestUrl`). The text box becomes `or(sname.ire."x",tname.ire."x",tdescription.ire."x")`, "active only" becomes `sactive.eq.true`. The scope's fixed query is and-ed in. Nothing is selected, so each row carries `smetadata`, `mvalue`, `tmetadata`.
- A row shows data type, station name and code, period, forecast tag and the last value (`ChartsPickerItem.vue`). `mvalidtime` is parsed (`rows.ts`) but the picker does not show it. The API gives no total, so paging is "next while the page is full".
- A chart key is `chartKey(distribution, ref)`, so every placed series needs a distribution id. This matters for removing the distribution step.
- `/v2/tree` is not used by the picker. The station detail uses `fetchStationLatest` (`/v2/flat/{stype}/*/latest?where=scode.in.(...)`). `fetchDataTypes` (`/v2/flat/{stype}/*/latest?select=tname,tdescription`) serves `SeriesFilters.vue` only.

## 2. Timeseries API (Ninja) findings

Spec: `GET /v2/apispec`. Query parameters are `where`, `select`, `limit` (-1 disables), `offset`, `distinct`, `shownull`, `timezone`, `origin`. There is no `orderby`, no count and no total.

| Request | Result | Size | Time |
|---|---|---|---|
| `/v2/flat` (station types) | 53 types (id, description, links) | 17 KB | 0.75 s |
| `/v2/flat/*?select=stype,scode,sname,sorigin,sactive&limit=-1` | 125,585 stations, 60,225 active, 67 origins; EChargingPlug 46,618 and EChargingStation 25,548 lead | 17.3 MB | 6.1 s |
| `/v2/flat/*/*?select=stype,tname,tdescription,tunit,ttype&limit=-1` | 598 (type, data type) pairs, 46 types, 500 distinct `tname`, no `tname` with two units or descriptions; 53 without description, 248 without unit | 75 KB | 0.7 s |
| `/v2/flat/*/*?select=stype,scode,tname&limit=-1` | 202,935 (station, data type) pairs | 20.5 MB | 4.4 s |
| `/v2/flat/*/*/latest?select=stype,scode,tname,mperiod,mvalidtime&limit=-1` | 178,619 series (with period), 169,144 without; 94,521 stations; 233 data types; 318 (type, data type) pairs | 36.4 MB | 5.3 s |
| same, `limit=50`, with `sname,tdescription,tunit` | first 50 series, no filter | 13 KB | 2.7 s |
| same, `limit=1000` / `limit=200` | | 176 KB / 47 KB | 3.2 s / 3.9 s |
| same with `where=tname.eq."free"`, `limit=50` | | 12 KB | 0.14 s |
| same with `where=sname.ire."laurin"`, `limit=-1` | 76 series | 22 KB | 1.2 s |
| `/v2/flat/*?select=...&where=or(sname.ire."laurin",scode.ire."laurin")&limit=-1` | 23 stations of 8 types | 3.5 KB | 0.95 s |
| `/v2/flat/*?select=stype,scode,sname&where=scode.ire."%5E105"&limit=5` | stations whose code starts with 105, all types | 0.4 KB | 0.3 s |
| `/v2/flat/*/*?select=stype,tname,tdescription,tunit&where=or(tname.ire."temperature",tdescription.ire."temperature")&limit=-1` | 17 pairs, 13 names | 2 KB | 0.15 s |
| `/v2/flat/ParkingStation/*/latest?select=scode,sname,tname,tdescription,tunit,mperiod,mvalidtime,mvalue&where=scode.eq."105"&limit=-1` | one station, all its series | 9.9 KB | 0.14 s |
| `/v2/flat/*/*/latest?select=stype,scode,tname,mvalidtime&where=and(stype.eq."ParkingStation",scode.eq."105")&limit=-1` | same across `*`; `scode` alone matches other types too | 6.5 KB | 0.18 s |
| `/v2/flat/*/{tname}/latest?select=stype,scode,sname,sorigin,sactive,mperiod,mvalidtime&limit=-1`, `free` / `air-temperature` / `number-available` | 271 / 1,205 / 39,867 series | 66 KB / 248 KB / 10 MB | 0.2 s / 0.24 s / 2.2 s |

Observations:

- **Station types**: `/v2/flat` is the list. `/v2/tree` carries the same data nested and is 3 s slower for the same list (3.0 s against 0.75 s, `limit=1`); it adds nothing the picker needs.
- **Stations across types**: `/v2/flat/*` works. `where=` on `sname`, `scode`, `sorigin`, `stype`, `sactive` works server side. `sname.ire` is a regular expression, so the existing `escapeRegExp` must stay. A literal `^` or `{` unencoded gives a Tomcat 400 HTML page, so keep `encodeURIComponent`.
- **Data types across types**: `/v2/flat/*/*` with `select` and `distinct` (default true) collapses to one row per (type, data type). It carries `tname`, `tdescription`, `tunit`, `ttype`. `tname`, `tdescription` accept `ire`. It lists 598 pairs but only 318 have a latest value (280 listed pairs have none, for example `EnvironmentStation` `BAR_*`), so a list built from it needs the latest to say which are live.
- **Latest and freshness**: `/latest` rows carry `mvalidtime` as a string `"2026-12-01 16:10:00.000+0000"`. It cannot be filtered or ordered (`mvalidtime.gt` returns 400: "not a valid operator for a value of type STRING"). Freshness can therefore only be computed client side. Of 178,604 rows, 109,217 are within one day and 111,187 within 7 days (`2026-12-01`). 15 rows hold years 2183 to 55174 and 1,398 are more than a day in the future (forecasts), so the client must clamp.
- **`sactive` is not freshness**: active station `105` of `ParkingStation` has `mvalidtime` 2021-12-26.
- **Series with no `select`** ship `smetadata`; ParkingStation alone is 12.7 MB for `/*/latest` unselected. Always send `select=`.
- **Unfiltered cross-type `latest` is slow** (2.7 to 3.9 s for any page size; the filtered forms above run 0.14 to 1.2 s). Always send a `where=` or a type.
- **Rate limit**: the headers say `x-rate-limit-policy: Anonymous`, limit 10. I made about 60 requests with 1.5 s pauses and never saw `remaining` fall below 9, so the window is not observable from outside. The code already maps 429 to `TimeseriesQuotaError`.

## 3. Catalog API findings

- **Distributions** (`GET /v1/distributions?standard=opendatahub-timeseries&pagesize=100`, max 200): 186 on the test catalog (97 static, 89 realtime), 46 station types, 26 datasets, 35 provider names, 0.3 to 0.4 s per page, 114 KB total. Each has `standard.entity`, `nature`, `providers[]` (name, licence, `closed`), `accessURL` with its `where=sorigin...`. Every realtime one is `/v2/flat/{stype}/*/latest?where=sorigin...`. So the catalog is the map from (station type, `sorigin`) to a distribution id and to a human provider name. It says nothing about stations or measurements.
- **Timeseries index** `GET /v1/timeseries?q=&pagenumber=&pagesize=` (max 200; contract `listTimeseries`, ADR 0023): 215 series names on the test catalog, 2 pages, 40 KB, 0.29 s. Per name: `unit`, `description`, `type`, `periods[]`, `stationTypes[]`, `datasets`, `distributions` (counts). `q` matches name and description. `GET /v1/timeseries/{name}` adds the distributions carrying it (`id`, `datasetId`, `title`, `stationType`, `nature`, `period`), 0.19 s, 6 KB for `free`. It is a pipeline snapshot of non-retired distributions, so it lags and has no station counts, no `sorigin`, no freshness. `periods` is noisy (about 110 values for `air-temperature`). Names include opaque ids (`1aJW6sEGo...:101665089`, station type `Culture`).
- **Per-distribution slice**: `GET /v1/distributions/{id}` returns `enhancement.timeseries[]` (name, unit, description, type, period, `url`) and `facts` (`stations`, 11 for `parking-stations.bolzano.timeseries`). That is 89 calls to read all, and the list endpoint omits `enhancement`.
- **Entry search** `GET /v1/entries?q=` (ADR 0039, `contracts/entries.openapi.yaml`): returns `id`, `code`, `title`, `kind`, `distributionId`, `datasetId`, `url`, `point`, `match`. It is ranked (exact code, code prefix, trigram title with typo tolerance, accent folding) and answers in 3 to 120 ms per the ADR. It indexes records with geometry from non-realtime distributions only; for `timeseries`-flow distributions the station `scode` is the code. It returns no data types and no measurements. **It answered 503 `entries-unavailable` on the test catalog** (`/v1/entries` and `/v1/entries/readyz`), so I could not test it live. The databrowser home search already calls it and handles the 503 (`domain/home/search.ts`).
- **Station counts per data type or "stations matching text"**: the catalog serves neither. Stations are not stored in the catalog (ADR 0006), except as entries.

## 4. Gaps and where to close them

| Gap | Cheapest place | Owner |
|---|---|---|
| Freshness per series in one call | Existing: `/latest` with `select=...,mvalidtime`; compute age client side, clamp future and absurd years | Databrowser |
| Data type label, unit, type across station types | Existing: `/v2/flat/*/*?select=stype,tname,tdescription,tunit,ttype` (75 KB, 0.7 s, once per session); the catalog index duplicates it for registered series | Databrowser |
| Provider per station | Existing: `sorigin` in each row; map to provider via the loaded distributions' `where=sorigin` | Databrowser, with the catalog distributions it already holds |
| Distribution id for a series (chart key) | Client: match (`stype`, `sorigin`) to the scope of a loaded distribution (the fixed queries are in the 186 `accessURL`s); `findSeriesDistribution` already does a per-station lookup | Databrowser |
| Station count per data type | Client aggregation only when a type is opened (66 KB to 10 MB). A catalog index field would need a count in `timeseries.observe` and the index step; the count lags | Catalog `timeseries` flow and `timeseries-index` (rules 4, 10); only if the owner wants counts without a request |
| Latest-value filter or sort by `mvalidtime` | Not possible in the timeseries API today | Timeseries API (`opendatahub-timeseries-api`), outside this scope |
| Entry search on test | Enable the module (`entries-unavailable`) | Catalog operations |

A copy of `mvalidtime` in the catalog would be a second copy of measured data, against catalog rule 6 and the realtime signal; keep freshness with the timeseries API.

## 5. Recommendation

Drop the distribution step; keep it as an implicit scope. Scoping a query to one distribution is not needed to search, but the placed series needs a distribution id, resolved at tick time from (`stype`, `sorigin`).

**Station first.** Driver: timeseries API directly.
1. Empty query: station types from the catalog distributions already loaded, grouped by provider (no new request).
2. Text: `GET /v2/flat/*?select=stype,scode,sname,sorigin,sactive&where=or(sname.ire."<q>",scode.ire."<q>")&limit=50`. Group by station type. Budget: under 1 s, under 50 KB, debounced and cancelled (AbortSignal exists in `fetchLatest`).
3. Expand a station: `GET /v2/flat/{stype}/*/latest?select=scode,sname,tname,tdescription,tunit,ttype,mperiod,mvalidtime&where=scode.eq."<scode>"&limit=-1`. Budget: 0.2 s, about 10 KB. "All types of a station" is this response; for several stations of one type use `scode.in.(...)`. Freshness shows from `mvalidtime`.
4. Use `/v1/entries` as an optional fuzzy and code-prefix helper only after it is deployed on the target catalog. It is not the primary, because it skips realtime-only stations and returns no data types.

**Data type first.** Driver: timeseries API for the list, catalog for scope.
1. Load once: `GET /v2/flat/*/*?select=stype,tname,tdescription,tunit,ttype&limit=-1` (0.7 s, 75 KB), grouped by `tname`, searched client side (500 names). Label with `tdescription`, falling back to `tname`. Offer the catalog's `GET /v1/timeseries?q=` only to hide types no registered distribution serves; its list is shorter (215) and may lag.
2. Opening a type: `GET /v2/flat/*/{tname}/latest?select=stype,scode,sname,sorigin,sactive,tname,tdescription,tunit,ttype,mperiod,mvalidtime,mvalue&where=sactive.eq.true&limit=N&offset=M`, grouped by station type. Never send `limit=-1` for a type: 13 types exceed 1,000 series, the three largest 10 MB. As built (sizes are the response body, uncompressed as the browser parses it and gzipped as it is transferred, measured 2026-12-01 on production):
   - The kind of the values is read first, once per data type, by a request of its own: `select=mvalue&limit=3`, the first value that is there deciding (one row alone could have none). It is apart from the pages because the API orders rows by the fields asked: a probe row and pages without `mvalue` returned the same series twice and missed another (`free-bike-status`: 36 rows, 35 unique).
   - Every page then asks the same fields from offset 0, 1,000 rows a page.
   - With numbers or text pages hold the values: 300 to 420 KB uncompressed, 19 to 31 KB gzipped, 0.35 to 1.1 s (`air-temperature` 299 KB / 19 KB, `number-available` 365 KB / 21 KB).
   - With JSON values pages are read without `mvalue` (about 360 B a row; `mvalidtime` stays, so freshness holds). Only two data types carry JSON in production. `predictedForecastedOccupancy` has 808 active rows, 3.05 MB with their values, 413 of them `{"predictions": []}` with no leaves; without values the 808 rows are 293 KB. `free-bike-status` is 5.2 MB for 36 rows with values, 13 KB without. The panel lists each such series whole, not tickable, with "Choose parts", which opens its station in By station; that single-station request lists its leaves (up to 200 per value, with a note when cut).
   - The API sends the stations long silent first and cannot order by time (`air-temperature`: the first 1,000 active rows are all stale, the 92 fresh MeteoStation rows follow). So the panel reads further pages while none read is fresh, at most 3 pages in all (3,000 rows, at most about 1.3 MB uncompressed and 95 KB gzipped), saying how many it has read. More is read on request.
   - A group mounts its fresh rows a hundred at a time and keeps the stale ones behind "Show N stale"; a station's series are mounted a hundred at a time too.
   - The API keeps no stable order between pages either, even with the same fields: on `number-available` the pages at offsets 0, 1,000 and 2,000 overlapped by 90 and 247 rows, 2,663 of 3,000 unique. The panel keeps each series once, where it first came, and counts only those; a list read over several pages says it may miss a series. A data type that fits in one page is exact.
3. "One type across stations": tick the whole page or the whole group. Count on the client only what was loaded; there is no total.

**Budgets**: first paint under 1 s, any search under 1 s and 50 KB, expansion under 0.3 s, no request over 1 MB without a user action, total payload of one session under 1 MB. Never fetch the 20 to 36 MB matrix.
