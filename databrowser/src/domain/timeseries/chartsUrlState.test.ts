// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import {
  ChartsState,
  decodeChartsState,
  decodeLeaves,
  encodeChartsState,
  encodeLeaves,
  nextPanelId,
  ownsChartsStateKey,
} from './chartsUrlState';
import { seriesKey } from './seriesKey';

const key = (tname: string, scode = '103', extra: object = {}) =>
  seriesKey({ stype: 'ParkingStation', scode, tname, mperiod: 300, ...extra });

const toUrl = (params: Record<string, string | string[]>) => {
  const search = new URLSearchParams();
  for (const [name, value] of Object.entries(params)) {
    for (const v of Array.isArray(value) ? value : [value])
      search.append(name, v);
  }
  return search.toString();
};

// What the router hands back for an address
const fromUrl = (query: string) => {
  const params: Record<string, string | string[]> = {};
  for (const [name, value] of new URLSearchParams(query)) {
    const hit = params[name];
    params[name] =
      hit == null ? value : Array.isArray(hit) ? [...hit, value] : [hit, value];
  }
  return params;
};

const roundTrip = (state: ChartsState) =>
  decodeChartsState(fromUrl(toUrl(encodeChartsState(state))));

describe('charts state', () => {
  it('writes the version, the panels in order, the range and the cursor', () => {
    expect(
      encodeChartsState({
        panels: [
          { id: 'a', keys: [key('free'), key('occupied')] },
          { id: 'b', keys: [] },
        ],
        range: { kind: 'preset', id: '3d' },
        cursor: 1764158400000,
      })
    ).toEqual({
      v: '2',
      p: [
        'a:ParkingStation~103~free~300,ParkingStation~103~occupied~300',
        'b:',
      ],
      t: '3d',
      x: '1764158400000',
    });
  });

  it('omits the range and the cursor when there are none', () => {
    expect(encodeChartsState({ panels: [] })).toEqual({ v: '2', p: [] });
  });

  it('round-trips panels, empty panels, range and cursor through an address', () => {
    const state: ChartsState = {
      panels: [
        { id: 'a', keys: [key('free'), key('occupied', 'SBB:03413')] },
        { id: 'b', keys: [] },
        { id: 'c', keys: [key('plugs', 'EC1', { leaf: 'plugs.1.status' })] },
      ],
      range: {
        kind: 'custom',
        from: Date.UTC(2026, 10, 25, 10),
        to: Date.UTC(2026, 10, 26, 10, 30),
      },
      cursor: 1764158400000,
    };
    expect(roundTrip(state)).toEqual(state);
  });

  it('round-trips names with spaces, %, /, :, ~, comma and non-ASCII', () => {
    const odd = key('name with space % / : ~ , ünï', 'a~b,c/d:e', {
      leaf: 'hourly.2.value',
    });
    const state: ChartsState = {
      panels: [{ id: 'a', keys: [odd, key('free')] }],
    };
    const decoded = roundTrip(state);
    expect(decoded).toEqual(state);
    expect(toUrl(encodeChartsState(state))).not.toMatch(/~~|,,/);
  });

  it('opens a link without a version as version 1', () => {
    expect(decodeChartsState({ p: [`a:${key('free')}`], t: '24h' })).toEqual({
      panels: [{ id: 'a', keys: [key('free')] }],
      range: { kind: 'preset', id: '24h' },
    });
  });

  it('opens an unknown version as an empty page', () => {
    expect(decodeChartsState({ v: '3', p: [`a:${key('free')}`] })).toEqual({
      panels: [],
    });
  });

  it('drops what it cannot read and never throws', () => {
    expect(
      decodeChartsState({
        v: '1',
        p: [
          'a:nonsense,' + key('free') + ',x~y~z',
          ':ParkingStation~1~t~60',
          'bad id:' + key('x'),
        ],
        t: 'forever',
        x: 'noon',
      })
    ).toEqual({ panels: [{ id: 'a', keys: [key('free')] }] });
    expect(decodeChartsState({})).toEqual({ panels: [] });
    expect(decodeChartsState({ p: [null, undefined] })).toEqual({ panels: [] });
  });

  it('keeps a series in one chart only and gives a repeated chart id a new one', () => {
    const decoded = decodeChartsState({
      p: [`a:${key('free')}`, `a:${key('free')},${key('occupied')}`, 'c:'],
    });
    expect(decoded.panels).toEqual([
      { id: 'a', keys: [key('free')] },
      { id: 'b', keys: [key('occupied')] },
      { id: 'c', keys: [] },
    ]);
  });

  it('reads a chart written without an id', () => {
    expect(decodeChartsState({ p: [key('free')] }).panels).toEqual([
      { id: 'a', keys: [key('free')] },
    ]);
  });

  it('writes the stations of one data type next to each other as one run', () => {
    const catalogDatasetId = 'weather.siag.timeseries';
    const at = (scode: string, tname = 'air-temperature') =>
      `${catalogDatasetId}@${seriesKey({ stype: 'MeteoStation', scode, tname, mperiod: 600 })}`;
    const keys = [at('83200MS'), at('a!b,c~d'), at('9'), at('9', 'wind')];
    expect(encodeChartsState({ panels: [{ id: 'a', keys }] }).p).toEqual([
      `a:${catalogDatasetId}@MeteoStation~83200MS!a%21b%2Cc%7Ed!9~air-temperature~600,${catalogDatasetId}@MeteoStation~9~wind~600`,
    ]);
    expect(roundTrip({ panels: [{ id: 'a', keys }] }).panels[0].keys).toEqual(
      keys
    );
  });

  it('keeps an address of hundreds of series short, and every one of them', () => {
    const stations = (count: number) =>
      Array.from(
        { length: count },
        (_, i) =>
          `weather.siag.timeseries@${seriesKey({
            stype: 'MeteoStation',
            scode: `${String(i).padStart(5, '0')}MS`,
            tname: 'air-temperature',
            mperiod: 600,
          })}`
      );
    for (const [count, under] of [
      [100, 1600],
      [300, 4000],
    ] as const) {
      const state: ChartsState = {
        panels: [{ id: 'a', keys: stations(count) }],
      };
      const url = toUrl(encodeChartsState(state));
      expect(url.length).toBeLessThan(under);
      expect(decodeChartsState(fromUrl(url))).toEqual(state);
    }
  });

  it('opens a version 1 link, which lists every key, unchanged', () => {
    const keys = [
      `weather.siag.timeseries@${key('free')}`,
      key('occupied', 'a!b'),
    ];
    expect(
      decodeChartsState(
        fromUrl(`v=1&p=${encodeURIComponent(`a:${keys.join(',')}`)}`)
      ).panels
    ).toEqual([{ id: 'a', keys }]);
  });

  it('holds as many series and charts as it is given', () => {
    const many = Array.from({ length: 400 }, (_, i) => key(`t${i}`));
    const lines = [
      `a:${many.join(',')}`,
      ...Array.from({ length: 50 }, (_, i) => `c${i}:`),
    ];
    const decoded = decodeChartsState({ v: '1', p: lines });
    expect(decoded.panels[0].keys).toHaveLength(400);
    expect(decoded.panels).toHaveLength(51);
  });

  it('gives a repeated id the next free one even when it is taken further on', () => {
    const decoded = decodeChartsState({
      p: ['a:', 'a:', 'b:', 'a:', 'c:'],
    });
    expect(decoded.panels.map((p) => p.id)).toEqual(['a', 'b', 'c', 'd', 'e']);
  });

  it('reads a cursor that is an integer only', () => {
    expect(decodeChartsState({ x: '1764158400000' }).cursor).toBe(
      1764158400000
    );
    expect(decodeChartsState({ x: '-5' }).cursor).toBe(-5);
    for (const x of [
      '1e3',
      '1.5',
      '0x10',
      ' 5',
      '+5',
      '',
      '1e21',
      '99999999999999999999',
      '8640000000000001',
    ]) {
      expect(decodeChartsState({ x }).cursor).toBeUndefined();
    }
  });

  it('writes no cursor that would not read back', () => {
    for (const cursor of [Number.NaN, Infinity, 1e21]) {
      expect(encodeChartsState({ panels: [], cursor }).x).toBeUndefined();
    }
  });

  it('writes no range token for a custom range that cannot be written', () => {
    for (const range of [
      { kind: 'custom', from: Number.NaN, to: 5 },
      { kind: 'custom', from: 0, to: Infinity },
      { kind: 'custom', from: 1e20, to: 2e20 },
      { kind: 'custom', from: 10, to: 10 },
      { kind: 'custom', from: 10, to: 5 },
    ] as const) {
      expect(() => encodeChartsState({ panels: [], range })).not.toThrow();
      expect(encodeChartsState({ panels: [], range }).t).toBeUndefined();
    }
  });

  it('normalises the encoding of a key', () => {
    const lower = key('a/b').replace('%2F', '%2f');
    expect(lower).not.toBe(key('a/b'));
    expect(decodeChartsState({ p: [`a:${lower}`] }).panels[0].keys).toEqual([
      key('a/b'),
    ]);
  });
});

