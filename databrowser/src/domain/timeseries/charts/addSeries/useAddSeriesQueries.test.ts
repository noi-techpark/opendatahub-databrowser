// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import {
  focusManager,
  onlineManager,
  QueryClient,
  VueQueryPlugin,
} from '@tanstack/vue-query';
import { flushPromises } from '@vue/test-utils';
import { createApp, ref } from 'vue';
import { createI18n } from 'vue-i18n';
import { afterEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({
  fetchStations: vi.fn(),
  fetchLatest: vi.fn(),
  fetchDataTypePairs: vi.fn(),
}));
vi.mock('../../timeseriesApi', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  ...api,
}));

import {
  useDataTypeEntries,
  useFillPages,
  useStationSearch,
  useStationSeries,
} from './useAddSeriesQueries';

const inApp = <T>(
  setup: () => T,
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
): T => {
  let result!: T;
  const app = createApp({
    setup() {
      result = setup();
      return () => null;
    },
  });
  app.use(createI18n({ legacy: false, locale: 'en' }));
  app.use(VueQueryPlugin, { queryClient });
  app.mount(document.createElement('div'));
  return result;
};

const station = (scode: string) => ({ stype: 'MeteoStation', scode });

describe('useStationSearch', () => {
  it('asks nothing without a query', async () => {
    api.fetchStations.mockReset();
    const search = inApp(() => useStationSearch(ref(undefined)));
    await flushPromises();
    expect(api.fetchStations).not.toHaveBeenCalled();
    expect(search.rows.value).toEqual([]);
    expect(search.isPending.value).toBe(false);
  });

  it('reads the next page at the next offset and keeps the rows read', async () => {
    api.fetchStations.mockReset();
    api.fetchStations
      .mockResolvedValueOnce({
        rows: [station('a'), station('b')],
        hasMore: true,
      })
      .mockResolvedValueOnce({ rows: [station('c')], hasMore: false });
    const search = inApp(() =>
      useStationSearch(ref({ stype: '*', where: 'x', limit: 2 }))
    );
    await flushPromises();
    expect(search.hasMore.value).toBe(true);
    await search.loadMore();
    await flushPromises();
    expect(api.fetchStations.mock.calls.map(([q]) => q.offset)).toEqual([0, 2]);
    expect(search.rows.value.map((s) => s.scode)).toEqual(['a', 'b', 'c']);
    expect(search.hasMore.value).toBe(false);
  });
});

