// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it, vi } from 'vitest';
import { seriesInfo } from '../seriesInfo';
import {
  panelViews,
  type ChartsModel,
  type SeriesHistory,
} from './chartsPanels';

const keys = Array.from({ length: 30 }, (_, i) => `s${i}`);

const model = (historyOf: Map<string, SeriesHistory>): ChartsModel => ({
  panels: [{ id: 'a', keys }],
  styleOf: new Map(keys.map((key, i) => [key, i])),
  infos: new Map(
    keys.map((key) => [
      key,
      seriesInfo({ stype: 'S', scode: key, tname: 'free', mperiod: 300 }),
    ])
  ),
  homeless: new Set(),
  historyOf,
  catalogDatasetOf: () => 'd',
  errorText: () => 'failed',
});

describe('panelViews', () => {
  it('asks each failed request again once, however many of its series failed', () => {
    const first = { id: 'first', isFetching: false, run: vi.fn() };
    const second = { id: 'second', isFetching: true, run: vi.fn() };
    const historyOf = new Map(
      keys.map((key, i): [string, SeriesHistory] => [
        key,
        {
          isPending: false,
          error: new Error('down'),
          // Each series gets its own copy, as each state is built anew
          retry: { ...(i < 25 ? first : second) },
        },
      ])
    );
    const [view] = panelViews(model(historyOf));
    view!.retry!();
    expect(first.run).toHaveBeenCalledTimes(1);
    expect(second.run).toHaveBeenCalledTimes(1);
    expect(view!.retrying).toBe(true);
  });
});