describe('series hidden in a legend', () => {
  const keys = [key('free'), key('occupied'), key('free', '104')];

  it('writes their indexes after the runs, and nothing when none is hidden', () => {
    expect(
      encodeChartsState({
        panels: [
          { id: 'a', keys, hidden: [keys[2]!, keys[0]!, 'gone'] },
          { id: 'b', keys: [key('level')], hidden: [] },
        ],
      }).p
    ).toEqual([
      'a:ParkingStation~103~free~300,ParkingStation~103~occupied~300,ParkingStation~104~free~300;0.2',
      'b:ParkingStation~103~level~300',
    ]);
  });

  it('round-trips through an address, compact runs included', () => {
    const many = Array.from({ length: 12 }, (_, i) => key('free', `S${i}`));
    const state: ChartsState = {
      panels: [
        { id: 'a', keys, hidden: [keys[1]!] },
        { id: 'b', keys: many, hidden: [many[3]!, many[11]!] },
        { id: 'c', keys: [] },
      ],
    };
    expect(roundTrip(state)).toEqual(state);
    expect(encodeChartsState(state).p[1]).toMatch(/;3\.11$/);
  });

  it('opens a version 2 link without them with every series shown', () => {
    expect(
      decodeChartsState(fromUrl('v=2&p=a:ParkingStation~103!104~free~300'))
        .panels
    ).toEqual([{ id: 'a', keys: [key('free'), key('free', '104')] }]);
  });

  it('drops unreadable or out-of-range indexes', () => {
    const decode = (suffix: string) =>
      decodeChartsState({
        v: '2',
        p: `a:ParkingStation~103!104~free~300;${suffix}`,
      }).panels[0];
    expect(decode('1.7')?.hidden).toEqual([key('free', '104')]);
    expect(decode('x')?.hidden).toBeUndefined();
    expect(decode('')?.hidden).toBeUndefined();
    expect(decode('9')?.hidden).toBeUndefined();
  });
});

