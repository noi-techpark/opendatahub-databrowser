// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it, vi } from 'vitest';
import { nextTick, ref } from 'vue';
import { useCollectionList } from './useCollectionList';

const preview = { tiles: 't', layers: ['stations'], minzoom: 3, maxzoom: 16 };
const title = (en: string) => ({ en: { title: en } });

const summaries = [
  { id: 'parking', detail: title('Parking stations'), preview },
  { id: 'museums', detail: title('Museums'), preview },
  { id: 'nothing', detail: title('No map') },
];

const collections: Record<string, unknown> = {
  parking: {
    id: 'parking',
    detail: title('Parking stations'),
    preview,
    datasets: [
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
    datasets: [{ id: 'museums.pois', title: { en: 'POIs' }, nature: 'static' }],
  },
};

const counts: Record<string, number> = {
  'parking.inventory': 924,
  'parking.facilities': 29,
  'museums.pois': 513,
};

vi.mock('./catalog', () => ({
  sharedClient: () => ({
    collections: async () => summaries,
    collection: async (id: string) => collections[id],
    dataset: async (id: string) => ({
      id,
      collectionId: id.split('.')[0],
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

function list(initial: { collections?: string[]; datasets?: string[] } = {}) {
  return useCollectionList({
    catalogUrl: ref('http://catalog.test'),
    language: ref('en'),
    collections: ref(initial.collections ?? []),
    datasets: ref(initial.datasets ?? []),
    report: () => undefined,
  });
}

describe('useCollectionList', () => {
  it('lists the collections that have a preview', async () => {
    const state = list();
    await settle();
    expect(state.items.value.map((item) => item.name)).toEqual([
      'Parking stations',
      'Museums',
    ]);
    expect(state.collectionCount.value).toBe(2);
    expect(state.items.value[0].expandable).toBe(true);
    expect(state.items.value[1].expandable).toBe(false);
  });

  it('ticking a collection selects its datasets that have a preview, with counts', async () => {
    const state = list();
    await settle();
    state.toggleCollection('parking');
    await settle();
    const [parking] = state.items.value;
    expect(parking.selected).toBe(true);
    expect(parking.count).toBe(953);
    expect(state.selectedIds.value.sort()).toEqual([
      'parking.facilities',
      'parking.inventory',
    ]);
    expect(state.selectedCollectionCount.value).toBe(1);
    expect(state.recordCount.value).toBe(953);
    expect(state.mapSelection.value).toEqual({
      collections: ['parking'],
      datasets: [],
    });
  });

  it('ticking one dataset marks the collection partial and draws that dataset only', async () => {
    const state = list();
    await settle();
    state.toggleCollection('parking');
    await settle();
    state.toggleDataset('parking.facilities');
    expect(state.items.value[0].partial).toBe(true);
    expect(state.mapSelection.value).toEqual({
      collections: [],
      datasets: ['parking.inventory'],
    });
  });

  it('unticking a collection clears its datasets', async () => {
    const state = list({ collections: ['museums'] });
    await settle();
    expect(state.selectedIds.value).toEqual(['museums.pois']);
    state.toggleCollection('museums');
    expect(state.selectedIds.value).toEqual([]);
  });

  it('starts with the datasets it is given', async () => {
    const state = list({ datasets: ['parking.inventory'] });
    await settle();
    expect(state.selectedIds.value).toEqual(['parking.inventory']);
    expect(state.items.value[0].partial).toBe(true);
  });
});
