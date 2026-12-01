// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { destinationsOf, groupCheck, unitShares } from './selection';
import { useSeriesSelection } from './useSeriesSelection';
import { pickables, row } from './__fixtures__/series';

const [temp, no2, text, homeless, textWithUnit] = pickables([
  row({ stype: 'MeteoStation', scode: 'M1' }),
  row({
    stype: 'EnvironmentStation',
    scode: 'E1',
    sorigin: 'APPABZ',
    tname: 'NO2',
    tunit: 'µg/m³',
    mvalue: 32.8,
  }),
  row({
    stype: 'MeteoStation',
    scode: 'M2',
    tname: 'state',
    tunit: '',
    mvalue: 'ok',
  }),
  row({ stype: 'MeteoStation', scode: 'M3', sorigin: 'EURAC' }),
  row({
    stype: 'MeteoStation',
    scode: 'M4',
    tname: 'condition',
    tunit: 'code',
    mvalue: 'sunny',
  }),
]);

describe('groupCheck', () => {
  it('is all, some or none of the keys', () => {
    const selected = new Set(['a', 'b']);
    expect(groupCheck(['a', 'b'], selected)).toBe('all');
    expect(groupCheck(['a', 'c'], selected)).toBe('some');
    expect(groupCheck(['c'], selected)).toBe('none');
    expect(groupCheck([], selected)).toBe('none');
  });
});

describe('unitShares', () => {
  it('splits the selection by unit, text apart from numbers', () => {
    expect(
      unitShares([temp, no2, text, temp]).map((s) => [
        s.kind,
        s.unit,
        s.series.length,
      ])
    ).toEqual([
      ['number', '°C', 2],
      ['number', 'µg/m³', 1],
      ['string', '', 1],
    ]);
  });

  it('keeps every text series in one share, whatever its unit', () => {
    expect(
      unitShares([text, textWithUnit]).map((s) => [s.id, s.series.length])
    ).toEqual([['string', 2]]);
  });
});

describe('destinationsOf', () => {
  const placed = [temp.placed!, no2.placed!];

  it('sends each unit to the chart that shows it, or opens one per unit', () => {
    const onChart =
      'weather.siag.timeseries@MeteoStation~M9~air-temperature~600';
    const unitOf = (key: string) => (key === onChart ? '°C' : undefined);
    expect([
      ...destinationsOf(
        [{ id: 'a', keys: [onChart] }],
        placed,
        unitOf,
        'auto'
      ).values(),
    ]).toEqual([
      { kind: 'chart', index: 0, opened: false },
      { kind: 'chart', index: 1, opened: true },
    ]);
  });

  it('follows the chosen target', () => {
    expect([
      ...destinationsOf(
        [{ id: 'a', keys: [] }],
        placed,
        () => undefined,
        'new'
      ).values(),
    ]).toEqual([
      { kind: 'chart', index: 1, opened: true },
      { kind: 'chart', index: 1, opened: true },
    ]);
  });

  it('sends any number of series, and says which are on a chart already', () => {
    const full = Array.from({ length: 16 }, (_, i) => `k${i}`);
    const panels = [
      { id: 'a', keys: [...full.slice(0, 8), temp.key] },
      { id: 'b', keys: full.slice(8) },
    ];
    expect([
      ...destinationsOf(panels, placed, () => undefined, 'auto').values(),
    ]).toEqual([{ kind: 'shown' }, { kind: 'chart', index: 2, opened: true }]);
  });
});

describe('useSeriesSelection', () => {
  it('keeps ticks in order, refuses what cannot be placed, and empties on take', () => {
    const selection = useSeriesSelection();
    selection.setMany([temp, homeless, no2], true);
    expect(selection.series.value.map((s) => s.key)).toEqual([
      temp.key,
      no2.key,
    ]);
    selection.toggle(temp, false);
    expect([...selection.keys.value]).toEqual([no2.key]);
    selection.toggle(text, true);
    expect(selection.take()).toEqual([no2.placed, text.placed]);
    expect(selection.series.value).toEqual([]);
  });

  it('removes one and clears all', () => {
    const selection = useSeriesSelection();
    selection.setMany([temp, no2], true);
    selection.remove(temp.key);
    expect([...selection.keys.value]).toEqual([no2.key]);
    selection.clear();
    expect(selection.keys.value.size).toBe(0);
  });
});
