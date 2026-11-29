// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { fillToolUrl, toolsForDistribution } from './toolLinks';
import { CatalogTool } from './types';

const tool = (
  id: string,
  standards: string[],
  natures: CatalogTool['appliesTo']['natures'] = []
): CatalogTool => ({
  id,
  detail: { en: { title: id } },
  urlTemplate: 'https://example.org/{distributionId}',
  appliesTo: { standards, natures },
});

describe('toolsForDistribution', () => {
  const tools = [
    tool('databrowser', ['opendatahub-content']),
    tool('map', ['opendatahub-content'], ['static']),
    tool('realtime-only', ['opendatahub-content'], ['realtime']),
    tool('gtfs-viewer', ['gtfs']),
  ];
  const distribution = {
    standard: { name: 'opendatahub-content' },
    nature: 'static' as const,
  };

  it('matches standard and nature, an empty nature list matches all', () => {
    expect(
      toolsForDistribution(tools, distribution).map(({ id }) => id)
    ).toEqual(['databrowser', 'map']);
  });

  it('treats an empty standards list as any standard, as the catalog contract does', () => {
    const anyStandard = [tool('everything', []), tool('gtfs-only', ['gtfs'])];
    expect(
      toolsForDistribution(anyStandard, distribution).map(({ id }) => id)
    ).toEqual(['everything']);
  });

  it('treats empty standards and natures together as any distribution', () => {
    const open = tool('open', [], []);
    expect(
      toolsForDistribution([open], {
        standard: { name: 'netex' },
        nature: 'realtime',
      })
    ).toEqual([open]);
  });

  it('matches entities exactly, and a distribution without one fails a non-empty list', () => {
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
      toolsForDistribution([stations], timeseries(entity)).map(({ id }) => id);
    expect(matched('ParkingStation')).toEqual(['analytics']);
    expect(matched('parkingstation')).toEqual([]);
    expect(matched('Bicycle')).toEqual([]);
    expect(matched(undefined)).toEqual([]);
  });

  it('treats an empty or absent entities list as any entity', () => {
    const open = tool('open', []);
    const empty = { ...open, appliesTo: { ...open.appliesTo, entities: [] } };
    expect(
      toolsForDistribution([open, empty], {
        standard: { name: 'opendatahub-timeseries', entity: 'Bicycle' },
        nature: 'static',
      })
    ).toEqual([open, empty]);
  });

  it('leaves out the excluded tool', () => {
    expect(
      toolsForDistribution(tools, distribution, 'databrowser').map(
        ({ id }) => id
      )
    ).toEqual(['map']);
  });
});

describe('fillToolUrl', () => {
  const distribution = {
    id: 'museums.pois',
    datasetId: 'museums',
    accessURL:
      'https://tourism.api.opendatahub.com/v1/ODHActivityPoi?tagfilter=museums',
  };

  it('encodes values and keeps the access path readable', () => {
    expect(
      fillToolUrl(
        'https://t.example/{datasetId}/{distributionId}?u={accessURL}&p={accessPath}',
        distribution
      )
    ).toBe(
      'https://t.example/museums/museums.pois?u=https%3A%2F%2Ftourism.api.opendatahub.com%2Fv1%2FODHActivityPoi%3Ftagfilter%3Dmuseums&p=v1/ODHActivityPoi?tagfilter=museums'
    );
  });

  it('fills the record id URL-encoded', () => {
    expect(
      fillToolUrl(
        'https://t.example/{distributionId}/{recordId}',
        distribution,
        'a/b c'
      )
    ).toBe('https://t.example/museums.pois/a%2Fb%20c');
  });
});
