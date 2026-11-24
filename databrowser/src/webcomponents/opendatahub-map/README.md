<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

# OpenDataHub map components

Two Vue 3 custom elements with a shadow root, built from this folder:

| Element                         | What it is                                                                                                                                                                                |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `<opendatahub-map>`             | The raw map: OpenDataHub datasets or distributions as pins, clusters, lines and polygons on geo-api vector tiles, an optional detail panel, and events. No rail, no header, no frame.     |
| `<opendatahub-databrowser-map>` | The databrowser's map view: overlay frame, header with counts, language picker, close button, dataset rail with search and the note box. It renders `<opendatahub-map>` for the map area. |

The composite is the product owner's reference: it reproduces the databrowser's old map view (as of
`origin/main` bf0fafd1, `domain/datasets/ui/mapView/**`) in layout, Tailwind classes, colours,
fonts and behaviour. What differs is where data comes from: the dataset list from the catalog API
instead of `/v1/MetaData`, and geometry from geo-api vector tiles instead of downloading every
record. The specification is `docs/workpackages/tooling-integration/map-component.md` in the
catalog repository.

The folder is self-contained so that it can move to its own repository
(`webcomp-opendatahub-map`) without changes: it imports nothing from the rest of the databrowser.
The databrowser's design tokens are copied into `style.css` (Tailwind 4, compiled into each shadow
root); the components copy the old Vue components' markup.

## Run, test, build

From `databrowser/`:

```sh
npm run dev:webcomponent      # demo at http://localhost:5174/
npx vitest run src/webcomponents
npm run build:webcomponent    # dist-webcomponent/opendatahub-map/
```

The demo page `index.html` takes `?component=raw|composite` (default `composite`) and the
catalog's parameters: `http://localhost:5174/?catalog=http://localhost:8000/v1&dataset=<id>` or
`...&distribution=<id>`. Without a dataset the composite opens with nothing ticked and the full
dataset list in the rail, as the old map did. Without `catalog` the page uses `<origin>/v1`, which
the dev server proxies to `http://localhost:8000` (as it does `/tiles`). Without any parameter the
page shows a gallery of both kinds. Other parameters: `selected`, `language`, `site`
(catalog-site), `tools`, `record`, `center`, `zoom`, `detail`, `tiles`, `layers`, `minzoom`,
`maxzoom`, `style-light`, `cluster-radius`, `cluster-max-zoom`, `closable`.

One bundle registers both elements; the ES module exports the definers.

| File                    | Contents                                                                               | For                                              |
| ----------------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------ |
| `opendatahub-map.js`    | one script (IIFE) with Vue, maplibre-gl and its worker inside; registers both elements | the web component store, CDNs, third-party pages |
| `opendatahub-map.es.js` | the components only; `vue` and `maplibre-gl` stay imports                              | hosts that ship both, such as the databrowser    |

The ES module exports `defineOpenDataHubMap()`, `defineOpenDataHubDatabrowserMap()` (which also
registers the raw element it renders) and `defineAll()`; none registers anything by itself.
MapLibre's worker starts from a Blob in the script build, so a host with a strict `worker-src` CSP
uses the ES module.

The elements ship no fonts. Hosts that want the databrowser's look load Source Sans Pro as
`SourceSansPro` (400, 600, 700); the pins' letters are drawn with it when it is loaded.

## `<opendatahub-map>` attributes

Properties have the camel-cased names (`catalogUrl`, `styleLight`, ...), with one exception:
`dataset` is a read-only property of every HTML element, so the property is `datasetId`.

| Attribute                                   | Meaning                                                                                                                                            |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `catalog-url`                               | Catalog API base; `/v1` is appended unless present. Required unless `tiles` is used.                                                               |
| `catalog-site`                              | Catalog frontend base for "Detailpage of dataset" (`{catalog-site}/datasets/{id}`). Omitted: no such link.                                         |
| `dataset`, `datasets`                       | Dataset id(s), comma-separated: each one's merged `preview` tiles.                                                                                 |
| `distribution`, `distributions`, `selected` | Distribution id(s), comma-separated: each one's `enhancement.preview`. A distribution of a drawn dataset is not drawn twice.                       |
| `tiles`, `layers`, `minzoom`, `maxzoom`     | A raw geo-api tile template, without the catalog. `layers` defaults to `points,tracks,areas`. The detail shows properties and `href` only.         |
| `detail`                                    | `panel` (default): a click opens the detail panel. `none`: no panel, the host renders its own from the events.                                     |
| `language`                                  | `en` (default), `it`, `de`, and the databrowser's other languages for the rail: titles and UI strings.                                             |
| `style-light`                               | Basemap style; default OpenFreeMap `positron`, as the old map.                                                                                     |
| `center`, `zoom`                            | `lng,lat` and a number; defaults `11.3551,46.4997` and `6`.                                                                                        |
| `record`                                    | `<distributionId>/<recordId>`: selected once rendered in view; otherwise `opendatahub-map:error` reports it. Persist `center` and `zoom` with it.  |
| `tools`                                     | Tool ids allowed for the tool actions. Default: every matching tool.                                                                               |
| `cluster-radius`, `cluster-max-zoom`        | Clustering sent to geo-api as `clusterradius` and `clustermaxzoom`. Defaults 50 and 16: the old map's supercluster settings (`mapView/consts.ts`). |

