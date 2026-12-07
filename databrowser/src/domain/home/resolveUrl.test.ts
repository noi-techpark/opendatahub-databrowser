// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { expect, it } from 'vitest';
import catalog from '../catalog/__fixtures__/legacyUrls.catalog.json';
import type { CatalogDatasetSummary } from '../catalog/types';
import map from './__fixtures__/map-datasets.json';
import { isPastedUrl, resolvePastedUrl } from './resolveUrl';

// The snapshot predates the providers of a summary; no test here reads them
const items: CatalogDatasetSummary[] = catalog.items.map((item) => ({
  ...(item as Omit<CatalogDatasetSummary, 'providers'>),
  providers: [],
}));

const feeds = map.items as CatalogDatasetSummary[];

it.each([
  [
    'https://tourism.api.opendatahub.com/v1/Accommodation?source=lts&pagesize=25',
    'accommodation.lts',
  ],
  [
    'https://mobility.api.opendatahub.com/v2/flat/ParkingStation?where=sorigin.eq.SBB',
    'parking-stations.sbb.static',
  ],
  [
    'https://mobility.api.opendatahub.com/v2/flat/ParkingStation/*/latest?where=sorigin.eq.SBB',
    'parking-stations.sbb.timeseries',
  ],
])('resolves %s to its table', (url, id) => {
  const result = resolvePastedUrl(url, items);
  expect(result?.kind).toBe('match');
  if (result?.kind === 'match') expect(result.catalogDataset.id).toBe(id);
});

it.each([
  [
    'https://siri.api.opendatahub.com/v1/rest/vm?datasetId=SAD-trains',
    'sta-public-transport.siri-vm',
  ],
  [
    'https://gtfs.api.opendatahub.com/v1/realtime/sta-time-tables/vehicle-positions',
    'sta-public-transport.gtfs-rt-vehicle-positions-json',
  ],
])('turns on the live layer of the seed feed %s', (url, id) => {
  const result = resolvePastedUrl(url, feeds);
  expect(result).toEqual({
    kind: 'live',
    catalogDataset: feeds.find((d) => d.id === id),
  });
});

it('keeps extra parameters of a live feed URL out of the result', () => {
  const result = resolvePastedUrl(
    'https://siri.api.opendatahub.com/v1/rest/vm?extra=yes&datasetId=SAD-trains',
    feeds
  );
  expect(result).toMatchObject({
    kind: 'live',
    catalogDataset: { id: 'sta-public-transport.siri-vm' },
  });
  expect(result).not.toHaveProperty('location');
});

it('offers both encodings of a feed the map cannot show', () => {
  const result = resolvePastedUrl(
    'https://gtfs.api.opendatahub.com/v1/realtime/sta-time-tables/trip-updates',
    feeds
  );
  expect(result?.kind).toBe('chooser');
  if (result?.kind === 'chooser')
    expect(
      result.targets.map(({ catalogDataset }) => catalogDataset.id)
    ).toEqual([
      'sta-public-transport.gtfs-rt-trip-updates-json',
      'sta-public-transport.gtfs-rt-trip-updates-protobuf',
    ]);
});

it('opens the dataset page of a feed the map cannot show', () => {
  const result = resolvePastedUrl(
    'https://siri.api.opendatahub.com/v1/rest/et?datasetId=SAD-trains',
    feeds
  );
  expect(result).toMatchObject({
    kind: 'match',
    catalogDataset: { id: 'sta-public-transport.siri-et' },
    location: { query: {} },
  });
});

it('treats http and https of one host as the same API', () => {
  const result = resolvePastedUrl(
    'http://tourism.api.opendatahub.com/v1/Accommodation?source=lts',
    items
  );
  expect(result).toMatchObject({
    kind: 'match',
    catalogDataset: { id: 'accommodation.lts' },
  });
});

it('returns a chooser for equally specific datasets', () => {
  const first = items.find((d) => d.id === 'accommodation.lts')!;
  const result = resolvePastedUrl(first.accessURL, [
    first,
    { ...first, id: 'duplicate' },
  ]);
  expect(result?.kind).toBe('chooser');
  if (result?.kind === 'chooser')
    expect(
      result.targets.map(({ catalogDataset }) => catalogDataset.id)
    ).toEqual(['accommodation.lts', 'duplicate']);
});

it('opens a content record at the path of its dataset', () => {
  const result = resolvePastedUrl(
    'https://tourism.api.opendatahub.com/v1/Accommodation/abc?source=lts',
    items
  );
  expect(result).toMatchObject({
    kind: 'match',
    catalogDataset: { id: 'accommodation.lts' },
    location: { params: { recordId: 'abc' } },
  });
});

it('does not treat a timeseries child path as a record', () => {
  expect(
    resolvePastedUrl(
      'https://mobility.api.opendatahub.com/v2/flat/ParkingStation/free',
      items
    )
  ).toBeUndefined();
});

it('rejects a URL of an unknown host', () => {
  expect(resolvePastedUrl('https://unknown.example/v1', items)).toBeUndefined();
});

it('rejects a malformed path', () => {
  expect(
    resolvePastedUrl('https://tourism.api.opendatahub.com/v1/%zz', items)
  ).toBeUndefined();
});

it('preserves content user filters', () => {
  const result = resolvePastedUrl(
    'https://tourism.api.opendatahub.com/v1/Accommodation?rawfilter=active.eq.true&pagesize=25&source=lts',
    items
  );
  expect(result?.kind).toBe('match');
  if (result?.kind === 'match')
    expect(result.location.query).toMatchObject({
      rawfilter: 'active.eq.true',
      pagesize: '25',
    });
});

it.each([
  ['https://tourism.api.opendatahub.com/v1/Accommodation', true],
  ['  http://example.org  ', true],
  ['ftp://example.org/file', false],
  ['parking bolzano', false],
])('recognises %s as a pasted URL: %s', (text, expected) => {
  expect(isPastedUrl(text)).toBe(expected);
});
