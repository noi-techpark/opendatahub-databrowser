// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { adapters } from '../catalog/adapters';
import { CatalogNature, catalogStandardNames } from '../catalog/types';
import seeds from './__fixtures__/seed-datasets.json';
import {
  anyValue,
  familyViewers,
  findViewerRow,
  resolveViewer,
  ViewerRow,
  viewerStandards,
  viewerTable,
} from './registry';
import type { ViewerCatalogDataset } from '../catalog/viewerContract';

// PR builds read the committed snapshot of the catalog, the scheduled check
// a fresh copy of the live one (npm run catalog:check)
const snapshotPath =
  process.env.CATALOG_SNAPSHOT ??
  resolve(
    __dirname,
    '../datasets/config/registry/__fixtures__/catalog-datasets.json'
  );

const catalog = (
  JSON.parse(readFileSync(snapshotPath, 'utf8')) as {
    items: (ViewerCatalogDataset & { id: string; lifecycle: string })[];
  }
).items;

// Datasets the databrowser knows it cannot open yet, with the reason
const acknowledgedUnsupported: Record<string, string> = {};

const viewers = [...new Set(viewerTable.map(({ viewer }) => viewer))];

const key = (row: ViewerRow) =>
  `${row.standard} ${row.nature} ${row.entity} ${row.mediaType}`;

const meets = (a: string, b: string) =>
  a === b || a === anyValue || b === anyValue;

// Two rows overlap when one dataset could match both
const overlapping = (rows: readonly ViewerRow[]) =>
  rows.flatMap((a, i) =>
    rows
      .slice(i + 1)
      .filter(
        (b) =>
          a.standard === b.standard &&
          meets(a.nature, b.nature) &&
          meets(a.entity, b.entity) &&
          meets(a.mediaType, b.mediaType)
      )
      .map((b) => `${key(a)} and ${key(b)}`)
  );

// A value no catalog registers, standing in for any value under `*`
const other = 'not-in-the-table';

const catalogDatasetOf = (row: ViewerRow): ViewerCatalogDataset => ({
  standard: {
    name: row.standard,
    entity: row.entity === anyValue ? other : row.entity,
  },
  nature: row.nature === anyValue ? 'archive' : row.nature,
  mediaType: row.mediaType === anyValue ? other : row.mediaType,
});

