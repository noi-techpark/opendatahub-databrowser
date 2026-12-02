// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query';
import { flushPromises } from '@vue/test-utils';
import { createApp, ref } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { historyBatchUrl, type SeriesOfStations } from '../timeseriesApi';
import type { TimeRange } from '../ranges';
import type { SeriesScope } from '../seriesScope';

const api = vi.hoisted(() => ({
  fetchHistoryBatch: vi.fn(),
  fetchStationsLatest: vi.fn(),
}));
vi.mock('../timeseriesApi', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../timeseriesApi')>()),
  ...api,
}));

import { createLimiter } from '../requestBatches';
import {
  planHistoryBatches,
  SERIES_BATCH,
  useBatchedHistories,
  type StationSeries,
} from './useBatchedSeries';

const scope = { stype: 'MeteoStation', fixed: { where: 'sorigin.eq.SIAG' } };
const range = { from: Date.UTC(2026, 10, 30), to: Date.UTC(2026, 11, 1) };

const series = (
  scode: string,
  tname = 'air-temperature',
  mperiod = 600
): StationSeries => ({
  key: `${scode}~${tname}~${mperiod}`,
  scope,
  ref: { stype: 'MeteoStation', scode, tname, mperiod },
});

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

// Each station's history is one point valued by its code
const answer = (
  ...[, , scodes]: [SeriesScope, SeriesOfStations, readonly string[], TimeRange]
) =>
  Promise.resolve(
    new Map(scodes.map((scode) => [scode, [{ t: 0, value: Number(scode) }]]))
  );

const asked = () =>
  api.fetchHistoryBatch.mock.calls.map(([, , scodes]) => scodes as string[]);

// Retries wait a timer turn even without delay
const settle = async () => {
  for (let i = 0; i < 3; i += 1) {
    await flushPromises();
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
};

const hundred = Array.from({ length: 100 }, (_, i) => series(`${i}`));

const loadHundred = async () => {
  const items = ref<StationSeries[]>([...hundred]);
  const states = inApp(() =>
    useBatchedHistories(items, range, createLimiter(4))
  );
  await settle();
  return { items, states };
};

beforeEach(() => {
  api.fetchHistoryBatch.mockReset();
  api.fetchHistoryBatch.mockImplementation(answer);
});

describe('planHistoryBatches', () => {
  it('asks the series of one data type and period of 99 stations in four requests', () => {
    const many = Array.from({ length: 99 }, (_, i) => series(`${i}MS`));
    const batches = planHistoryBatches(many, range);
    expect(batches.map((b) => b.codes.length)).toEqual([25, 25, 25, 24]);
    expect(batches.flatMap((b) => b.codes)).toEqual(
      many.map((s) => s.ref.scode)
    );
  });

  it('asks each data type and period apart', () => {
    const batches = planHistoryBatches(
      [
        series('1'),
        series('2', 'wind'),
        series('3'),
        series('4', 'air-temperature', 3600),
      ],
      range
    );
    expect(batches.map((b) => b.codes)).toEqual([['1', '3'], ['2'], ['4']]);
  });

  it('splits a request whose address would pass 6 KB', () => {
    const long = Array.from({ length: 25 }, (_, i) =>
      series(`${'x'.repeat(300)}${i}`)
    );
    const batches = planHistoryBatches(long, range);
    expect(batches.length).toBeGreaterThan(1);
    for (const batch of batches) {
      const url = historyBatchUrl(
        scope,
        { stype: 'MeteoStation', tname: 'air-temperature', mperiod: 600 },
        batch.codes,
        range
      );
      expect(url.length).toBeLessThanOrEqual(SERIES_BATCH.maxUrlLength);
    }
  });
});

describe('useBatchedHistories', () => {
  it('loads 100 series in four requests, each series reading its own', async () => {
    const { states } = await loadHundred();
    expect(asked().map((codes) => codes.length)).toEqual([25, 25, 25, 25]);
    expect(states.value.get(hundred[42]!.key)).toMatchObject({
      isPending: false,
      error: null,
      data: [{ t: 0, value: 42 }],
    });
  });

  it('asks nothing again when one of 100 series is removed', async () => {
    const { items, states } = await loadHundred();
    api.fetchHistoryBatch.mockClear();
    items.value = items.value.filter((s) => s.ref.scode !== '30');
    await flushPromises();
    expect(asked()).toEqual([]);
    expect(states.value.size).toBe(99);
    expect(states.value.get(hundred[31]!.key)?.data).toEqual([
      { t: 0, value: 31 },
    ]);
  });

  it('asks nothing again when a series moves to another place on the page', async () => {
    const { items, states } = await loadHundred();
    api.fetchHistoryBatch.mockClear();
    const [first, ...rest] = items.value;
    items.value = [...rest, first!];
    await flushPromises();
    expect(asked()).toEqual([]);
    expect(states.value.get(first!.key)?.data).toEqual([{ t: 0, value: 0 }]);
  });

  it('asks only for an added series', async () => {
    const { items, states } = await loadHundred();
    api.fetchHistoryBatch.mockClear();
    items.value = [...items.value, series('100')];
    await flushPromises();
    expect(asked()).toEqual([['100']]);
    expect(states.value.get(series('100').key)?.data).toEqual([
      { t: 0, value: 100 },
    ]);
  });

  it('keeps a request in flight when series join while it loads', async () => {
    const items = ref<StationSeries[]>(hundred.slice(0, 25));
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    api.fetchHistoryBatch.mockImplementation(async (...args) => {
      await gate;
      return answer(...(args as Parameters<typeof answer>));
    });
    const states = inApp(() =>
      useBatchedHistories(items, range, createLimiter(4))
    );
    await flushPromises();
    items.value = [...hundred.slice(0, 50)];
    await flushPromises();
    release();
    await flushPromises();
    expect(asked().map((codes) => codes[0])).toEqual(['0', '25']);
    expect(states.value.get(hundred[0]!.key)?.data).toEqual([
      { t: 0, value: 0 },
    ]);
  });

  it('gives the series of a failed request one retry, which asks it once', async () => {
    api.fetchHistoryBatch.mockImplementation(async (...args) => {
      const [, , scodes] = args as Parameters<typeof answer>;
      if (scodes.includes('30')) throw new Error('down');
      return answer(...(args as Parameters<typeof answer>));
    });
    const { states } = await loadHundred();
    const failed = [...states.value.values()].filter((s) => s.error != null);
    expect(failed).toHaveLength(25);
    expect(new Set(failed.map((s) => s.retry?.id)).size).toBe(1);

    api.fetchHistoryBatch.mockClear();
    api.fetchHistoryBatch.mockImplementation(answer);
    failed[0]!.retry!.run();
    await settle();
    expect(asked()).toHaveLength(1);
    expect(states.value.get(hundred[30]!.key)).toMatchObject({
      error: null,
      data: [{ t: 0, value: 30 }],
    });
  });
});
