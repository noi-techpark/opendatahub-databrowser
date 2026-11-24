<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: CC0-1.0
-->

# Open Data Hub Data Browser - Application

This directory/project provides the [Open Data Hub](https://opendatahub.com/) Data Browser Application.

It is part of a mono repository, together with the [Data Browser Web Components](../web-components).

## Table of Contents

- [Getting started](#getting-started)
- [Build and launch server](#build-and-launch-server)
- [Information](#information)

## Getting started

These instructions will get you a copy of the project up and running on your local machine for development and testing purposes.

### Prerequisites

To build the project, the following prerequisites must be met:

- Node.js v26 LTS or newer (see [https://nodejs.org/en/about/previous-releases](https://nodejs.org/en/about/previous-releases))

If you want to use Docker instead, take a look at the [Docker environment](#docker-environment) section.

### Installation

Change to this directory, e.g.:

```bash
cd databrowser
```

Copy the file `.env.example` to `.env` and adjust the configuration parameters if required.

Install the dependencies (if not already installed):

```bash
npm install
```

### Catalog API

The databrowser reads which datasets and distributions exist from the public, read-only
OpenDataHub catalog API. The base URL is set with `VITE_APP_CATALOG_API_URL` and defaults to
`https://catalog.opendatahub.com/v1`. To use a locally running catalog, set it in your `.env`:

```bash
VITE_APP_CATALOG_API_URL=http://localhost:8000/v1
```

A distribution is opened by its id at `/catalog/distributions/<distributionId>`, optionally
with an area `?bbox=west,south,east,north` (decimal degrees) and for a single record at
`/catalog/distributions/<distributionId>/records/<recordId>`. The view of a distribution is
picked from the registry in `src/domain/datasets/config/registry/viewRegistry.ts`:
`distribution:<id>`, then `name/version/entity[/nature]`, then an explicit wildcard, otherwise the
page says that no view is configured.

The catalog route renders the table and the record itself, the URL stays on it while paging,
filtering, sorting and switching language. Its query string holds only what the user added, in the
upstream API's own format (`pagenumber`, `rawfilter`, `where`, ...). The fixed query of the
distribution (the query of its `accessURL`) is never in the URL: it is applied to every request and
shown as a locked chip. A user filter in the same parameter is combined with it where the API
allows (`rawfilter`, `where`), otherwise the fixed value wins and a notice is shown.

The old `/dataset/table/...` and `/dataset/detail/...` routes keep working. Before they render they
look up their distribution (exact `accessURL` path and fixed query) and, when exactly one matches,
are redirected to the catalog route, the fixed query being dropped from the URL. Unknown or
ambiguous ones, and URLs that changed a fixed parameter, stay legacy routes and are labelled so.

The registry is checked against the catalog by `npm run test`, which reads the committed snapshot
`src/domain/datasets/config/registry/__fixtures__/catalog-distributions.json`. To refresh the
snapshot from a catalog, or to run the check against the live catalog:

```bash
CATALOG_API_URL=http://localhost:8000/v1 npm run catalog:snapshot
CATALOG_API_URL=http://localhost:8000/v1 npm run catalog:check
```

A distribution that has no view yet is listed with a reason in `acknowledgedGaps` of the registry.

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

Launch local production server:

```bash
npm run start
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