describe('the viewer table', () => {
  it('has no duplicate or overlapping keys', () => {
    expect(overlapping(viewerTable)).toEqual([]);
  });

  it('would find duplicate and overlapping keys', () => {
    const [content] = viewerTable;
    const anyNature: ViewerRow = { ...content, nature: anyValue };
    const json: ViewerRow = { ...content, mediaType: 'application/json' };
    expect(overlapping([content, content])).toHaveLength(1);
    expect(overlapping([content, anyNature])).toHaveLength(1);
    expect(overlapping([anyNature, json])).toHaveLength(1);
    expect(overlapping([content, { ...content, standard: 'other' }])).toEqual(
      []
    );
  });

  it.each(viewerTable.map((row) => [key(row), row] as const))(
    'finds the row %s',
    (_, row) => {
      expect(findViewerRow(catalogDatasetOf(row))).toBe(row);
      expect(resolveViewer(catalogDatasetOf(row))).toEqual({
        kind: 'viewer',
        viewer: row.viewer,
      });
    }
  );

  it('gives every viewer a unique id', () => {
    const ids = viewers.map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('gives a record body to every viewer that edits', () => {
    expect(
      viewers
        .filter(({ capabilities, body }) => capabilities.edit && !body.record)
        .map(({ id }) => id)
    ).toEqual([]);
  });

  it('declares on every viewer whether its list page can be pinned', () => {
    expect(
      viewers
        .filter(({ capabilities }) => typeof capabilities.pin !== 'boolean')
        .map(({ id }) => id)
    ).toEqual([]);
  });

  it('refuses the pin on the record page of every viewer that has one', () => {
    expect(
      viewers
        .filter(({ body }) => body.record != null)
        .filter(({ recordCapabilities }) => recordCapabilities?.pin !== false)
        .map(({ id }) => id)
    ).toEqual([]);
  });

  it('declares live layers only on rows whose viewer reads the feed', () => {
    expect(
      viewerTable
        .filter(({ live, viewer }) => live != null && !viewer.capabilities.feed)
        .map(key)
    ).toEqual([]);
  });

  it('matches only standards of the catalog contract', () => {
    expect(
      viewerStandards.filter((name) => !catalogStandardNames.includes(name))
    ).toEqual([]);
  });

  it('gives every API family an adapter and a viewer of its legacy path routes', () => {
    const families = viewers.flatMap(({ family }) => family ?? []);
    expect(
      families.filter((family) => !adapters.some(({ id }) => id === family))
    ).toEqual([]);
    for (const [family, viewer] of Object.entries(familyViewers)) {
      expect(viewer.family).toBe(family);
    }
  });

  it('opens every listed catalog dataset, or knows why it cannot', () => {
    const unopened = catalog
      .filter(({ lifecycle }) => lifecycle !== 'retired')
      .filter(({ standard }) => viewerStandards.includes(standard.name))
      .filter(
        (catalogDataset) => resolveViewer(catalogDataset).kind !== 'viewer'
      )
      .filter(({ id }) => acknowledgedUnsupported[id] == null)
      .map(({ id, nature }) => `${id} (${nature})`);
    expect(unopened).toEqual([]);
  });
});

describe('the datasets of the catalog seeds', () => {
  const expected: Record<string, string> = {
    'sta-public-transport.gtfs-static': 'transit',
    'sta-public-transport.netex': 'transit',
    'sta-public-transport.gtfs-rt-vehicle-positions-json':
      'realtime-vehicles-gtfsRtJson',
    'sta-public-transport.gtfs-rt-vehicle-positions-protobuf':
      'realtime-vehicles-gtfsRtProtobuf',
    'sta-public-transport.gtfs-rt-trip-updates-json':
      'realtime-trips-gtfsRtJson',
    'sta-public-transport.gtfs-rt-trip-updates-protobuf':
      'realtime-trips-gtfsRtProtobuf',
    'sta-public-transport.gtfs-rt-service-alerts-json':
      'realtime-alerts-gtfsRtJson',
    'sta-public-transport.gtfs-rt-service-alerts-protobuf':
      'realtime-alerts-gtfsRtProtobuf',
    'sta-public-transport.siri-vm': 'realtime-vehicles-siriXml',
    'sta-public-transport.siri-et': 'realtime-trips-siriXml',
    'sta-public-transport.siri-sx': 'realtime-alerts-siriXml',
    'parking-stations.sbb.static': 'timeseries-stations',
    'parking-stations.sbb.timeseries': 'timeseries-series',
    'accommodation.lts': 'content',
    'bike-sharing.bolzano': 'gbfs',
  };

  it('cover every standard of the table', () => {
    expect(
      viewerStandards.filter(
        (name) => !seeds.items.some(({ standard }) => standard.name === name)
      )
    ).toEqual([]);
  });

  it.each(seeds.items.map((item) => [item.id, item] as const))(
    'open %s with its viewer',
    (id, item) => {
      expect(
        resolveViewer({ ...item, nature: item.nature as CatalogNature })
      ).toMatchObject({ kind: 'viewer', viewer: { id: expected[id] } });
    }
  );
});

describe('resolveViewer without a row', () => {
  it('knows a standard it has no viewer for', () => {
    expect(
      resolveViewer({ standard: { name: 'netex-epip' }, nature: 'static' })
    ).toEqual({ kind: 'unsupported-standard', standard: 'netex-epip' });
  });

  it.each<[string, CatalogNature]>([
    ['gtfs', 'archive'],
    ['opendatahub-timeseries', 'archive'],
    ['gtfs-rt', 'static'],
  ])('does not open a %s dataset of nature %s yet', (name, nature) => {
    expect(resolveViewer({ standard: { name }, nature })).toEqual({
      kind: 'unsupported-nature',
      standard: name,
      nature,
    });
  });

  it.each([
    ['a media type no row names', 'VehiclePosition', 'text/csv'],
    ['an entity no row names', 'Shape', 'application/json'],
    ['no entity', undefined, 'application/json'],
    ['no media type', 'VehiclePosition', undefined],
  ])('has no view yet for a realtime feed with %s', (_, entity, mediaType) => {
    expect(
      resolveViewer({
        standard: { name: 'gtfs-rt', entity },
        nature: 'realtime',
        mediaType,
      })
    ).toEqual({ kind: 'unsupported-format', standard: 'gtfs-rt' });
  });

  it('reads the entity from the catalog, never from the access URL', () => {
    const alerts = {
      standard: { name: 'gtfs-rt' },
      nature: 'realtime' as const,
      mediaType: 'application/json',
      accessURL:
        'https://gtfs.api.opendatahub.com/v1/realtime/sta-time-tables/service-alerts',
    };
    expect(resolveViewer(alerts)).toEqual({
      kind: 'unsupported-format',
      standard: 'gtfs-rt',
    });
  });
});

describe('resolveViewer with wildcards', () => {
  it.each<CatalogNature>(['static', 'realtime', 'archive'])(
    'opens GBFS of nature %s',
    (nature) => {
      expect(
        resolveViewer({
          standard: { name: 'gbfs' },
          nature,
          mediaType: 'application/json',
        })
      ).toMatchObject({ kind: 'viewer', viewer: { id: 'gbfs' } });
    }
  );

  it('opens every station type, with or without a media type', () => {
    expect(
      resolveViewer({
        standard: { name: 'opendatahub-timeseries', entity: 'Flight' },
        nature: 'static',
      })
    ).toMatchObject({ kind: 'viewer', viewer: { id: 'timeseries-stations' } });
  });
});
