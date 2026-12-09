// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { ChartPanel } from './chartsUrlState';
import {
  addPanel,
  moveSeries,
  placeSeries,
  PlacedSeries,
  removePanel,
  removeSeries,
  setHidden,
  setShowGaps,
  shiftPanel,
} from './placement';

const num = (key: string, unit: string): PlacedSeries => ({
  key,
  catalogDataset: 'parking-stations.sbb.timeseries',
  kind: 'number',
  unit,
});
const text = (key: string): PlacedSeries => ({
  key,
  catalogDataset: 'parking-stations.sbb.timeseries',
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

  it('bands text added with numbers into the chart of those numbers', () => {
    const [state, count] = [k('state'), k('count')];
    expect(placeSeries([], [text(state), num(count, 'bikes')], unitOf)).toEqual(
      [{ id: 'a', keys: [count, state] }]
    );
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

  it('places every series asked, however many: one chart per unit', () => {
    const many = [
      ...Array.from({ length: 99 }, (_, i) => num(k(`t${i}`), '°C')),
      ...Array.from({ length: 30 }, (_, i) => num(k(`w${i}`), 'm/s')),
    ];
    const panels = placeSeries([], many, () => undefined);
    expect(panels.map((p) => p.keys.length)).toEqual([99, 30]);
  });

  it('puts all the series into one new chart with new, whatever their units', () => {
    const many = Array.from({ length: 99 }, (_, i) =>
      i % 2 ? num(k(`t${i}`), '°C') : num(k(`w${i}`), 'm/s')
    );
    const panels = placeSeries([{ id: 'a', keys: [occ] }], many, unitOf, 'new');
    expect(panels.map((p) => [p.id, p.keys.length])).toEqual([
      ['a', 1],
      ['b', 99],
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

  it('keeps the other hidden series hidden when one is removed or moved', () => {
    const hiding: ChartPanel[] = [
      { id: 'a', keys: ['occ', 'free', 'level'], hidden: ['occ', 'level'] },
    ];
    expect(removeSeries(hiding, 'occ')).toEqual([
      { id: 'a', keys: ['free', 'level'], hidden: ['level'] },
    ]);
    expect(removeSeries(removeSeries(hiding, 'occ'), 'level')).toEqual([
      { id: 'a', keys: ['free'] },
    ]);
    expect(moveSeries(hiding, 'level', 'new')).toEqual([
      { id: 'a', keys: ['occ', 'free'], hidden: ['occ'] },
      { id: 'b', keys: ['level'] },
    ]);
  });

  it('hides in one chart only the series it holds', () => {
    expect(setHidden(panels, 'a', ['free', 'level'])).toEqual([
      { id: 'a', keys: ['occ', 'free'], hidden: ['free'] },
      panels[1],
    ]);
    expect(setHidden(setHidden(panels, 'a', ['free']), 'a', [])).toEqual(
      panels
    );
  });

  it('shows the gaps of one chart and keeps them shown as its series change', () => {
    const shown = setShowGaps(panels, 'a', true);
    expect(shown).toEqual([{ ...panels[0], showGaps: true }, panels[1]]);
    expect(setHidden(shown, 'a', ['free'])[0]).toEqual({
      id: 'a',
      keys: ['occ', 'free'],
      hidden: ['free'],
      showGaps: true,
    });
    expect(removeSeries(shown, 'occ')[0]).toEqual({
      id: 'a',
      keys: ['free'],
      showGaps: true,
    });
    expect(setShowGaps(shown, 'a', false)).toEqual(panels);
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

  it('moves a series into a chart of any size', () => {
    const big: ChartPanel[] = [
      { id: 'a', keys: ['x'] },
      { id: 'b', keys: Array.from({ length: 120 }, (_, i) => `k${i}`) },
    ];
    expect(moveSeries(big, 'x', 'b')[1].keys).toHaveLength(121);
  });

  it('adds, removes and shifts charts', () => {
    expect(addPanel(panels).at(-1)).toEqual({ id: 'c', keys: [] });
    expect(removePanel(panels, 'a')).toEqual([panels[1]]);
    expect(shiftPanel(panels, 'b', -1)).toEqual([panels[1], panels[0]]);
    expect(shiftPanel(panels, 'a', -1)).toEqual(panels);
  });
});
