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
  useLatestRows,
  useSeriesHistory,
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

const seriesRef = {
  stype: 'ParkingStation',
  scode: '113',
  tname: 'free',
  mperiod: 300,
};

describe('query keys', () => {
  it('latest keys carry the type, filters, where, offset and limit', () => {
    expect(latestQueryKey({ stype: 'X' })).toEqual([
      'timeseries',
      'latest',
      'X',
      {},
      null,
      0,
      null,
    ]);
    expect(
      latestQueryKey({
        stype: 'X',
        filters: { q: 'a' },
        where: 'sactive.eq.true',
        offset: 200,
        limit: -1,
      })
    ).toEqual([
      'timeseries',
      'latest',
      'X',
      { q: 'a' },
      'sactive.eq.true',
      200,
      -1,
    ]);
  });

  it('history keys carry the series key and both ends of the range', () => {
    const range = { from: 1, to: 2 };
    expect(historyQueryKey(seriesRef, range)).toEqual([
      'timeseries',
      'history',
      'ParkingStation~113~free~300',
      1,
      2,
    ]);
    expect(historyQueryKey({ ...seriesRef, leaf: 'a.b' }, range)).toEqual([
      'timeseries',
      'history',
      'ParkingStation~113~free~300~a.b',
      1,
      2,
    ]);
    expect(historyQueryKey(seriesRef, { from: 1, to: 3 })).not.toEqual(
      historyQueryKey(seriesRef, range)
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
    const query = ref<{ stype: string } | undefined>(undefined);
    const result = inApp(() => useLatestRows(query));
    expect(result.fetchStatus.value).toBe('idle');
    expect(api.fetchLatest).not.toHaveBeenCalled();
    query.value = { stype: 'ParkingStation' };
    await vi.waitFor(() => expect(result.data.value?.hasMore).toBe(false));
    expect(api.fetchLatest).toHaveBeenCalledWith(
      { stype: 'ParkingStation' },
      expect.any(AbortSignal)
    );
  });
});

describe('useStationLatest', () => {
  it('waits for a station code and asks once it has one', async () => {
    api.fetchStationLatest.mockClear();
    api.fetchStationLatest.mockResolvedValue([]);
    const scode = ref('');
    const result = inApp(() => useStationLatest('ParkingStation', scode));
    expect(result.fetchStatus.value).toBe('idle');
    expect(api.fetchStationLatest).not.toHaveBeenCalled();
    scode.value = '113';
    await vi.waitFor(() => expect(result.isSuccess.value).toBe(true));
    expect(api.fetchStationLatest).toHaveBeenCalledWith(
      'ParkingStation',
      '113',
      expect.any(AbortSignal)
    );
  });

  it('stays idle without a data type or a code', () => {
    api.fetchStationLatest.mockClear();
    const result = inApp(() => useStationLatest('', undefined));
    expect(result.fetchStatus.value).toBe('idle');
    expect(api.fetchStationLatest).not.toHaveBeenCalled();
  });
});

describe('useSeriesHistory', () => {
  it('keeps a quota error typed, without a retry', async () => {
    api.fetchHistory.mockClear();
    api.fetchHistory.mockImplementation(async () => {
      throw new TimeseriesQuotaError('range-too-long');
    });
    const result = inApp(() =>
      useSeriesHistory(seriesRef, { from: 0, to: 6 * 86_400_000 })
    );
    await vi.waitFor(() => expect(result.isError.value).toBe(true));
    expect(result.error.value).toBeInstanceOf(TimeseriesQuotaError);
    expect(api.fetchHistory).toHaveBeenCalledTimes(1);
  });
});
