// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import type { DatasetMatch, DistributionOption } from './datasetOptions';
import { openWhileSearching, treeRows } from './datasetTree';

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
