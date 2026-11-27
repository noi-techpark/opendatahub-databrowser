// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { viewRegistry } from '../datasets/config/registry/viewRegistry';
import { adapters } from '../catalog/adapters';
import {
  CatalogNature,
  catalogNatures,
  catalogStandardNames,
} from '../catalog/types';
import {
  configuredStandards,
  resolveViewer,
  takesNature,
  viewerStandards,
  viewers,
} from './registry';

// PR builds read the committed snapshot of the catalog, the scheduled check
// a fresh copy of the live one (npm run catalog:check)
const snapshotPath =
  process.env.CATALOG_SNAPSHOT ??
  resolve(
    __dirname,
    '../datasets/config/registry/__fixtures__/catalog-distributions.json'
  );

const catalog = (
  JSON.parse(readFileSync(snapshotPath, 'utf8')) as {
    items: {
      id: string;
      lifecycle: string;
      nature: CatalogNature;
      standard: { name: string; entity?: string };
      mediaType: string;
      accessURL: string;
    }[];
  }
).items;

// Distributions the databrowser knows it cannot open yet, with the reason
const acknowledgedUnsupported: Record<string, string> = {};

describe('the viewer registry', () => {
  it('gives every viewer a unique kebab id', () => {
    const ids = viewers.map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.filter((id) => !/^[a-z]+(-[a-z]+)*$/.test(id))).toEqual([]);
  });

  it('never lets two viewers take the same standard and nature', () => {
    const overlaps = viewers.flatMap((a, i) =>
      viewers
        .slice(i + 1)
        .filter(
          (b) =>
            a.match.standard === b.match.standard &&
            catalogNatures.some(
              (nature) => takesNature(a, nature) && takesNature(b, nature)
            )
        )
        .map((b) => `${a.id} and ${b.id}`)
    );
    expect(overlaps).toEqual([]);
  });

  it('gives a record body to every viewer that edits', () => {
    expect(
      viewers
        .filter(({ capabilities, body }) => capabilities.edit && !body.record)
        .map(({ id }) => id)
    ).toEqual([]);
  });

  it('derives the standards of the view registry from the configured viewers', () => {
    expect(viewRegistry.standards).toBe(configuredStandards);
    expect(
      configuredStandards.filter((name) => !viewerStandards.includes(name))
    ).toEqual([]);
  });

  it('matches only standards of the catalog contract', () => {
    expect(
      viewerStandards.filter((name) => !catalogStandardNames.includes(name))
    ).toEqual([]);
  });

  it('gives every API family of a viewer an adapter', () => {
    const families = viewers.flatMap(({ family }) => family ?? []);
    expect(
      families.filter((family) => !adapters.some(({ id }) => id === family))
    ).toEqual([]);
  });

  it('opens every listed catalog distribution, or knows why it cannot', () => {
    const unopened = catalog
      .filter(({ lifecycle }) => lifecycle !== 'retired')
      .filter(({ standard }) => viewerStandards.includes(standard.name))
      .filter((distribution) => resolveViewer(distribution).kind !== 'viewer')
      .filter(({ id }) => acknowledgedUnsupported[id] == null)
      .map(({ id, nature }) => `${id} (${nature})`);
    expect(unopened).toEqual([]);
  });
});

describe('resolveViewer', () => {
  const sta = 'https://gtfs.api.opendatahub.com/v1/realtime/sta-time-tables';

  it.each([
    ['gtfs-rt', 'VehiclePosition', 'application/json', 'gtfs-rt'],
    ['gtfs-rt', 'TripUpdate', 'application/x-protobuf', 'gtfs-rt'],
    ['siri', 'SX', 'application/xml', 'siri'],
    ['siri', 'ET', 'application/json; charset=utf-8', 'siri'],
  ])(
    'opens %s %s served as %s with the %s viewer',
    (name, entity, mediaType, id) => {
      expect(
        resolveViewer({
          standard: { name, entity },
          nature: 'realtime',
          mediaType,
          accessURL: `${sta}/feed`,
        })
      ).toMatchObject({ kind: 'viewer', viewer: { id } });
    }
  );

  it('knows the entity of a feed by its access URL when the catalog names none', () => {
    expect(
      resolveViewer({
        standard: { name: 'gtfs-rt' },
        nature: 'realtime',
        mediaType: 'application/json',
        accessURL: `${sta}/service-alerts`,
      })
    ).toMatchObject({ kind: 'viewer', viewer: { id: 'gtfs-rt' } });
  });

  it.each([
    ['a media type it cannot read', 'text/csv', 'VehiclePosition'],
    ['an entity it does not know', 'application/json', 'Shape'],
  ])('has no view yet for a realtime feed with %s', (_, mediaType, entity) => {
    expect(
      resolveViewer({
        standard: { name: 'gtfs-rt', entity },
        nature: 'realtime',
        mediaType,
        accessURL: `${sta}/feed`,
      })
    ).toEqual({ kind: 'unsupported-format', standard: 'gtfs-rt' });
  });

  it('opens GBFS whatever nature the catalog gives it', () => {
    expect(
      resolveViewer({
        standard: { name: 'gbfs' },
        nature: 'static',
        mediaType: 'application/json',
      })
    ).toMatchObject({ kind: 'viewer', viewer: { id: 'gbfs' } });
  });
});

describe('resolveViewer for the API families', () => {
  it('picks the viewer of the standard and nature', () => {
    expect(
      resolveViewer({
        standard: { name: 'opendatahub-timeseries' },
        nature: 'realtime',
      })
    ).toMatchObject({ kind: 'viewer', viewer: { id: 'timeseries-series' } });
  });

  it('knows a standard it has no viewer for', () => {
    expect(
      resolveViewer({ standard: { name: 'netex-epip' }, nature: 'static' })
    ).toEqual({ kind: 'unsupported-standard', standard: 'netex-epip' });
  });

  it.each(['gtfs', 'netex'])(
    'opens a static %s archive with the transit viewer',
    (name) => {
      expect(
        resolveViewer({ standard: { name }, nature: 'static' })
      ).toMatchObject({ kind: 'viewer', viewer: { id: `transit-${name}` } });
    }
  );

  it('does not open a transit archive of another nature yet', () => {
    expect(
      resolveViewer({ standard: { name: 'gtfs' }, nature: 'archive' })
    ).toEqual({
      kind: 'unsupported-nature',
      standard: 'gtfs',
      nature: 'archive',
    });
  });

  it.each<CatalogNature>(['archive', 'derived'])(
    'does not support a %s timeseries distribution yet',
    (nature) => {
      expect(
        resolveViewer({ standard: { name: 'opendatahub-timeseries' }, nature })
      ).toEqual({
        kind: 'unsupported-nature',
        standard: 'opendatahub-timeseries',
        nature,
      });
    }
  );
});
