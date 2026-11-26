// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import {
  detectValueKind,
  isForecast,
  listLeaves,
  valueAtPath,
} from './valueKinds';

// Recorded shapes of the mobility API
const forecast = {
  predictions: [
    { dayOfWeek: 'MONDAY', occupancy: 41.5, at: '2026-11-26T10:00:00Z' },
    { dayOfWeek: 'TUESDAY', occupancy: 57, at: '2026-11-27T10:00:00Z' },
  ],
};
const plugs = {
  plugs: {
    '1': { status: 'AVAILABLE', power: 22 },
    '2': { status: 'OCCUPIED', power: 11, broken: false },
  },
};

describe('detectValueKind', () => {
  it.each([
    [12.5, 'number'],
    [0, 'number'],
    ['LOW', 'string'],
    ['', 'string'],
    ['12', 'string'],
    [true, 'string'],
    [{ predictions: [] }, 'json'],
    [[1, 2], 'json'],
    [null, undefined],
    [undefined, undefined],
    [Number.NaN, undefined],
  ])('reads %j as %s', (value, kind) => {
    expect(detectValueKind(value)).toBe(kind);
  });
});

describe('listLeaves', () => {
  it('lists dotted paths with numeric array indices, kind and latest value', () => {
    expect(listLeaves([forecast])).toEqual({
      truncated: false,
      leaves: [
        { path: 'predictions.0.dayOfWeek', kind: 'string', value: 'MONDAY' },
        { path: 'predictions.0.occupancy', kind: 'number', value: 41.5 },
        {
          path: 'predictions.0.at',
          kind: 'string',
          value: '2026-11-26T10:00:00Z',
        },
        { path: 'predictions.1.dayOfWeek', kind: 'string', value: 'TUESDAY' },
        { path: 'predictions.1.occupancy', kind: 'number', value: 57 },
        {
          path: 'predictions.1.at',
          kind: 'string',
          value: '2026-11-27T10:00:00Z',
        },
      ],
    });
  });

  it('reads an object keyed by an id like any path, booleans as text', () => {
    const { leaves } = listLeaves([plugs]);
    expect(leaves.map((l) => l.path)).toEqual([
      'plugs.1.status',
      'plugs.1.power',
      'plugs.2.status',
      'plugs.2.power',
      'plugs.2.broken',
    ]);
    expect(leaves.at(-1)).toEqual({
      path: 'plugs.2.broken',
      kind: 'string',
      value: 'false',
    });
  });

  it('has no leaves for an empty prediction list or a scalar', () => {
    expect(listLeaves([{ predictions: [] }])).toEqual({
      leaves: [],
      truncated: false,
    });
    expect(listLeaves([42, 'x', null]).leaves).toEqual([]);
  });

  it('merges samples: first position, last value, mixed kinds are text', () => {
    const { leaves } = listLeaves([
      { a: 1, b: 'x', c: 1 },
      { b: 'y', a: 2, d: 5, c: 'n/a' },
    ]);
    expect(leaves).toEqual([
      { path: 'a', kind: 'number', value: 2 },
      { path: 'b', kind: 'string', value: 'y' },
      { path: 'c', kind: 'string', value: 'n/a' },
      { path: 'd', kind: 'number', value: 5 },
    ]);
  });

  it.each(['a.b', '', 'a,b', 'a(b', 'a)b', 'a"b', 'a b', 'a:b', 'a/b', 'ünï'])(
    'skips the key %j, which the select cannot carry',
    (key) => {
      const { leaves } = listLeaves([{ [key]: 1, 'ok-1_A': 3 }]);
      expect(leaves.map((l) => l.path)).toEqual(['ok-1_A']);
    }
  );

  it('caps the number of leaves', () => {
    const wide = Object.fromEntries(
      Array.from({ length: 50 }, (_, i) => [`k${i}`, i])
    );
    const listing = listLeaves([wide], { maxLeaves: 10 });
    expect(listing.leaves).toHaveLength(10);
    expect(listing.truncated).toBe(true);
  });

  it('caps the depth', () => {
    const deep = { a: { b: { c: { d: 1 } } }, top: 1 };
    const listing = listLeaves([deep], { maxDepth: 3 });
    expect(listing.leaves.map((l) => l.path)).toEqual(['top']);
    expect(listing.truncated).toBe(true);
    expect(listLeaves([deep], { maxDepth: 4 }).leaves).toHaveLength(2);
  });

  it('looks at a bounded number of children and survives a huge array', () => {
    const huge = { values: Array.from({ length: 1_000_000 }, (_, i) => i) };
    const listing = listLeaves([huge], { maxChildren: 20, maxLeaves: 1000 });
    expect(listing.leaves).toHaveLength(20);
    expect(listing.truncated).toBe(true);
  });

  it('survives a very deep nesting with the default limits', () => {
    let nested: unknown = 1;
    for (let i = 0; i < 5000; i++) nested = { n: nested };
    expect(listLeaves([nested])).toEqual({ leaves: [], truncated: true });
  });
});

describe('valueAtPath', () => {
  it('follows keys and array indices', () => {
    expect(valueAtPath(forecast, 'predictions.1.occupancy')).toBe(57);
    expect(valueAtPath(plugs, 'plugs.2.status')).toBe('OCCUPIED');
  });

  it('is undefined for a missing path or a scalar in the way', () => {
    expect(valueAtPath(forecast, 'predictions.5.occupancy')).toBeUndefined();
    expect(valueAtPath(forecast, 'predictions.0.dayOfWeek.x')).toBeUndefined();
    expect(valueAtPath(null, 'a')).toBeUndefined();
    expect(valueAtPath({}, 'toString')).toBeUndefined();
  });
});

describe('isForecast', () => {
  it('follows the type only, as the forecast filter does', () => {
    expect(isForecast({ ttype: 'Forecast' })).toBe(true);
    expect(isForecast({ ttype: 'Instantaneous' })).toBe(false);
    expect(isForecast({})).toBe(false);
  });
});
