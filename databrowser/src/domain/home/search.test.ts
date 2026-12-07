// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { QueryClient, VueQueryPlugin, useQuery } from '@tanstack/vue-query';
import { AxiosError, AxiosHeaders } from 'axios';
import { createPinia, setActivePinia, type Pinia } from 'pinia';
import { createApp, nextTick, ref, type ComputedRef } from 'vue';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useAuth } from '../auth/store/auth';
import type { CatalogDatasetSummary } from '../catalog/types';
import map from './__fixtures__/map-datasets.json';
import { resolvePastedUrl } from './resolveUrl';

const get = vi.hoisted(() => vi.fn());

vi.mock('../catalog/catalogApi', () => ({ catalogGet: get }));

vi.mock('@tanstack/vue-query', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@tanstack/vue-query')>();
  return { ...actual, useQuery: vi.fn(actual.useQuery) };
});

import {
  entriesProblem,
  entrySearchKey,
  groupedResults,
  searchEntries,
  useCollectionSearch,
  useEntrySearch,
} from './search';

type Options = {
  queryKey: ComputedRef<unknown[]>;
  enabled: ComputedRef<boolean>;
  retry: (count: number, error: unknown) => boolean;
};

const failure = (status: number, data: unknown = {}) =>
  new AxiosError('error', String(status), undefined, undefined, {
    status,
    statusText: '',
    headers: {},
    config: { headers: new AxiosHeaders() },
    data,
  });

const problem = (type: string) => failure(503, { type });

const busy = problem('https://opendatahub.com/problems/entries-busy');

const token = (subject: string, nonce: string) =>
  `e30.${btoa(JSON.stringify({ sub: subject, nonce }))}.signature`;

let pinia: Pinia;

let unmount: (() => void) | undefined;

const mount = <T>(setup: () => T) => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  });
  let result!: T;
  const app = createApp({
    setup() {
      result = setup();
      return () => null;
    },
  });
  app.use(pinia);
  app.use(VueQueryPlugin, { queryClient: client });
  app.mount(document.createElement('div'));
  unmount = () => {
    app.unmount();
    client.clear();
  };
  return { result, client };
};

const options = () =>
  vi.mocked(useQuery).mock.lastCall![0] as unknown as Options;

beforeEach(() => {
  pinia = createPinia();
  setActivePinia(pinia);
  get.mockReset();
  get.mockResolvedValue({ items: [] });
  vi.mocked(useQuery).mockClear();
});

afterEach(() => {
  unmount?.();
  unmount = undefined;
});

it('sends the bearer with an entry search', async () => {
  await searchEntries('103', 'it', { pagesize: 5 }, undefined, 'token');
  expect(get).toHaveBeenCalledWith(
    '/entries',
    { q: '103', lang: 'it', pagesize: 5 },
    { signal: undefined, token: 'token' }
  );
});

it('searches the entries of one dataset', async () => {
  await searchEntries('103', 'en', {
    pagesize: 5,
    catalogDatasetId: 'parking-stations.inventory',
  });
  expect(get).toHaveBeenCalledWith(
    '/entries',
    {
      q: '103',
      lang: 'en',
      pagesize: 5,
      datasetId: 'parking-stations.inventory',
    },
    { signal: undefined, token: undefined }
  );
});

it('does not send an entry query over 100 characters', async () => {
  await expect(searchEntries('a'.repeat(101), 'en')).rejects.toThrow(
    RangeError
  );
  expect(get).not.toHaveBeenCalled();
});

it('tells an unavailable entry index from a busy one', () => {
  expect(
    entriesProblem(
      problem('https://catalog.example/problems/entries-unavailable')
    )
  ).toBe('entries-unavailable');
  expect(entriesProblem(busy)).toBe('entries-busy');
});

it('hides entries while the entry index is unavailable', () => {
  const unavailable = problem('entries-unavailable');
  expect(
    groupedResults([], [], undefined, unavailable).entries
  ).toBeUndefined();
});

it('reports busy and other entry errors', () => {
  expect(groupedResults([], [], undefined, busy).entriesError).toBe(busy);
  expect(
    groupedResults([], [], undefined, new Error('other')).entriesError
  ).toBeInstanceOf(Error);
});

it('combines results with a resolved pasted URL', () => {
  const pasted = resolvePastedUrl(
    'https://siri.api.opendatahub.com/v1/rest/vm?datasetId=SAD-trains',
    map.items as CatalogDatasetSummary[]
  );
  const entries = [{ id: '103' }] as Parameters<typeof groupedResults>[0];
  const collections = [{ id: 'parking' }] as Parameters<
    typeof groupedResults
  >[1];
  expect(groupedResults(entries, collections, pasted)).toMatchObject({
    entries,
    collections,
    pastedUrl: { kind: 'live' },
  });
});

