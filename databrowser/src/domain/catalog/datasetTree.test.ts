// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import type { DatasetMatch, DistributionOption } from './datasetOptions';
import { openWhileSearching, treeMove, treeRows } from './datasetTree';

const option = (id: string, unavailable?: 'no-view'): DistributionOption =>
  ({
    id,
    title: id,
    nature: 'static',
    deprecated: false,
    tools: [],
    unavailable,
  }) as unknown as DistributionOption;

const match = (id: string, count: number): DatasetMatch => {
  const distributions = Array.from({ length: count }, (_, i) =>
    option(`${id}.${i}`)
  );
  return {
    dataset: {
      id,
      title: id,
      categories: [],
      distributions,
      openable: distributions,
    },
    distributions,
    matched: new Set(distributions.map((d) => d.id)),
  };
};

describe('openWhileSearching', () => {
  it('opens the first groups that fit about fourteen rows, the rest stay folded', () => {
    const matches = ['a', 'b', 'c', 'd'].map((id) => match(id, 4));
    expect([...openWhileSearching(matches)]).toEqual(['a', 'b']);
  });

  it('opens the first group even when it alone is longer', () => {
    expect([...openWhileSearching([match('big', 40), match('b', 2)])]).toEqual([
      'big',
    ]);
  });
});

describe('treeRows', () => {
  it('lists a dataset of one distribution as one row, and reaches no distribution it cannot open', () => {
    const blocked = match('g', 2);
    blocked.distributions[1] = option('g.1', 'no-view');
    const rows = treeRows({
      matches: [match('single', 1), blocked],
      expanded: new Set(['g']),
      recents: [],
      recentOpen: true,
    });
    expect(rows.map((r) => r.id)).toEqual([
      'all:single.0',
      'group:g',
      'all:g.0',
    ]);
  });
});

describe('treeMove', () => {
  const rows = treeRows({
    matches: [match('g', 2)],
    expanded: new Set(['g']),
    recents: [],
    recentOpen: true,
  });

  it('leaves Home and End to the search, with a row active or not', () => {
    for (const key of ['Home', 'End']) {
      expect(treeMove(rows, undefined, key)).toEqual({ kind: 'none' });
      expect(treeMove(rows, 'all:g.1', key)).toEqual({ kind: 'none' });
    }
  });

  it('leaves Left and Right to the caret while no row is active', () => {
    expect(treeMove(rows, undefined, 'ArrowLeft')).toEqual({ kind: 'none' });
    expect(treeMove(rows, undefined, 'ArrowRight')).toEqual({ kind: 'none' });
  });

  it('folds and enters groups with Left and Right on an active row', () => {
    expect(treeMove(rows, 'group:g', 'ArrowRight')).toEqual({
      kind: 'focus',
      id: 'all:g.0',
    });
    expect(treeMove(rows, 'all:g.0', 'ArrowLeft')).toEqual({
      kind: 'focus',
      id: 'group:g',
    });
    expect(treeMove(rows, 'group:g', 'ArrowLeft')).toEqual({
      kind: 'collapse',
      id: 'group:g',
    });
  });
});
