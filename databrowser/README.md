<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: CC0-1.0
-->

# Open Data Hub Data Browser - Application

This directory/project provides the [Open Data Hub](https://opendatahub.com/) Data Browser Application.

The map web component it also builds lives in `src/webcomponents/` (`npm run build:webcomponent`).

## Table of Contents

- [Getting started](#getting-started)
- [Build and launch server](#build-and-launch-server)
- [Information](#information)

## Getting started

These instructions will get you a copy of the project up and running on your local machine for development and testing purposes.

### Prerequisites

To build the project, the following prerequisites must be met:

- Node.js v26 LTS or newer (see [https://nodejs.org/en/about/previous-releases](https://nodejs.org/en/about/previous-releases))

The Open Data Hub design system, `opendatahub-vue-design`, is a git dependency on a release tag of
[noi-techpark/opendatahub-vue-design](https://github.com/noi-techpark/opendatahub-vue-design); `npm install`
fetches it, and no checkout is needed. To try unreleased design-system changes, link a checkout with
`npm link` as its README describes.

If you want to use Docker instead, take a look at the [Docker environment](#docker-environment) section.

### Installation

Change to this directory, e.g.:

```bash
cd databrowser
```

Copy the file `.env.example` to `.env` and adjust the configuration parameters if required.
A build fails while one of the origins of its environment is unset: `VITE_APP_ODH_LOOKUP_BASE_URL`,
`VITE_APP_CATALOG_API_URL`, `VITE_APP_DISCOVERY_URL`, `VITE_APP_MOBILITY_API_URL` and
`VITE_APP_WEBSITE_URL` (`vite.config.env.ts`). None has a default, so a testing build never reads
production.

Install the dependencies (if not already installed):

```bash
npm install
```

### Catalog API

The databrowser reads which collections and datasets exist from the public, read-only
Open Data Hub catalog API. The base URL is set with `VITE_APP_CATALOG_API_URL`. To use the local
catalog stack, which the edge of the local
Open Data Hub ecosystem serves at `http://catalog.localhost:8800`, set it in your `.env`:

```bash
VITE_APP_CATALOG_API_URL=http://catalog.localhost:8800/v1
```

Links to a collection's or dataset's catalog page, and old `/dataset-overview/<id>` links, open the
discovery app. Its origin is set with `VITE_APP_DISCOVERY_URL`; locally it is
`http://discovery.localhost:8800`.

A dataset is opened by its id at `/catalog/datasets/<catalogDatasetId>`, optionally
with an area `?bbox=west,south,east,north` (decimal degrees) and for a single record at
`/catalog/datasets/<catalogDatasetId>/records/<recordId>`. The viewer of a dataset is the
row of `viewerTable` in `src/domain/viewers/registry.ts` that its `standard.name`, `nature`,
`standard.entity` and `mediaType` select; a dataset no row selects is "not supported (yet)".
A content or timeseries viewer then picks its authored view from
`src/domain/datasets/config/registry/viewRegistry.ts`: `dataset:<id>`, then
`name/version/entity[/nature]`, then an explicit wildcard, otherwise the page says that no view is
configured. How the two registries decide is explained in
[`doc/developers/catalog-dataset-viewer-selection.html`](../doc/developers/catalog-dataset-viewer-selection.html),
the viewer contract in
[`doc/developers/catalog-dataset-viewer-adapter.html`](../doc/developers/catalog-dataset-viewer-adapter.html).

The catalog route renders the table and the record itself, the URL stays on it while paging,
filtering, sorting and switching language. Its query string holds only what the user added, in the
upstream API's own format (`pagenumber`, `rawfilter`, `where`, ...). The fixed query of the
dataset (the query of its `accessURL`) is never in the URL: it is applied to every request and
shown as a locked chip. A user filter in the same parameter is combined with it where the API
allows (`rawfilter`, `where`), otherwise the fixed value wins and a notice is shown.

The old `/dataset/table/...` and `/dataset/detail/...` routes keep working. Before they render they
look up their dataset (exact `accessURL` path, every fixed query pair present; the
dataset with the most fixed pairs wins) and, when one wins alone, are redirected to the
catalog route, the fixed query being dropped from the URL. The edit, raw and new routes stay and
get the dataset as `catalogDatasetId` in their query. Unknown or ambiguous ones (an old URL that
names no provider, where several per-provider datasets share the path), and URLs that changed a
fixed parameter, stay legacy routes and are labelled so. The corpus
`src/domain/catalog/__fixtures__/legacyUrls.json` pins the outcome of 311 old URLs against the frozen
catalog snapshot `legacyUrls.catalog.json` (`legacyUrls.test.ts`).

The registries are checked against the catalog by `npm run test`, which reads the committed
snapshot `src/domain/datasets/config/registry/__fixtures__/catalog-datasets.json` and the seed
fixture `src/domain/viewers/__fixtures__/seed-datasets.json`. To refresh the snapshot from a
catalog, or to run the view registry and viewer tests against a live catalog:

```bash
CATALOG_API_URL=http://catalog.localhost:8800/v1 npm run catalog:snapshot
CATALOG_API_URL=http://catalog.localhost:8800/v1 npm run catalog:check
```

A dataset that has no view yet is listed with a reason in `acknowledgedGaps` of the registry.

### Browser tests

Layout and scrolling are checked in a real browser by Playwright (`e2e/`): the built app is served
by `vite preview` and every API answers from `e2e/fixtures` or from records made up per request, so
no test reaches a live endpoint. A fill page must scroll only its panels (`assertOnlyPanelsScroll`
in `e2e/support/scrollInventory.ts`); a panel that scrolls its content carries the `scroll-panel`
utility of `src/index.css`. CI runs them on every push, and `deploy-test-v2` waits for them.
`e2e/fixtures/catalog-datasets.json` is a recorded catalog list cut down to what the tests need
by `scripts/e2e-catalog-fixture.mjs`, whose header says how to record and cut it again.

```bash
npx playwright install --only-shell chromium
VITE_APP_CONSOLE_URL=https://console.opendatahub.testingmachine.eu npm run build-only && npm run test:browser
```

The pin tests (`e2e/pinToDashboard.spec.ts`) need the console origin in the build, as
`browser-test` of `.github/workflows/main.yml` sets it with the rest of the test-v2 environment; without
`VITE_APP_CONSOLE_URL` they fail at once saying so.

### Public transport archives

GTFS and NeTEx archives are browsed through the public-transport-querify service, which the edge serves at
`/public-transport-querify/` on the catalog's origin; by default its URL is derived from
`VITE_APP_CATALOG_API_URL`. A local service is selected with `VITE_APP_QUERIFY_URL`:

```bash
VITE_APP_QUERIFY_URL=http://localhost:8091
```

### Site header

Every page is framed by the design system's `SiteShell`, the full-width header of the
Open Data Hub apps (discovery, console, backoffice): Collections (in discovery), About and How To, "Send a
request", Log in and Register or the account avatar, and for a signed-in person a Console button.
"Send a request" writes to `VITE_APP_HELP_EMAIL` (default `help@opendatahub.com`), the logo leads
to `VITE_APP_WEBSITE_URL`, and the Console button to
`VITE_APP_CONSOLE_URL`, shown only when it is set.

### Guided tour

Parts 9 to 14 of the cross-app "What's new" tour run here (`src/domain/tour/`): the steps are a
declaration (`whatsNew.ts`) on the design system's tour runner, pointing at `data-tour` hooks that sit
beside the `data-test` ones; the tour ships its own English, Italian and German texts
(`messages/`), chosen by the `tl` key discovery hands over, else by the browser. `VITE_APP_TOUR=true`
builds it in, with a "What's new" entry in the header that starts the tour in discovery; production
builds leave it out, because the steps name test data.

### Pin to dashboard

On the list page of every viewer, the "Pin" button offers the current view to the dashboard of the Open Data Hub
console, following the console's pin link contract
(`<console>/pin#v=1&tool=databrowser&kind=table-view&payload=...`, the parameters in the fragment). The
payload is `{ label, url }`: `url` is the address of the list page as it is in the address bar, without a
trailing slash on the path, so the pinned page opens in the same state. Which state that is, is the viewer's
own URL state (`urlState.ts` of its folder): for the configured table of the content and timeseries viewers
the filters (`rawfilter`), the sort (`rawsort`), the search (`searchfilter`), the language (`language`), the
page (`pagenumber`) and the page size (`pagesize`); for the transit, GBFS and realtime viewers their tab,
search, filters, sort, page and the like.

A viewer declares the button in its `capabilities.pin`, and a page that is not a list (a record, edit, raw or
new page, kind declared per route in `meta.page` of `src/routes.ts`) never shows it, because the console
refuses a record address.

The choice of columns is not carried. It is a setting of the browser (Attributes toolbox and
column sets, kept in the local storage), so a pinned view opens with the columns active in the
browser that opens it, or the default columns in another browser or profile.

The label of the pin is what the header shows: "collection title – dataset title" when the two
differ, else the one there is, then the title of the configuration, then the id.

Set the console origin with `VITE_APP_CONSOLE_URL`; when empty the button is not shown. A view whose
payload exceeds 65536 characters (`MAX_PAYLOAD_CHARS`) cannot be pinned and the button is announced as
unavailable with the reason.

```bash
VITE_APP_CONSOLE_URL=https://console.opendatahub.com
```

#### Pin a chart

Each chart of the charts page has a "Pin to console" action with the kind `chart`
(`<console>/pin#v=1&tool=databrowser&kind=chart&payload=...`). The payload is
`{ title?, range, series }`: `range` is `{ preset: '24h' | '3d' | '5d' }` when the page uses one of
those presets, else `{ from, to }` in ISO 8601; each series names its catalog `dataset`,
`stationType`, `station` (scode), `dataType` (tname) and `period`. JSON leaves are not pinned. A chart
with no pinnable series, or whose payload exceeds 65536 characters, shows the action as unavailable with
the reason. See `doc/developers/viewers.md` for the payload and where it is built.

### Data API authentication

A signed-in person's token is sent to the data APIs: the tourism API, and the timeseries API of
the charts and series pages, whose origin alone gets it (`VITE_APP_MOBILITY_API_URL`; it must
trust the Keycloak the build signs in at). A token
about to expire is renewed first, and a request answered 401 is asked once more with a renewed one.

The timeseries API limits the days one history request spans by the caller's plan: 5 without a
token or Referer, 100 with a Referer, 1000 with a token, none for a paid plan. So a person who is
not signed in picks at most 5 days and is offered to sign in for longer ranges; a signed-in person
picks any range, which is asked in consecutive windows of 1000 days.

A build whose Keycloak is not the one the data APIs trust, such as a local stack with its own
Keycloak, gets a 401 on every table. Set `VITE_APP_DATA_API_AUTH=false` for such a build: sign-in
still works, but data requests carry no token and the 5-day limit stays. The default is `true`. It
exists for local development only (the platform's local stack and a local dev server); testing and
production builds keep it on, since their tokens are what grants longer ranges and protected data.

```bash
VITE_APP_DATA_API_AUTH=false
```

### Start development

To start the development server, run:

```bash
npm run dev
```

On successful start, the demo application can be found at [http://localhost:3000](http://localhost:3000).

## Build and deploy

> Before proceeding, please ensure that you are in the databrowser directory.

Build the production version:

```bash
npm run build
```

The result, found in the `./dist` folder, can be deployed to a web server.

Serve the production build locally:

```bash
npm run preview
```

## Docker environment

> Before proceeding, please ensure that you are in the databrowser directory.

For the project a Docker environment is already prepared and ready to use with all necessary prerequisites.

These Docker containers are the same as used by the continuous integration servers.

In order to use the Docker environment, you must have [Docker](https://docs.docker.com/install/) installed
locally on your machine, together with [Docker Compose](https://docs.docker.com/compose/).

### Start and stop the containers

Before start working you have to start the Docker containers:

```bash
docker-compose up --build --detach
```

After finished working you can stop the Docker containers:

```bash
docker-compose stop
```

### Running commands inside the container

When the containers are running, you can execute any command inside the environment. Just replace the dots `...` in the following example with the command you wish to execute:

```bash
docker-compose exec node /bin/bash -c "..."
```

Some examples are:

```bash
docker-compose exec node /bin/bash -c "npm install"

# or

docker-compose exec node /bin/bash -c "npm run dev"

# or

docker-compose exec node /bin/bash -c "npm run build"
```

## Information

### Support

For support, please contact [Christian Gapp](https://github.com/gappc), [AboutBits](https://aboutbits.it) or [NOI Techpark Südtirol - Alto Adige](https://noi.bz.it/en).

### Contributing

Please take a look at the [Contributor Guidelines](https://github.com/noi-techpark/odh-docs/wiki/Contributor-Guidelines%3A-Getting-started).

### Versioning

This project uses [SemVer](https://semver.org/) for versioning. For the versions available, see the [tags on this repository](https://github.com/noi-techpark/it.bz.opendatahub.databrowser/tags).

### License

The code in this project is licensed under the GNU AFFERO GENERAL PUBLIC LICENSE license, Version 3. See the LICENSE file for more information.

### Authors

- **Christian Gapp** - _Initial work_ - [gappc](https://github.com/gappc)
- **AboutBits** - _Initial work_ - [aboutbits](https://github.com/aboutbits)

### Acknowledgements

- [NOI Techpark Südtirol - Alto Adige](https://noi.bz.it/en)
- Dashboard: based on [https://github.com/Kamona-WD/starter-dashboard-layout-vue](https://github.com/Kamona-WD/starter-dashboard-layout-vue)
