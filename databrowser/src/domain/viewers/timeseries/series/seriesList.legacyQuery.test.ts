// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { computeAccessLocation } from '../../../catalog/accessLocation';
import type { CatalogDatasetSummary } from '../../../catalog/types';
import { defaultMobilityTableQueryParameters } from '../../../datasets/ui/tableView/defaultValues';
import { computeApiFullUrl } from '../../../datasets/location/apiLocation';
import { latestUrl } from '../../../timeseries/timeseriesApi';
import { decodeSeriesList } from '../urlState';
import { seriesListQuery } from './useSeriesList';

// A .latest URL keeps its records: the legacy limit, offset and where of the
// address read the same rows as the table the series list replaces. The
// URLs are the .latest table rows of the legacy URL corpus, read through the
// address the routing guard opens them at

interface LegacyUrl {
  kind: string;
  url: string;
  expect: {
    to: string;
    catalogDatasetId?: string;
    query?: Record<string, string>;
  };
}

const corpus = JSON.parse(
  readFileSync(
    resolve(__dirname, '../../../catalog/__fixtures__/legacyUrls.json'),
    'utf8'
  )
) as LegacyUrl[];

const catalogDatasets = (
  JSON.parse(
    readFileSync(
      resolve(
        __dirname,
        '../../../catalog/__fixtures__/legacyUrls.catalog.json'
      ),
      'utf8'
    )
  ) as { items: CatalogDatasetSummary[] }
).items;

// The redirect drops the fixed query of the dataset from the address,
// and the series list reads it back from the dataset
const fixedQueryOf = (row: LegacyUrl): Record<string, string> =>
  computeAccessLocation(
    catalogDatasets.find(({ id }) => id === row.expect.catalogDatasetId)!
      .accessURL
  ).query as Record<string, string>;

const latestTables = corpus.filter(
  (row) =>
    row.kind === 'table' &&
    row.expect.to === 'catalog' &&
    /\/\*\/latest(\?|$)/.test(row.url)
);

// The table's own request for the legacy path and query, as TableView built
// it: the mobility defaults, the preferred language, then the address
const todaysRequest = (legacyUrl: string) => {
  const url = new URL(legacyUrl, 'https://databrowser.example');
  const path = url.pathname.split('/').slice(4);
  return computeApiFullUrl('mobility', path, undefined, {
    raw: {
      ...defaultMobilityTableQueryParameters,
      language: 'en',
      ...Object.fromEntries(url.searchParams),
    },
    stringified: {},
    default: {},
  })!;
};

// What selects the rows: the path, the filter and the page
const records = (request: string) => {
  const url = new URL(request);
  return {
    path: decodeURIComponent(url.pathname),
    where: url.searchParams.get('where') ?? undefined,
    limit: url.searchParams.get('limit'),
    offset: url.searchParams.get('offset') ?? '0',
  };
};

describe('the series list of a legacy .latest URL', () => {
  it('covers the corpus rows that carry a query', () => {
    expect(latestTables.length).toBeGreaterThanOrEqual(5);
    expect(latestTables.some((row) => row.url.includes('offset=200'))).toBe(
      true
    );
  });

  it.each(latestTables.map((row) => [row.url, row]))(
    'reads the records of %s',
    (_, row) => {
      const stype = row.url.split('/')[6];
      const state = decodeSeriesList(row.expect.query ?? {});
      const request = latestUrl(
        seriesListQuery({ stype, fixed: fixedQueryOf(row) }, state)
      );
      expect(records(request)).toEqual(records(todaysRequest(row.url)));
    }
  );

  it('narrows the fixed query of the dataset by the filters of the list and the legacy where', () => {
    const state = decodeSeriesList({
      where: 'sactive.eq.true',
      type: 'occupied',
      fc: '0',
      offset: '200',
      limit: '50',
    });
    expect(
      records(
        latestUrl(
          seriesListQuery(
            { stype: 'ParkingSensor', fixed: { where: 'sorigin.eq."FAMAS"' } },
            state
          )
        )
      )
    ).toEqual({
      path: '/v2/flat/ParkingSensor/occupied/latest',
      where:
        'and(sorigin.eq."FAMAS",and(or(ttype.eq.null,ttype.neq."Forecast"),sactive.eq.true))',
      limit: '50',
      offset: '200',
    });
  });
});
