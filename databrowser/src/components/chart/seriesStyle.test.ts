// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import {
  bandTint,
  chartTokenOrder,
  DASH,
  seriesStyle,
  STYLE_COUNT,
} from './seriesStyle';

describe('seriesStyle', () => {
  it('uses every chart token once per round, solid then dashed', () => {
    expect([...chartTokenOrder].sort()).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    const first = chartTokenOrder.map((_, i) => seriesStyle(i));
    expect(first.map((s) => s.token)).toEqual([...chartTokenOrder]);
    expect(first.every((s) => s.dash === undefined)).toBe(true);
    expect(seriesStyle(chartTokenOrder.length).dash).toBe(DASH);
  });

  it('names the classes of its token', () => {
    expect(seriesStyle(0)).toMatchObject({
      token: 3,
      stroke: 'stroke-chart-3',
      fill: 'fill-chart-3',
    });
  });

  it('starts over after one round of every style', () => {
    expect(seriesStyle(STYLE_COUNT)).toEqual(seriesStyle(0));
  });
});

describe('bandTint', () => {
  it('cycles through the eight band tokens', () => {
    expect(bandTint(0).fill).toBe('fill-band-1');
    expect(bandTint(8)).toEqual(bandTint(0));
  });
});
