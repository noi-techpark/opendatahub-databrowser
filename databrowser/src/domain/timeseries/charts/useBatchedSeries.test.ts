// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { historyBatchUrl } from '../timeseriesApi';
import {
  planHistoryBatches,
  SERIES_BATCH,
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

describe('planHistoryBatches', () => {
  it('asks the series of one data type and period of 99 stations in four requests', () => {
    const many = Array.from({ length: 99 }, (_, i) => series(`${i}MS`));
    const batches = planHistoryBatches(many, range);
    expect(batches.map((b) => b.members.length)).toEqual([25, 25, 25, 24]);
    expect(batches.flatMap((b) => b.members)).toEqual(many);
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
    expect(batches.map((b) => b.members.map((s) => s.ref.scode))).toEqual([
      ['1', '3'],
      ['2'],
      ['4'],
    ]);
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
        batch.members.map((s) => s.ref.scode),
        range
      );
      expect(url.length).toBeLessThanOrEqual(SERIES_BATCH.maxUrlLength);
    }
  });
});