Methods on the element: `select(distributionId, recordId)` (true when the record was in view),
`clearSelection()`, `fitTo([west, south, east, north])` and `pinsInView()` (screen positions of the
rendered pins and clusters, for tests and scripts).

The raw element fills the height of its container, `32rem` by default; size it with CSS
(`opendatahub-map { height: 100vh }`). Its layout follows the element's width, not the window's:
below 36rem the detail is a bottom sheet.

## `<opendatahub-databrowser-map>` attributes

It takes the raw element's `catalog-url`, `catalog-site`, `dataset`, `datasets`, `distribution`,
`distributions`, `selected`, `language`, `style-light`, `center`, `zoom`, `record`, `tools`,
`detail`, `cluster-radius` and `cluster-max-zoom`, passes the map ones on, and adds:

| Attribute  | Meaning                                                                                                                     |
| ---------- | --------------------------------------------------------------------------------------------------------------------------- |
| `overlay`  | Boolean: the frame covers the window with the old dialog's dimmed backdrop (`fixed inset-0`). Default: fills its container. |
| `closable` | Shows the close button, which fires `opendatahub-map:close`. Default `true`.                                                |

`dataset`, `distribution` and `selected` preselect rows of the rail; the user can change them. The
rail ticks a dataset by ticking all of its distributions that have a preview and draws the
dataset's merged preview; ticking some of them draws those distributions only. Layout follows the
element's width: below 48rem (the old `md:`) the rail becomes the "Datasets" button's panel. The
language picker switches the composite's language and the map's.

## Events

DOM events with `bubbles` and `composed`; the composite's map events pass through it.

| Event                      | `detail`                                                                 | Cancelable                                                                             |
| -------------------------- | ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| `opendatahub-map:state`    | `{center, zoom, selected, record}` after a move or a selection change    | no                                                                                     |
| `opendatahub-map:feature`  | `{datasetId, distributionId, recordId, title, href}`                     | no                                                                                     |
| `opendatahub-map:cluster`  | `{distributionId, count, members}`                                       | no                                                                                     |
| `opendatahub-map:navigate` | `{kind: 'tool'\|'api'\|'catalog'\|'area'\|'table', toolId?, url, bbox?}` | yes: call `preventDefault()` to route internally; otherwise the URL opens in a new tab |
| `opendatahub-map:error`    | `{distributionId?, message}`                                             | no                                                                                     |
| `opendatahub-map:close`    | `{}` (composite only)                                                    | no                                                                                     |

The components never write the page URL; hosts mirror `state` into their own query.

## Rendering and performance

Pins and clusters are MapLibre symbol layers, not HTML elements. The old pin SVG (`MarkerIcon.vue`:
outline, colour disc, letter, white count patch, drop shadow) is drawn once per dataset colour,
letter and state to a canvas and registered with `map.addImage` when MapLibre first asks for it
(`setMissingStyleImageResolver`); the count is the layer's text. States: normal, grey (`#d2d2d2`
for datasets other than the active one, as the old map), active (stroke and saturation, a second
layer on top filtered by the tile id). Clicks go through `queryRenderedFeatures`. HTML exists only
for the detail panels. Lines and polygons are the old map's layers (round caps, 2 to 4 px growing
from zoom 10 to 16, polygons at 2 % fill, the selected one thicker through feature state).

## Detail, actions and clusters

- A click on a pin, a line or a polygon opens the old record detail: dataset letter badge and title,
  `ID:` and the other properties the tile carries, "Record-specific information" with one button
  per tool that has a `recordUrlTemplate` for the distribution's standard and nature ("Open in the
  databrowser", filled with `{distributionId}`, `{datasetId}`, `{recordId}`) and "Raw" for an
  absolute `href`, and "Dataset-specific information:" with "Detailpage of dataset" (when
  `catalog-site` is set) and "Table view" (the tool's `urlTemplate`).
- A cluster opens the old cluster detail: "Cluster for <dataset> with N markers", "Open in table
  view" with the info popover (through each tool's `areaUrlTemplate`, `{bbox}` =
  `west,south,east,north`), and, when geo-api sends them (2 to 10 members), a searchable member
  list; each member opens its record with "Back to cluster". Larger clusters show a hint and "Zoom in"
  (two levels).
