// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import type {
  CollectionMatch,
  CatalogDatasetOption,
} from './collectionOptions';
import { treeMove, treeRows } from './collectionTree';

const option = (id: string, unavailable?: 'no-view'): CatalogDatasetOption =>
  ({
    id,
    title: id,
    nature: 'static',
    deprecated: false,
    tools: [],
    unavailable,
  }) as unknown as CatalogDatasetOption;

const match = (id: string, count: number): CollectionMatch => {
  const catalogDatasets = Array.from({ length: count }, (_, i) =>
    option(`${id}.${i}`)
  );
  return {
    collection: {
      id,
      title: id,
      categories: [],
      catalogDatasets,
      openable: catalogDatasets,
    },
    catalogDatasets,
    matched: new Set(catalogDatasets.map((d) => d.id)),
  };
};

describe('treeRows', () => {
  it('lists a collection of one dataset as a group, and reaches no dataset it cannot open', () => {
    const blocked = match('g', 2);
    blocked.catalogDatasets[1] = option('g.1', 'no-view');
    const rows = treeRows({
      matches: [match('single', 1), match('folded', 1), blocked],
      expanded: new Set(['single', 'g']),
      recents: [],
      recentOpen: true,
    });
    expect(rows.map((r) => r.id)).toEqual([
      'group:single',
      'all:single.0',
      'group:folded',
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
