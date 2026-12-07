// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { fillToolUrl, toolsForCatalogDataset } from './toolLinks';
import { CatalogTool } from './types';

const tool = (
  id: string,
  standards: string[],
  natures: CatalogTool['appliesTo']['natures'] = []
): CatalogTool => ({
  id,
  detail: { en: { title: id } },
  urlTemplate: 'https://example.org/{datasetId}',
  appliesTo: { standards, natures },
});

describe('toolsForCatalogDataset', () => {
  const tools = [
    tool('databrowser', ['opendatahub-content']),
    tool('map', ['opendatahub-content'], ['static']),
    tool('realtime-only', ['opendatahub-content'], ['realtime']),
    tool('gtfs-viewer', ['gtfs']),
  ];
  const catalogDataset = {
    standard: { name: 'opendatahub-content' },
    nature: 'static' as const,
  };

  it('matches standard and nature, an empty nature list matches all', () => {
    expect(
      toolsForCatalogDataset(tools, catalogDataset).map(({ id }) => id)
    ).toEqual(['databrowser', 'map']);
  });

  it('treats an empty standards list as any standard, as the catalog contract does', () => {
    const anyStandard = [tool('everything', []), tool('gtfs-only', ['gtfs'])];
    expect(
      toolsForCatalogDataset(anyStandard, catalogDataset).map(({ id }) => id)
    ).toEqual(['everything']);
  });

  it('treats empty standards and natures together as any dataset', () => {
    const open = tool('open', [], []);
    expect(
      toolsForCatalogDataset([open], {
        standard: { name: 'netex' },
        nature: 'realtime',
      })
    ).toEqual([open]);
  });

  it('matches entities exactly, and a dataset without one fails a non-empty list', () => {
    const stations: CatalogTool = {
      ...tool('analytics', ['opendatahub-timeseries']),
      appliesTo: {
        standards: ['opendatahub-timeseries'],
        natures: [],
        entities: ['ParkingStation', 'EChargingStation'],
      },
    };
    const timeseries = (entity?: string) => ({
      standard: { name: 'opendatahub-timeseries', entity },
      nature: 'static' as const,
    });
    const matched = (entity?: string) =>
      toolsForCatalogDataset([stations], timeseries(entity)).map(
        ({ id }) => id
      );
    expect(matched('ParkingStation')).toEqual(['analytics']);
    expect(matched('parkingstation')).toEqual([]);
    expect(matched('Bicycle')).toEqual([]);
    expect(matched(undefined)).toEqual([]);
  });

  it('treats an empty or absent entities list as any entity', () => {
    const open = tool('open', []);
    const empty = { ...open, appliesTo: { ...open.appliesTo, entities: [] } };
    expect(
      toolsForCatalogDataset([open, empty], {
        standard: { name: 'opendatahub-timeseries', entity: 'Bicycle' },
        nature: 'static',
      })
    ).toEqual([open, empty]);
  });

  it('leaves out the excluded tool', () => {
    expect(
      toolsForCatalogDataset(tools, catalogDataset, 'databrowser').map(
        ({ id }) => id
      )
    ).toEqual(['map']);
  });
});

describe('fillToolUrl', () => {
  const catalogDataset = {
    id: 'museums.pois',
    collectionId: 'museums',
    accessURL:
      'https://tourism.api.opendatahub.com/v1/ODHActivityPoi?tagfilter=museums',
  };

  it('encodes values and keeps the access path readable', () => {
    expect(
      fillToolUrl(
        'https://t.example/{collectionId}/{datasetId}?u={accessURL}&p={accessPath}',
        catalogDataset
      )
    ).toBe(
      'https://t.example/museums/museums.pois?u=https%3A%2F%2Ftourism.api.opendatahub.com%2Fv1%2FODHActivityPoi%3Ftagfilter%3Dmuseums&p=v1/ODHActivityPoi?tagfilter=museums'
    );
  });

  it('fills the record id URL-encoded', () => {
    expect(
      fillToolUrl(
        'https://t.example/{datasetId}/{recordId}',
        catalogDataset,
        'a/b c'
      )
    ).toBe('https://t.example/museums.pois/a%2Fb%20c');
  });
});
