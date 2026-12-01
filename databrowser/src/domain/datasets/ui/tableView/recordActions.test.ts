// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { flushPromises, VueWrapper } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import en from '@/locales/en.json';
import { router } from '@/routes';
import {
  closePage,
  openPage,
  settle,
  signedInToken,
  tableReady,
} from '../../../../pages/__fixtures__/catalogPages';
import accommodationList from '../../../../pages/__fixtures__/configuredBodies/accommodation-list.json';
import { http } from '../../../../pages/__fixtures__/recordedHttp';
import { useEditStore } from '../editView/store/editStore';
import { useTableViewStore } from './tableViewStore';

// The fixed row actions of the content table, for a person who may edit it

vi.mock('axios', async (importOriginal) => {
  const actual = await importOriginal<typeof import('axios')>();
  const { recordedAdapter } =
    await import('../../../../pages/__fixtures__/recordedHttp');
  actual.default.defaults.adapter = recordedAdapter(actual.AxiosError);
  return actual;
});

vi.mock('swagger-client', () => ({
  default: async () => ({ spec: { openapi: '3.0.1', paths: {} } }),
}));

// The pages an action leads to load the editor, which needs a browser
vi.mock('@/pages/datasets/DatasetEditPage.vue', () => ({
  default: { render: () => null },
}));
vi.mock('@/pages/datasets/DatasetNewPage.vue', () => ({
  default: { render: () => null },
}));

vi.setConfig({ testTimeout: 20000 });

const recordId = '0D502BB9-5856-4D77-8C13-D2533602B2E7';
const labels = en.datasets.listView.viewLinks;

// The first record is published on one publisher that has a push configured
const publishedOn = (ids: string[]) => {
  const list = JSON.parse(JSON.stringify(accommodationList));
  list.Items[0].PublishedOn = ids;
  http.answers['/v1/Accommodation'] = list;
};

beforeEach(() => {
  http.reset();
  http.answers['/v1/Source'] = {
    TotalResults: 1,
    TotalPages: 1,
    CurrentPage: 1,
    Items: [
      {
        Key: 'discoverswiss',
        Name: { en: 'Discover Swiss' },
        SyncDataConfig: [
          {
            BaseUrl: 'https://sync.example.org',
            PathParam: [],
            SyncDataApiUrl: 'https://sync.example.org/{_Meta.Type}/{Id}',
          },
        ],
      },
    ],
  };
  http.answers['/v1/Publisher'] = [
    {
      Id: 'idm-marketplace',
      Key: 'idm-marketplace',
      Name: { en: 'IDM Marketplace' },
      PushConfig: [{}],
    },
  ];
  publishedOn(['idm-marketplace']);
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  vi.spyOn(console, 'debug').mockImplementation(() => undefined);
  localStorage.clear();
});

afterEach(closePage);

const openTable = async () => {
  const w = await openPage(
    '/catalog/distributions/accommodation.accommodations#contact',
    { token: signedInToken(['DataWriter']) }
  );
  await settle(tableReady);
  return w;
};

const firstRowActions = async (w: VueWrapper) => {
  const actions =
    '#dataset-table tbody tr:first-child [data-test="dataset-edit-link"]';
  await w.find(`${actions} button`).trigger('click');
  await flushPromises();
  return w.findAll(`${actions} .grid > *`);
};

const choose = async (w: VueWrapper, label: string) => {
  const items = await firstRowActions(w);
  await items.find((item) => item.text() === label)!.trigger('click');
  await flushPromises();
};

describe('the row actions of the content table', () => {
  it('offers edit, refresh, sync, push, duplicate and delete', async () => {
    const w = await openTable();
    const items = (await firstRowActions(w))
      .map((item) => item.text())
      .filter((text) => text !== '');
    expect(items).toEqual([
      labels.edit.short,
      labels.refresh.short,
      labels.forceSync.short,
      labels.push.short,
      labels.duplicate.short,
      labels.delete.short,
    ]);
  });

  it('edits the record on its edit route, keeping the hash', async () => {
    const w = await openTable();
    await choose(w, labels.edit.short);
    await vi.waitFor(() =>
      expect(router.currentRoute.value.name).toBe('DatasetEditPage')
    );
    const { name, params, query, hash } = router.currentRoute.value;
    expect({ name, params, query, hash }).toEqual({
      name: 'DatasetEditPage',
      params: {
        domain: 'tourism',
        pathSegments: ['v1', 'Accommodation'],
        id: recordId,
      },
      query: { distributionId: 'accommodation.accommodations' },
      hash: '#contact',
    });
  });

  it('duplicates the record into a new one', async () => {
    const w = await openTable();
    await choose(w, labels.duplicate.short);
    const editStore = useEditStore();
    expect(editStore.action).toBe('duplicate');
    expect(editStore.current).toMatchObject({ Source: 'discoverswiss' });
    expect(editStore.current).not.toHaveProperty('_Meta');
    await vi.waitFor(() =>
      expect(router.currentRoute.value.name).toBe('DatasetNewPage')
    );
  });

  it('syncs the record with the sync service of its source', async () => {
    const w = await openTable();
    await choose(w, labels.forceSync.short);
    expect(useTableViewStore().syncDialogPayload).toEqual({
      id: recordId,
      title: 'Sync data',
      type: 'accommodation',
      syncUrl: `https://sync.example.org/accommodation/${recordId}`,
    });
  });

  it('pushes the record to the publishers it is published on', async () => {
    const w = await openTable();
    await choose(w, labels.push.short);
    expect(useTableViewStore().pushDialogPayload).toMatchObject({
      id: recordId,
      title: 'Push data',
      publishers: [{ id: 'idm-marketplace', name: 'IDM Marketplace' }],
    });
  });

  it('offers no push for a record published on no publisher with a push', async () => {
    publishedOn([]);
    const w = await openTable();
    const items = (await firstRowActions(w)).map((item) => item.text());
    expect(items).not.toContain(labels.push.short);
  });
});
