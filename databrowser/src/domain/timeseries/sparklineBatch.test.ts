// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SeriesScope } from './seriesScope';
import { createSparklineBatcher } from './sparklineBatch';
import { Sparkline } from './timeseriesApi';

const all = (stype: string): SeriesScope => ({ stype, fixed: {} });

const day = { from: 0, to: 86_400_000 };
const line = (value: number, period = 600): Sparkline => ({
  period,
  points: [{ t: 1, value }],
});

const fetchMany = vi.fn(
  async (
    _scope: SeriesScope,
    _tname: string,
    _range: unknown,
    scodes: readonly string[]
  ) => new Map(scodes.map((scode, i) => [scode, i === 1 ? null : line(i)]))
);

const limits = { maxStations: 4, smallBatch: 2 };

beforeEach(() => {
  vi.useFakeTimers();
  fetchMany.mockClear();
});

afterEach(() => {
  vi.useRealTimers();
});

const codes = (n: number) => Array.from({ length: n }, (_, i) => `s${i}`);

describe('createSparklineBatcher', () => {
  it('asks in small batches for a data type it has not seen yet', async () => {
    const load = createSparklineBatcher(fetchMany, 150, limits);
    const lines = Promise.all(
      codes(3).map((scode) =>
        load(all('ParkingStation'), scode, 'occupied', day)
      )
    );
    await vi.advanceTimersByTimeAsync(150);
    expect(fetchMany.mock.calls.map((c) => c[3])).toEqual([
      ['s0', 's1'],
      ['s2'],
    ]);
    expect(await lines).toEqual([line(0), null, line(0)]);
  });

  it('asks in large batches once the data type has values every 5 minutes or more', async () => {
    const load = createSparklineBatcher(fetchMany, 150, limits);
    void load(all('ParkingStation'), 'a', 'occupied', day);
    await vi.advanceTimersByTimeAsync(150);
    fetchMany.mockClear();
    codes(5).forEach((scode) =>
      load(all('ParkingStation'), scode, 'occupied', day)
    );
    await vi.advanceTimersByTimeAsync(150);
    expect(fetchMany.mock.calls.map((c) => c[3])).toEqual([
      ['s0', 's1', 's2', 's3'],
      ['s4'],
    ]);
  });

  it('keeps small batches for a faster data type', async () => {
    const fast = vi.fn(
      async (
        _s: SeriesScope,
        _t: string,
        _r: unknown,
        scodes: readonly string[]
      ) => new Map(scodes.map((scode) => [scode, line(1, 60)]))
    );
    const load = createSparklineBatcher(fast, 150, limits);
    void load(all('EChargingStation'), 'a', 'number-available', day);
    await vi.advanceTimersByTimeAsync(150);
    codes(3).forEach((s) =>
      load(all('EChargingStation'), s, 'number-available', day)
    );
    await vi.advanceTimersByTimeAsync(150);
    expect(fast.mock.calls.slice(1).map((c) => c[3])).toEqual([
      ['s0', 's1'],
      ['s2'],
    ]);
  });

  it('asks again for rows that come later, and per data type', async () => {
    const load = createSparklineBatcher(fetchMany, 150, limits);
    void load(all('ParkingStation'), '105', 'occupied', day);
    void load(all('EChargingStation'), 'E1', 'number-available', day);
    await vi.advanceTimersByTimeAsync(150);
    void load(all('ParkingStation'), '108', 'occupied', day);
    await vi.advanceTimersByTimeAsync(150);
    expect(fetchMany.mock.calls.map((c) => [c[0].stype, c[3]])).toEqual([
      ['ParkingStation', ['105']],
      ['EChargingStation', ['E1']],
      ['ParkingStation', ['108']],
    ]);
  });

  it('asks per scope, so two origins of one station type batch apart', async () => {
    const load = createSparklineBatcher(fetchMany, 150, limits);
    const sbb = { stype: 'ParkingStation', fixed: { where: 'sorigin.eq.SBB' } };
    void load(all('ParkingStation'), '105', 'occupied', day);
    void load(sbb, '9', 'occupied', day);
    await vi.advanceTimersByTimeAsync(150);
    expect(fetchMany.mock.calls.map((c) => [c[0], c[3]])).toEqual([
      [all('ParkingStation'), ['105']],
      [sbb, ['9']],
    ]);
  });

  it('cancels a request once every cell waiting for it is gone', async () => {
    let requestSignal: AbortSignal | undefined;
    const slow = vi.fn(
      (
        _s: SeriesScope,
        _t: string,
        _r: unknown,
        _scodes: readonly string[],
        signal?: AbortSignal
      ) => {
        requestSignal = signal;
        return new Promise<Map<string, Sparkline | null>>(() => undefined);
      }
    );
    const load = createSparklineBatcher(slow, 150, limits);
    const cells = [new AbortController(), new AbortController()];
    const results = cells.map((c, i) =>
      load(all('X'), `s${i}`, 't', day, c.signal).catch((e: Error) => e.name)
    );
    await vi.advanceTimersByTimeAsync(150);
    cells[0].abort();
    expect(requestSignal?.aborted).toBe(false);
    cells[1].abort();
    expect(requestSignal?.aborted).toBe(true);
    expect(await Promise.all(results)).toEqual(['AbortError', 'AbortError']);
  });

  it('asks nothing for a cell that is gone before its batch leaves', async () => {
    const load = createSparklineBatcher(fetchMany, 150, limits);
    const cell = new AbortController();
    const result = load(all('X'), 's0', 't', day, cell.signal).catch(
      (e: Error) => e.name
    );
    cell.abort();
    await vi.advanceTimersByTimeAsync(150);
    expect(fetchMany).not.toHaveBeenCalled();
    await expect(result).resolves.toBe('AbortError');
  });

  it('fails only the stations of a failed part', async () => {
    const load = createSparklineBatcher(
      async (scope, tname, range, scodes) => {
        if (scodes.includes('c')) throw new Error('down');
        return fetchMany(scope, tname, range, scodes);
      },
      150,
      limits
    );
    const results = ['a', 'b', 'c'].map((scode) =>
      load(all('X'), scode, 't', day).then(
        (v) => (v == null ? 'none' : 'line'),
        () => 'failed'
      )
    );
    await vi.advanceTimersByTimeAsync(150);
    expect(await Promise.all(results)).toEqual(['line', 'none', 'failed']);
  });
});