- The cluster's area is the cell of geo-api's grid that holds the cluster: `round(512 / (1.7 *
radius))` cells per tile edge, whole cells so that neighbouring tiles agree
  (`ClusterOptions.cs`), or the point itself above `clustermaxzoom`. Members carry no coordinates in
  the tile, so the extent is the same with or without them.

## Theming

The look is the databrowser's: Tailwind classes with its tokens (`style.css`), `part="root"`,
`part="dialog"` and `part="panel"` for outside overrides. Dataset colours are the databrowser's
hash of the dataset id.

## Accessibility

As the old map: pins are drawn on the canvas and have no keyboard access; the detail is a
non-modal `role="dialog"` labelled by its heading, which takes focus; Esc closes it. The rail's
checkboxes, the search fields and the buttons have labels. `pinsInView()` and the `feature` and
`cluster` events let a host offer its own list.

## Embedding

Third-party page:

```html
<script src="https://example.org/opendatahub-map.js"></script>
<opendatahub-map
  catalog-url="https://catalog.example.org/v1"
  dataset="parking-stations"
  language="de"
  style="height: 480px"
></opendatahub-map>
<opendatahub-databrowser-map
  catalog-url="https://catalog.example.org/v1"
  style="height: 100vh"
></opendatahub-databrowser-map>
```

This needs anonymous CORS on the catalog API and on geo-api's tiles.

Databrowser (Vue 3). The components' styles go into the shadow roots only when the `.vue` files
are compiled in custom element mode, which `vite.webcomponent.config.ts` does and the application's
`vite.config.ts` does not. So the application loads the build, not the source:

```ts
import { defineAll } from '../dist-webcomponent/opendatahub-map/opendatahub-map.es.js';

defineAll();
```

(or `<script src=".../opendatahub-map.js">`, which registers both). Declare the tags as custom
elements in the Vue compiler options (`isCustomElement: (tag) => tag.startsWith('opendatahub-')`).
Then:

```vue
<opendatahub-databrowser-map
  overlay="true"
  :catalog-url="catalogUrl"
  :selected="datasetIds"
  :center="`${mapCenter[0]},${mapCenter[1]}`"
  :zoom="mapZoom"
  :record="activeRecord"
  @opendatahub-map:state="onState"
  @opendatahub-map:navigate="onNavigate"
  @opendatahub-map:close="closeMap"
/>
```

`onNavigate` calls `event.preventDefault()` and routes with vue-router when the URL is on the
databrowser's own origin. The catalog frontend does the same with `dataset` or `distribution`,
`catalog-site` set to its own origin and "catalog" URLs routed with vue-router. The e2e counters
(`data-points`, `data-clusters`, `data-lines`, `data-polygons`) are on the raw element's
`[part=root]` inside its shadow root.

## Visual and behaviour check

`e2e/visual.mjs` drives the built `opendatahub-map.js` in Chromium for both elements and writes
screenshots:

```sh
npm run build:webcomponent
PLAYWRIGHT_FROM=/path/to/package.json node src/webcomponents/opendatahub-map/e2e/visual.mjs live
```

Modes: `live` (live catalog at `CATALOG_URL`, default `http://localhost:8000`, real basemap),
`record` (stores catalog, tile and glyph responses in `e2e/fixtures/`), `replay` (offline, from
those fixtures and a flat basemap style). Scenario names after the mode run only those
(`replay cluster raw`); `perf` (live only, not in the default run) prints time to first idle and
frame times while panning and zooming 16k accommodations. Playwright is not a dependency of the
databrowser: install it beside the script or point `PLAYWRIGHT_FROM` at a package that has it.
Screenshots go to `SCREENSHOT_DIR` (default `e2e/results/`).

## Layout

- `components/`: `OpenDataHubMap.vue` (the raw element), `OpenDataHubDatabrowserMap.vue` (the
  composite), `MapHeader.vue`, `MapHint.vue`, `LanguagePicker.vue`, `SearchInput.vue`,
  `MapIcon.vue`, `rail/` (the old `filter/` components), `detail/` (the old `detail/` components).
- `lib/`: presentation logic without Vue where possible (`properties`, `tools`, `area`, `options`,
  `pins`, `layers`, `search`, `color`, `icons`, `i18n`), the catalog client, and three composables
  (`useSources`: what the map draws; `useDatasetList`: the rail and its selection; `useMapView`:
  MapLibre).
- `element.ts`, `index.ts` (ES module entry), `main.ts` (script entry), `style.css`,
  `wcs-manifest.json`.
