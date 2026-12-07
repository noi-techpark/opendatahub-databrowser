// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it, vi } from 'vitest';

const get = vi.hoisted(() => vi.fn());
vi.mock('axios', () => ({
  default: { create: () => ({ get }), isAxiosError: () => false },
}));

import {
  catalogCollectionUrl,
  catalogDatasetUrl,
  catalogGet,
  fetchCollectionSummaries,
} from './catalogApi';

describe('fetchCollectionSummaries', () => {
  it('reads every page with pagenumber and pagesize', async () => {
    get.mockImplementation(
      async (_path: string, { params }: { params: URLSearchParams }) => {
        const pagenumber = Number(params.get('pagenumber'));
        return {
          data: {
            items: [{ id: `d${pagenumber}` }],
            pagenumber,
            totalPages: 2,
          },
        };
      }
    );
    const items = await fetchCollectionSummaries();
    expect(items.map((item) => item.id)).toEqual(['d1', 'd2']);
    const sent = get.mock.calls.map(([, { params }]) => params.toString());
    expect(sent[0]).toContain('pagenumber=1');
    expect(sent[0]).toContain('pagesize=200');
    expect(sent[1]).toContain('pagenumber=2');
    expect(sent.join('&')).not.toMatch(/limit=|cursor=/);
  });
});

it('sends an entry bearer only when supplied', async () => {
  get.mockResolvedValue({ data: { items: [] } });
  await catalogGet('/entries', { q: '103' }, { token: 'editor-token' });
  expect(get.mock.lastCall?.[1].headers).toEqual({
    Authorization: 'Bearer editor-token',
  });
  await catalogGet('/entries', { q: '103' });
  expect(get.mock.lastCall?.[1].headers).toBeUndefined();
});

describe('catalog page links', () => {
  // The pages are the discovery app's, never the catalog API's origin
  it('open the collection and dataset pages of the discovery app', () => {
    expect(catalogCollectionUrl('museums')).toBe(
      'https://discovery.opendatahub.com/collections/museums'
    );
    expect(catalogDatasetUrl('museums.siag')).toBe(
      'https://discovery.opendatahub.com/datasets/museums.siag'
    );
  });
});
