// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import {
  areaActions,
  fillAreaUrl,
  fillRecordUrl,
  fillToolUrl,
  tableActions,
  toolActions,
  toolApplies,
} from './tools';
import type { DatasetMeta, Tool } from './types';

const databrowser: Tool = {
  id: 'databrowser',
  detail: {
    en: { title: 'databrowser' },
    de: { title: 'Databrowser' },
  },
  urlTemplate: 'https://databrowser.example/catalog/datasets/{datasetId}',
  recordUrlTemplate:
    'https://databrowser.example/catalog/datasets/{datasetId}/records/{recordId}',
  areaUrlTemplate:
    'https://databrowser.example/catalog/datasets/{datasetId}?bbox={bbox}',
  appliesTo: {
    standards: ['opendatahub-content', 'opendatahub-timeseries'],
    natures: ['static'],
  },
};

const withoutRecord: Tool = {
  id: 'other',
  detail: { en: { title: 'Other' } },
  urlTemplate: 'https://other.example/{datasetId}',
  appliesTo: { standards: [], natures: [] },
};

const anyTool: Tool = {
  ...databrowser,
  id: 'any',
  detail: { en: { title: 'Any tool' } },
  appliesTo: { standards: [], natures: [] },
};

const parking: DatasetMeta = {
  id: 'parking-stations.inventory',
  collectionId: 'parking-stations',
  title: { en: 'Inventory' },
  standard: { name: 'opendatahub-timeseries' },
  nature: 'static',
};

describe('toolApplies', () => {
  it('matches standard and nature, and an empty list matches anything', () => {
    expect(toolApplies(databrowser, parking)).toBe(true);
    expect(toolApplies(databrowser, { ...parking, nature: 'realtime' })).toBe(
      false
    );
    expect(
      toolApplies(databrowser, { ...parking, standard: { name: 'gtfs' } })
    ).toBe(false);
    expect(
      toolApplies(anyTool, { ...parking, standard: { name: 'gtfs' } })
    ).toBe(true);
  });
});

describe('toolApplies with entities', () => {
  const stations: Tool = {
    ...anyTool,
    id: 'analytics',
    appliesTo: { standards: [], natures: [], entities: ['ParkingStation'] },
  };
  const entity = (name?: string): DatasetMeta => ({
    ...parking,
    standard: { name: 'opendatahub-timeseries', entity: name },
  });

  it('matches the entity exactly, and an empty or absent list any entity', () => {
    expect(toolApplies(stations, entity('ParkingStation'))).toBe(true);
    expect(toolApplies(stations, entity('parkingstation'))).toBe(false);
    expect(toolApplies(anyTool, entity('Bicycle'))).toBe(true);
    expect(
      toolApplies(
        { ...anyTool, appliesTo: { standards: [], natures: [], entities: [] } },
        entity('Bicycle')
      )
    ).toBe(true);
  });

  it('fails a dataset without an entity on a non-empty list', () => {
    expect(toolApplies(stations, entity(undefined))).toBe(false);
  });
});

describe('fillRecordUrl', () => {
  it('fills and URL-encodes the three placeholders', () => {
    expect(
      fillRecordUrl(databrowser.recordUrlTemplate ?? '', {
        datasetId: parking.id,
        collectionId: parking.collectionId,
        recordId: 'urn:parking:skidata/abc def',
      })
    ).toBe(
      'https://databrowser.example/catalog/datasets/parking-stations.inventory/records/urn%3Aparking%3Askidata%2Fabc%20def'
    );
  });

  it('fills every occurrence and leaves unknown placeholders alone', () => {
    expect(
      fillRecordUrl('{collectionId}/{collectionId}/{accessPath}', {
        datasetId: 'd',
        collectionId: 'x',
        recordId: 'r',
      })
    ).toBe('x/x/{accessPath}');
  });
});

describe('toolActions', () => {
  const label = (tool: string) => `Open in ${tool}`;

  it('offers a button per matching tool that has a recordUrlTemplate', () => {
    const actions = toolActions(
      [databrowser, withoutRecord, anyTool],
      [],
      parking,
      'rec 1',
      'de',
      label
    );
    expect(actions.map((a) => a.toolId)).toEqual(['databrowser', 'any']);
    expect(actions[0]?.label).toBe('Open in Databrowser');
    expect(actions[0]?.url).toContain('/records/rec%201');
  });

  it('honours the allow-list and the dataset match', () => {
    expect(
      toolActions([databrowser, anyTool], ['any'], parking, 'r', 'en', label)
    ).toHaveLength(1);
    expect(
      toolActions(
        [databrowser],
        [],
        { ...parking, nature: 'realtime' },
        'r',
        'en',
        label
      )
    ).toEqual([]);
  });

  it('offers nothing without a record id', () => {
    expect(toolActions([databrowser], [], parking, '', 'en', label)).toEqual(
      []
    );
  });
});

describe('area actions', () => {
  it('encodes the bbox as a whole', () => {
    expect(
      fillAreaUrl(databrowser.areaUrlTemplate ?? '', {
        datasetId: parking.id,
        collectionId: parking.collectionId,
        bbox: '11.1,46.4,11.3,46.6',
      })
    ).toBe(
      'https://databrowser.example/catalog/datasets/parking-stations.inventory?bbox=11.1%2C46.4%2C11.3%2C46.6'
    );
  });

  it('lists only tools with an areaUrlTemplate that apply', () => {
    const actions = areaActions(
      [databrowser, withoutRecord],
      [],
      parking,
      '1,2,3,4',
      'en',
      (tool) => `Open this area in ${tool}`
    );
    expect(actions).toHaveLength(1);
    expect(actions[0]?.label).toBe('Open this area in databrowser');
  });
});

describe('table view', () => {
  const meta: DatasetMeta = {
    id: 'parking-stations.inventory',
    collectionId: 'parking-stations',
    title: { en: 'Inventory' },
    standard: { name: 'opendatahub-timeseries' },
    nature: 'static',
  };

  it('fills the tool URL from the dataset', () => {
    expect(tableActions([databrowser], [], meta, 'en', (tool) => tool)).toEqual(
      [
        {
          toolId: 'databrowser',
          label: 'databrowser',
          url: 'https://databrowser.example/catalog/datasets/parking-stations.inventory',
        },
      ]
    );
  });

  it('skips templates that need the access URL', () => {
    expect(
      fillToolUrl('https://x/{accessPath}?d={datasetId}', {
        datasetId: 'a',
        collectionId: 'b',
      })
    ).toBeUndefined();
  });
});
