// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query';
import { createApp } from 'vue';
import { afterEach, expect, it, vi } from 'vitest';

const get = vi.hoisted(() => vi.fn());

vi.mock('axios', () => ({
  default: { create: () => ({ get }), isAxiosError: () => false },
  AxiosError: class extends Error {},
}));

import {
  useAllCollectionSummaries,
  useAllCatalogDatasetSummaries,
} from './catalog';

let unmount: (() => void) | undefined;

const mount = <T>(setup: () => T) => {
  const client = new QueryClient();
  let result!: T;
  const app = createApp({
    setup() {
      result = setup();
      return () => null;
    },
  });
  app.use(VueQueryPlugin, { queryClient: client });
  app.mount(document.createElement('div'));
  unmount = () => {
    app.unmount();
    client.clear();
  };
  return result;
};

const pages = (path: string) =>
  get.mockImplementation(
    async (_path: string, { params }: { params: URLSearchParams }) => {
      const pagenumber = Number(params.get('pagenumber'));
      return {
        data: {
          items: [{ id: `${path}-${pagenumber}` }],
          pagenumber,
          totalPages: 2,
        },
      };
    }
  );

const sent = () =>
  get.mock.calls.map(
    ([path, { params }]) => `${path}?${(params as URLSearchParams).toString()}`
  );

afterEach(() => {
  unmount?.();
  unmount = undefined;
  get.mockReset();
});

it('reads every listed dataset of every standard', async () => {
  pages('catalog-dataset');
  const query = mount(useAllCatalogDatasetSummaries);
  await vi.waitFor(() =>
    expect(query.data.value?.map(({ id }) => id)).toEqual([
      'catalog-dataset-1',
      'catalog-dataset-2',
    ])
  );
  expect(sent()[0]).toMatch(/^\/datasets\?/);
  expect(sent()[0]).toContain('lifecycle=beta');
  expect(sent().join('&')).not.toContain('standard=');
});

it('reads every collection of every standard', async () => {
  pages('collection');
  const query = mount(useAllCollectionSummaries);
  await vi.waitFor(() =>
    expect(query.data.value?.map(({ id }) => id)).toEqual([
      'collection-1',
      'collection-2',
    ])
  );
  expect(sent()[0]).toMatch(/^\/collections\?/);
  expect(sent().join('&')).not.toContain('standard=');
});