it('partitions the entry key by sign-in and subject', () => {
  expect(entrySearchKey('103', 'en', {}, false, null)).not.toEqual(
    entrySearchKey('103', 'en', {}, true, 'editor')
  );
  expect(entrySearchKey('103', 'en', {}, false, null)).toEqual(
    entrySearchKey('103', 'en', {}, false, null)
  );
});

it('retries a busy entry index once', () => {
  mount(() => useEntrySearch('103', 'en', false));
  const { retry } = options();
  expect(retry(0, busy)).toBe(true);
  expect(retry(1, busy)).toBe(false);
  expect(retry(0, new Error('error'))).toBe(false);
});

it('enables the entry search only when asked and within 100 characters', () => {
  const q = ref('103');
  const enabled = ref(false);
  mount(() => useEntrySearch(q, 'en', enabled));
  const opts = options();
  expect(opts.enabled.value).toBe(false);
  enabled.value = true;
  expect(opts.enabled.value).toBe(true);
  q.value = 'x'.repeat(101);
  expect(opts.enabled.value).toBe(false);
});

it('keeps the entry key across a token refresh and keeps tokens out of it', () => {
  const auth = useAuth();
  mount(() => useEntrySearch('103', 'en', false));
  const { queryKey } = options();
  const anonymous = queryKey.value;
  auth.authenticate(token('user-1', 'first'));
  const first = queryKey.value;
  expect(first).not.toEqual(anonymous);
  expect(JSON.stringify(first)).not.toContain(auth.accessToken);
  auth.authenticate(token('user-1', 'refresh'));
  expect(queryKey.value).toEqual(first);
  auth.authenticate(token('user-2', 'first'));
  expect(queryKey.value).not.toEqual(first);
  auth.unauthenticate();
  expect(queryKey.value).toEqual(anonymous);
});

it('refetches entries only when the signed-in subject changes', async () => {
  const auth = useAuth();
  auth.authenticate(token('editor-1', 'first'));
  mount(() => useEntrySearch('103', 'en', true));
  await vi.waitFor(() => expect(get).toHaveBeenCalledTimes(1));
  expect(get.mock.lastCall?.[2].token).toBe(auth.accessToken);
  auth.authenticate(token('editor-1', 'refreshed'));
  await nextTick();
  await nextTick();
  expect(get).toHaveBeenCalledTimes(1);
  auth.authenticate(token('editor-2', 'first'));
  await vi.waitFor(() => expect(get).toHaveBeenCalledTimes(2));
  auth.unauthenticate();
  await vi.waitFor(() => expect(get).toHaveBeenCalledTimes(3));
});

it('caches the anonymous answer after a refused token under the anonymous key only', async () => {
  const auth = useAuth();
  auth.authenticate(token('editor-1', 'expired'));
  const signedIn = entrySearchKey('103', 'en', {}, true, 'editor-1');
  const anonymous = entrySearchKey('103', 'en', {}, false, null);
  const page = { items: [{ id: 'public' }] };
  get.mockRejectedValueOnce(failure(401)).mockResolvedValueOnce(page);
  const { result, client } = mount(() => useEntrySearch('103', 'en', true));
  await vi.waitFor(() => expect(result.data.value).toEqual(page));
  expect(get).toHaveBeenCalledTimes(2);
  expect(get.mock.calls[1][2].token).toBeUndefined();
  expect(client.getQueryData(anonymous)).toEqual(page);
  expect(client.getQueryData(signedIn)).toBeUndefined();
});

it('enables the collection search only when asked', () => {
  const enabled = ref(false);
  mount(() => useCollectionSearch('parking', 'it', enabled));
  const opts = options();
  expect(opts.enabled.value).toBe(false);
  enabled.value = true;
  expect(opts.enabled.value).toBe(true);
  expect(opts.queryKey.value).toEqual([
    'catalog',
    'collection-search',
    'parking',
    'it',
    20,
  ]);
});

it('searches collections at the catalog', async () => {
  mount(() => useCollectionSearch('parking', 'it', true));
  await vi.waitFor(() => expect(get).toHaveBeenCalledTimes(1));
  expect(get.mock.lastCall?.[0]).toBe('/collections');
});

it('does not send a pasted URL as a collection query', async () => {
  mount(() =>
    useCollectionSearch(
      'https://tourism.api.opendatahub.com/v1/Accommodation',
      'en',
      true
    )
  );
  expect(options().enabled.value).toBe(false);
  await nextTick();
  expect(get).not.toHaveBeenCalled();
});

it('does not send a collection query over 200 characters', async () => {
  const q = ref('x'.repeat(200));
  mount(() => useCollectionSearch(q, 'en', true));
  expect(options().enabled.value).toBe(true);
  q.value = 'x'.repeat(201);
  expect(options().enabled.value).toBe(false);
});