describe('gaps shown in a chart', () => {
  const keys = [key('free'), key('occupied')];
  const run = 'ParkingStation~103~free~300,ParkingStation~103~occupied~300';

  it('writes `g` after the runs and the hidden series, and nothing by default', () => {
    expect(
      encodeChartsState({
        panels: [
          { id: 'a', keys, showGaps: true },
          { id: 'b', keys, hidden: [keys[1]!], showGaps: true },
          { id: 'c', keys },
        ],
      }).p
    ).toEqual([`a:${run};g`, `b:${run};1;g`, `c:${run}`]);
  });

  it('round-trips through an address', () => {
    const state: ChartsState = {
      panels: [
        { id: 'a', keys, hidden: [keys[0]!], showGaps: true },
        { id: 'b', keys: [], showGaps: true },
        { id: 'c', keys: [key('level')] },
      ],
    };
    expect(roundTrip(state)).toEqual(state);
  });

  it('reads the options in any order and drops those it does not know', () => {
    expect(
      decodeChartsState({ v: '2', p: `a:${run};g;z;1` }).panels[0]
    ).toEqual({ id: 'a', keys, hidden: [keys[1]!], showGaps: true });
  });
});

describe('nextPanelId', () => {
  it('goes on to numbered ids and skips the taken ones', () => {
    const letters = [...'abcdefghijklmnopqrstuvwxyz'].map((id) => ({
      id,
      keys: [],
    }));
    expect(nextPanelId(letters)).toBe('p27');
    expect(nextPanelId([...letters, { id: 'p27', keys: [] }])).toBe('p28');
    expect(
      nextPanelId([
        ...letters,
        { id: 'p27', keys: [] },
        { id: 'p28', keys: [] },
      ])
    ).toBe('p29');
  });

  it('takes the first free letter', () => {
    expect(nextPanelId([])).toBe('a');
    expect(
      nextPanelId([
        { id: 'a', keys: [] },
        { id: 'c', keys: [] },
      ])
    ).toBe('b');
  });
});

