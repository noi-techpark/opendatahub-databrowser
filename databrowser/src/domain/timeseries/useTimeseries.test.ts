// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query';
import { createApp, ref } from 'vue';
import { describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({
  fetchLatest: vi.fn(),
  fetchStationLatest: vi.fn(),
  fetchHistory: vi.fn(),
  fetchHistoryPage: vi.fn(),
}));
vi.mock('./timeseriesApi', () => api);
vi.mock('./sparklineBatch', () => ({ loadSparkline: vi.fn() }));

import {
  TimeseriesQuotaError,
  TimeseriesRequestError,
} from './timeseriesErrors';
import {
  historyQueryKey,
  latestQueryKey,
  retryTimeseries,
  useHistoryPage,
  useLatestRows,
  useStationLatest,
} from './useTimeseries';

const inApp = <T>(setup: () => T): T => {
  let result!: T;
  const app = createApp({
    setup() {
      result = setup();
      return () => null;
    },
  });
  app.use(VueQueryPlugin, {
    queryClient: new QueryClient({
      defaultOptions: { queries: { retryDelay: 0 } },
    }),
  });
  app.mount(document.createElement('div'));
  return result;
};

const parking = { stype: 'ParkingStation', fixed: {} };
const sbb = { stype: 'ParkingStation', fixed: { where: 'sorigin.eq.SBB' } };

const seriesRef = {
  stype: 'ParkingStation',
  scode: '113',
  tname: 'free',
  mperiod: 300,
};

describe('query keys', () => {
  it('latest keys carry the scope, filters, where, offset, limit and select', () => {
    expect(latestQueryKey({ scope: parking })).toEqual([
      'timeseries',
      'latest',
      parking,
      {},
      null,
      0,
      null,
      null,
    ]);
    expect(
      latestQueryKey({
        scope: sbb,
        filters: { q: 'a' },
        where: 'sactive.eq.true',
        offset: 200,
        limit: -1,
      })
    ).toEqual([
      'timeseries',
      'latest',
      sbb,
      { q: 'a' },
      'sactive.eq.true',
      200,
      -1,
      null,
    ]);
  });

  it('history keys carry the scope, the series key and both ends of the range', () => {
    const range = { from: 1, to: 2 };
    expect(historyQueryKey(parking, seriesRef, range)).toEqual([
      'timeseries',
      'history',
      parking,
      'ParkingStation~113~free~300',
      1,
      2,
    ]);
    expect(
      historyQueryKey(parking, { ...seriesRef, leaf: 'a.b' }, range)
    ).toEqual([
      'timeseries',
      'history',
      parking,
      'ParkingStation~113~free~300~a.b',
      1,
      2,
    ]);
    expect(historyQueryKey(parking, seriesRef, { from: 1, to: 3 })).not.toEqual(
      historyQueryKey(parking, seriesRef, range)
    );
    expect(historyQueryKey(sbb, seriesRef, range)).not.toEqual(
      historyQueryKey(parking, seriesRef, range)
    );
  });
});

describe('retryTimeseries', () => {
  it('retries a failure without a status or a 5xx once', () => {
    expect(retryTimeseries(0, new Error('x'))).toBe(true);
    expect(retryTimeseries(1, new Error('x'))).toBe(false);
    expect(
      retryTimeseries(
        0,
        new TimeseriesRequestError('request-failed', { status: 503 })
      )
    ).toBe(true);
  });

  it('never retries a 4xx or a quota refusal', () => {
    expect(
      retryTimeseries(
        0,
        new TimeseriesRequestError('request-failed', { status: 400 })
      )
    ).toBe(false);
    expect(retryTimeseries(0, new TimeseriesQuotaError('quota-exceeded'))).toBe(
      false
    );
  });
});

describe('useLatestRows', () => {
  it('reads a page and waits while there is no query', async () => {
    api.fetchLatest.mockResolvedValue({
      rows: [],
      offset: 0,
      limit: 200,
      hasMore: false,
    });
    const query = ref<{ scope: typeof parking } | undefined>(undefined);
    const result = inApp(() => useLatestRows(query));
    expect(result.fetchStatus.value).toBe('idle');
    expect(api.fetchLatest).not.toHaveBeenCalled();
    query.value = { scope: parking };
    await vi.waitFor(() => expect(result.data.value?.hasMore).toBe(false));
    expect(api.fetchLatest).toHaveBeenCalledWith(
      { scope: parking },
      expect.any(AbortSignal)
    );
  });
});

describe('useStationLatest', () => {
  it('waits for a station code and asks once it has one', async () => {
    api.fetchStationLatest.mockClear();
    api.fetchStationLatest.mockResolvedValue([]);
    const scode = ref('');
    const result = inApp(() => useStationLatest(sbb, scode));
    expect(result.fetchStatus.value).toBe('idle');
    expect(api.fetchStationLatest).not.toHaveBeenCalled();
    scode.value = '113';
    await vi.waitFor(() => expect(result.isSuccess.value).toBe(true));
    expect(api.fetchStationLatest).toHaveBeenCalledWith(
      sbb,
      '113',
      expect.any(AbortSignal)
    );
  });

  it('stays idle without a scope or a code', () => {
    api.fetchStationLatest.mockClear();
    const result = inApp(() => useStationLatest(undefined, '113'));
    expect(result.fetchStatus.value).toBe('idle');
    expect(api.fetchStationLatest).not.toHaveBeenCalled();
  });
});

describe('useHistoryPage', () => {
  it('keeps a quota error typed, without a retry', async () => {
    api.fetchHistoryPage.mockClear();
    api.fetchHistoryPage.mockImplementation(async () => {
      throw new TimeseriesQuotaError('range-too-long');
    });
    const result = inApp(() =>
      useHistoryPage(sbb, seriesRef, { from: 0, to: 6 * 86_400_000 })
    );
    await vi.waitFor(() => expect(result.isError.value).toBe(true));
    expect(result.error.value).toBeInstanceOf(TimeseriesQuotaError);
    expect(api.fetchHistoryPage).toHaveBeenCalledTimes(1);
    expect(api.fetchHistoryPage.mock.calls[0][0]).toBe(sbb);
  });
});
