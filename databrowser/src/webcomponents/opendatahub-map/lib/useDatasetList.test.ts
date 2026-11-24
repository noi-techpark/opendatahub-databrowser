// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it, vi } from 'vitest';
import { nextTick, ref } from 'vue';
import { useDatasetList } from './useDatasetList';

const preview = { tiles: 't', layers: ['stations'], minzoom: 3, maxzoom: 16 };
const title = (en: string) => ({ en: { title: en } });

const summaries = [
  { id: 'parking', detail: title('Parking stations'), preview },
  { id: 'museums', detail: title('Museums'), preview },
  { id: 'nothing', detail: title('No map') },
];

const datasets: Record<string, unknown> = {
  parking: {
    id: 'parking',
    detail: title('Parking stations'),
    preview,
    distributions: [
      { id: 'parking.inventory', title: { en: 'Inventory' }, nature: 'static' },
      {
        id: 'parking.facilities',
        title: { en: 'Facilities' },
        nature: 'static',
      },
      { id: 'parking.latest', title: { en: 'Latest' }, nature: 'realtime' },
    ],
  },
  museums: {
    id: 'museums',
    detail: title('Museums'),
    preview,
    distributions: [
      { id: 'museums.pois', title: { en: 'POIs' }, nature: 'static' },
    ],
  },
};

const counts: Record<string, number> = {
  'parking.inventory': 924,
  'parking.facilities': 29,
  'museums.pois': 513,
};

vi.mock('./catalog', () => ({
  sharedClient: () => ({
    datasets: async () => summaries,
    dataset: async (id: string) => datasets[id],
    distribution: async (id: string) => ({
      id,
      datasetId: id.split('.')[0],
      detail: title(id),
      standard: { name: 'opendatahub-content' },
      nature: 'static',
      enhancement: { preview, recordCount: counts[id] },
    }),
    tools: async () => [],
  }),
}));

async function settle() {
  for (let round = 0; round < 10; round++) {
    await new Promise((resolve) => setTimeout(resolve, 0));
    await nextTick();
  }
}

function list(initial: { datasets?: string[]; distributions?: string[] } = {}) {
  return useDatasetList({
    catalogUrl: ref('http://catalog.test'),
    language: ref('en'),
    datasets: ref(initial.datasets ?? []),
    distributions: ref(initial.distributions ?? []),
    report: () => undefined,
  });
}

describe('useDatasetList', () => {
  it('lists the datasets that have a preview', async () => {
    const state = list();
    await settle();
    expect(state.items.value.map((item) => item.name)).toEqual([
      'Parking stations',
      'Museums',
    ]);
    expect(state.datasetCount.value).toBe(2);
    expect(state.items.value[0].expandable).toBe(true);
    expect(state.items.value[1].expandable).toBe(false);
  });

  it('ticking a dataset selects its distributions that have a preview, with counts', async () => {
    const state = list();
    await settle();
    state.toggleDataset('parking');
    await settle();
    const [parking] = state.items.value;
    expect(parking.selected).toBe(true);
    expect(parking.count).toBe(953);
    expect(state.selectedIds.value.sort()).toEqual([
      'parking.facilities',
      'parking.inventory',
    ]);
    expect(state.selectedDatasetCount.value).toBe(1);
    expect(state.recordCount.value).toBe(953);
    expect(state.mapSelection.value).toEqual({
      datasets: ['parking'],
      distributions: [],
    });
  });

  it('ticking one distribution marks the dataset partial and draws that distribution only', async () => {
    const state = list();
    await settle();
    state.toggleDataset('parking');
    await settle();
    state.toggleDistribution('parking.facilities');
    expect(state.items.value[0].partial).toBe(true);
    expect(state.mapSelection.value).toEqual({
      datasets: [],
      distributions: ['parking.inventory'],
    });
  });

  it('unticking a dataset clears its distributions', async () => {
    const state = list({ datasets: ['museums'] });
    await settle();
    expect(state.selectedIds.value).toEqual(['museums.pois']);
    state.toggleDataset('museums');
    expect(state.selectedIds.value).toEqual([]);
  });

  it('starts with the distributions it is given', async () => {
    const state = list({ distributions: ['parking.inventory'] });
    await settle();
    expect(state.selectedIds.value).toEqual(['parking.inventory']);
    expect(state.items.value[0].partial).toBe(true);
  });
});