describe('the paged queries', () => {
  afterEach(() => {
    vi.useRealTimers();
    focusManager.setFocused(undefined);
    onlineManager.setOnline(true);
  });

  // Two pages of a, one of b
  const answerTwoPages = () => {
    api.fetchStations.mockReset();
    api.fetchStations.mockImplementation(async (q) =>
      q.where === 'a' && !q.offset
        ? { rows: [station('a1')], hasMore: true }
        : { rows: [station(`${q.where}2`)], hasMore: false }
    );
  };

  it('read no page again when a query long read comes back', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    answerTwoPages();
    const query = ref({ stype: '*', where: 'a', limit: 1 });
    const search = inApp(() => useStationSearch(query), new QueryClient());
    await flushPromises();
    await search.loadMore();
    await flushPromises();
    query.value = { stype: '*', where: 'b', limit: 1 };
    await flushPromises();
    expect(api.fetchStations).toHaveBeenCalledTimes(3);

    vi.setSystemTime(Date.now() + 10 * 60_000);
    query.value = { stype: '*', where: 'a', limit: 1 };
    await flushPromises();
    expect(api.fetchStations).toHaveBeenCalledTimes(3);
    expect(search.rows.value.map((s) => s.scode)).toEqual(['a1', 'a2']);
  });

  it('read no page again on a reconnect', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    answerTwoPages();
    const search = inApp(
      () => useStationSearch(ref({ stype: '*', where: 'a', limit: 1 })),
      new QueryClient()
    );
    await flushPromises();
    await search.loadMore();
    await flushPromises();
    vi.setSystemTime(Date.now() + 10 * 60_000);
    onlineManager.setOnline(false);
    onlineManager.setOnline(true);
    await flushPromises();
    expect(api.fetchStations).toHaveBeenCalledTimes(2);
  });

  it('keep a station read on two pages once, where it first came', async () => {
    api.fetchStations.mockReset();
    api.fetchStations.mockImplementation(async (q) =>
      q.offset
        ? { rows: [station('b'), station('c')], hasMore: false }
        : { rows: [station('a'), station('b')], hasMore: true }
    );
    const search = inApp(() =>
      useStationSearch(ref({ stype: '*', where: 'o', limit: 2 }))
    );
    await flushPromises();
    await search.loadMore();
    await flushPromises();
    expect(api.fetchStations.mock.calls.map(([q]) => q.offset)).toEqual([0, 2]);
    expect(search.rows.value.map((s) => s.scode)).toEqual(['a', 'b', 'c']);
  });

  it('ask a page once when more is asked while it is read', async () => {
    answerTwoPages();
    const search = inApp(() =>
      useStationSearch(ref({ stype: '*', where: 'a', limit: 1 }))
    );
    await flushPromises();
    await Promise.all([search.loadMore(), search.loadMore()]);
    await flushPromises();
    expect(api.fetchStations).toHaveBeenCalledTimes(2);
    expect(search.rows.value.map((s) => s.scode)).toEqual(['a1', 'a2']);
  });

  it('read on by themselves while wanted, up to the pages allowed', async () => {
    api.fetchStations.mockReset();
    api.fetchStations.mockImplementation(async (q) => ({
      rows: [station(`s${q.offset ?? 0}`)],
      hasMore: true,
    }));
    const search = inApp(() => {
      const paged = useStationSearch(ref({ stype: '*', where: 'x', limit: 1 }));
      return { paged, filling: useFillPages(paged, ref(true), 3) };
    });
    await flushPromises();
    await flushPromises();
    expect(api.fetchStations).toHaveBeenCalledTimes(3);
    expect(search.filling.value).toBe(false);
  });

  it('never read on by themselves for a query once not wanted for it', async () => {
    api.fetchStations.mockReset();
    api.fetchStations.mockResolvedValue({
      rows: [station('a')],
      hasMore: true,
    });
    const wanted = ref(false);
    const search = inApp(() => {
      const paged = useStationSearch(ref({ stype: '*', where: 'y', limit: 1 }));
      return useFillPages(paged, wanted, 3);
    });
    await flushPromises();
    wanted.value = true;
    await flushPromises();
    expect(search.value).toBe(false);
    expect(api.fetchStations).toHaveBeenCalledTimes(1);
  });

  it('read no page again on window focus or on a second mount, though stale', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    api.fetchStations.mockReset();
    api.fetchStations
      .mockResolvedValueOnce({ rows: [station('a')], hasMore: true })
      .mockResolvedValue({ rows: [station('b')], hasMore: false });
    const queryClient = new QueryClient();
    const query = { stype: '*', where: 'x', limit: 1 };
    const search = inApp(() => useStationSearch(ref(query)), queryClient);
    await flushPromises();
    await search.loadMore();
    await flushPromises();
    expect(api.fetchStations).toHaveBeenCalledTimes(2);

    vi.setSystemTime(Date.now() + 10 * 60_000);
    focusManager.setFocused(false);
    focusManager.setFocused(true);
    const again = inApp(() => useStationSearch(ref(query)), queryClient);
    await flushPromises();
    expect(api.fetchStations).toHaveBeenCalledTimes(2);
    expect(again.rows.value.map((s) => s.scode)).toEqual(['a', 'b']);
  });
});

describe('useStationSeries', () => {
  it('reads every series of the station once it is known', async () => {
    api.fetchLatest.mockReset();
    api.fetchLatest.mockResolvedValue({ rows: ['row'], hasMore: false });
    const target = ref<{ stype: string; scode: string }>();
    const series = inApp(() => useStationSeries(target));
    await flushPromises();
    expect(api.fetchLatest).not.toHaveBeenCalled();
    target.value = { stype: 'ParkingStation', scode: '105' };
    await flushPromises();
    expect(api.fetchLatest.mock.calls[0][0]).toMatchObject({
      scope: { stype: 'ParkingStation' },
      where: 'scode.eq."105"',
      limit: -1,
    });
    expect(series.data.value).toEqual(['row']);
  });
});

describe('useDataTypeEntries', () => {
  it('reads the pairs once and merges them by data type', async () => {
    api.fetchDataTypePairs.mockResolvedValue([
      { stype: 'A', tname: 't', tunit: 'm' },
      { stype: 'B', tname: 't' },
    ]);
    const types = inApp(() => useDataTypeEntries());
    await flushPromises();
    expect(types.entries.value).toEqual([
      { tname: 't', unit: 'm', stypes: ['A', 'B'] },
    ]);
  });
});
