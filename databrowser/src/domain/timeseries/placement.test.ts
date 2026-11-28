// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { ChartPanel, MAX_PER_PANEL, MAX_SERIES } from './chartsUrlState';
import {
  addPanel,
  moveSeries,
  placeSeries,
  PlacedSeries,
  removePanel,
  removeSeries,
  shiftPanel,
} from './placement';

const num = (key: string, unit: string): PlacedSeries => ({
  key,
  distribution: 'parking-stations.sbb.timeseries',
  kind: 'number',
  unit,
});
const text = (key: string): PlacedSeries => ({
  key,
  distribution: 'parking-stations.sbb.timeseries',
  kind: 'string',
  unit: '',
});

// Series keys of two stations; the tests name them by their data type
const k = (tname: string, scode = '103') =>
  `ParkingStation~${scode}~${tname}~300`;
const occ = k('occ');
const free = k('free');
const units: Record<string, string> = { [occ]: '%', [free]: 'spaces' };
const unitOf = (key: string) => units[key];

describe('placeSeries', () => {
  it('opens one chart per unit on an empty page', () => {
    const [a, b, c] = [k('a'), k('b'), k('c')];
    expect(
      placeSeries([], [num(a, '%'), num(b, 'spaces'), num(c, '%')], unitOf)
    ).toEqual([
      { id: 'a', keys: [a, c] },
      { id: 'b', keys: [b] },
    ]);
  });

  it('adds a number to the chart that already shows its unit', () => {
    const panels: ChartPanel[] = [
      { id: 'a', keys: [free] },
      { id: 'b', keys: [occ] },
    ];
    expect(placeSeries(panels, [num(k('x'), '%')], unitOf)).toEqual([
      { id: 'a', keys: [free] },
      { id: 'b', keys: [occ, k('x')] },
    ]);
  });

  it('adds text to the last chart', () => {
    const panels: ChartPanel[] = [
      { id: 'a', keys: [free] },
      { id: 'b', keys: [occ] },
    ];
    expect(placeSeries(panels, [text(k('level', '200'))], unitOf)).toEqual([
      { id: 'a', keys: [free] },
      { id: 'b', keys: [occ, k('level', '200')] },
    ]);
    expect(placeSeries([], [text(k('level'))], unitOf)).toEqual([
      { id: 'a', keys: [k('level')] },
    ]);
  });

  it('fills the first empty chart before it opens one', () => {
    const panels: ChartPanel[] = [
      { id: 'a', keys: [occ] },
      { id: 'b', keys: [] },
    ];
    expect(placeSeries(panels, [num(k('x'), 'kW')], unitOf)).toEqual([
      { id: 'a', keys: [occ] },
      { id: 'b', keys: [k('x')] },
    ]);
  });

  it('keeps a key that is shown already where it is', () => {
    const panels: ChartPanel[] = [{ id: 'a', keys: [occ] }];
    expect(placeSeries(panels, [num(occ, '%')], unitOf)).toEqual(panels);
  });

  it('adds into a chart that is chosen, or into a new one', () => {
    const panels: ChartPanel[] = [
      { id: 'a', keys: [occ] },
      { id: 'b', keys: [free] },
    ];
    expect(
      placeSeries(panels, [num(k('x'), '%')], unitOf, { panel: 'b' })[1]
    ).toEqual({ id: 'b', keys: [free, k('x')] });
    expect(
      placeSeries(panels, [num(k('x'), '%'), text(k('y'))], unitOf, 'new')
    ).toEqual([...panels, { id: 'c', keys: [k('x'), k('y')] }]);
  });

  it('opens another chart when one is full, and stops at the page limit', () => {
    const many = Array.from({ length: 20 }, (_, i) => num(k(`k${i}`), '%'));
    const panels = placeSeries([], many, unitOf);
    expect(panels.map((p) => p.keys.length)).toEqual([
      MAX_PER_PANEL,
      MAX_SERIES - MAX_PER_PANEL,
    ]);
  });
});

describe('panel operations', () => {
  const panels: ChartPanel[] = [
    { id: 'a', keys: ['occ', 'free'] },
    { id: 'b', keys: ['level'] },
  ];

  it('removes a series and keeps its chart', () => {
    expect(removeSeries(panels, 'level')).toEqual([
      panels[0],
      { id: 'b', keys: [] },
    ]);
  });

  it('moves a series to another chart or to a new one', () => {
    expect(moveSeries(panels, 'free', 'b')).toEqual([
      { id: 'a', keys: ['occ'] },
      { id: 'b', keys: ['level', 'free'] },
    ]);
    expect(moveSeries(panels, 'free', 'new')).toEqual([
      { id: 'a', keys: ['occ'] },
      panels[1],
      { id: 'c', keys: ['free'] },
    ]);
    expect(moveSeries(panels, 'free', 'z')).toEqual(panels);
  });

  it('adds, removes and shifts charts', () => {
    expect(addPanel(panels).at(-1)).toEqual({ id: 'c', keys: [] });
    expect(removePanel(panels, 'a')).toEqual([panels[1]]);
    expect(shiftPanel(panels, 'b', -1)).toEqual([panels[1], panels[0]]);
    expect(shiftPanel(panels, 'a', -1)).toEqual(panels);
  });
});