describe('selected leaves', () => {
  const base = key('plugs', 'EC1');
  const leaf = (path: string) => key('plugs', 'EC1', { leaf: path });

  it('writes the keys and nothing when there are none', () => {
    expect(encodeLeaves([])).toBeUndefined();
    expect(encodeLeaves([leaf('plugs.1.status'), leaf('plugs.2.power')])).toBe(
      `${leaf('plugs.1.status')},${leaf('plugs.2.power')}`
    );
  });

  it('round-trips through an address', () => {
    const leaves = [leaf('plugs.1.status'), leaf('hourly.2.max-value_1')];
    const url = new URLSearchParams({ lv: encodeLeaves(leaves) ?? '' });
    expect(
      decodeLeaves(new URLSearchParams(url.toString()).get('lv'), base)
    ).toEqual(leaves);
  });

  it('keeps leaves only, once each, and of the given series', () => {
    const other = key('plugs', 'EC2', { leaf: 'a.b' });
    const text = [leaf('a.b'), base, leaf('a.b'), 'junk', other].join(',');
    expect(decodeLeaves(text)).toEqual([leaf('a.b'), other]);
    expect(decodeLeaves(text, base)).toEqual([leaf('a.b')]);
    expect(decodeLeaves(null)).toEqual([]);
    expect(decodeLeaves('')).toEqual([]);
  });

  it('keeps nothing when the series asked for is not a series key', () => {
    expect(decodeLeaves(leaf('a.b'), 'junk')).toEqual([]);
    expect(decodeLeaves(leaf('a.b'), '')).toEqual([]);
  });

  it.each(['a,b', 'a b', 'ünï', 'a..b', '.a', 'a.', 'a"b', 'a(b)'])(
    'drops the leaf %j, which the select cannot carry',
    (path) => {
      expect(decodeLeaves(leaf(path), base)).toEqual([]);
      expect(decodeLeaves(leaf(path))).toEqual([]);
    }
  );

  it('keeps every leaf asked for', () => {
    const many = Array.from({ length: 100 }, (_, i) => leaf(`a.${i}`));
    expect(decodeLeaves(many.join(','), base)).toHaveLength(100);
  });
});

it('owns every key it writes, so the charts page keeps only foreign ones', () => {
  const full: ChartsState = {
    panels: [{ id: 'a', keys: [], hidden: [], showGaps: true }],
    range: { kind: 'preset', id: '3d' },
    cursor: Date.UTC(2026, 10, 26),
  };
  expect(
    Object.keys(encodeChartsState(full)).filter(
      (key) => !ownsChartsStateKey(key)
    )
  ).toEqual([]);
});
