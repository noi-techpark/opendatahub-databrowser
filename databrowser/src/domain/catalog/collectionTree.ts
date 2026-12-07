// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type {
  CollectionMatch,
  CollectionOption,
  CatalogDatasetOption,
} from './collectionOptions';

/** Where a row of the selector stands. */
export type TreeSection = 'current' | 'recent' | 'all';

/** A row of the selector the keyboard can reach, in the order shown. */
export type TreeRow =
  | {
      kind: 'group';
      id: string;
      section: 'recent' | 'all';
      // The collection; none for the group of recent picks
      collection?: CollectionOption;
      expanded: boolean;
    }
  | {
      kind: 'item';
      id: string;
      section: TreeSection;
      option: CatalogDatasetOption;
      // The group row it belongs to, none for the current dataset
      parent?: string;
    };

export const RECENT_GROUP = 'recent';

const GROUP = 'group:';

/** The ids of the rows: one scheme for the tree and the rows drawn. */
export const treeRowId = {
  group: (collectionId: string) => `${GROUP}${collectionId}`,
  item: (section: TreeSection, catalogDatasetId: string) =>
    `${section}:${catalogDatasetId}`,
};

/** The collection a group row stands for; none for the group of recent picks. */
export const collectionOfGroup = (id: string): string | undefined =>
  id.startsWith(GROUP) ? id.slice(GROUP.length) : undefined;

const groupId = (collection: CollectionOption) =>
  treeRowId.group(collection.id);
const itemId = (section: TreeSection, option: CatalogDatasetOption) =>
  treeRowId.item(section, option.id);

interface TreeInput {
  matches: readonly CollectionMatch[];
  expanded: ReadonlySet<string>;
  current?: { collection: CollectionOption; option: CatalogDatasetOption };
  recents: readonly {
    collection: CollectionOption;
    option: CatalogDatasetOption;
  }[];
  recentOpen: boolean;
}

/**
 * The rows of the selector: the current dataset pinned on top, the
 * recent picks as a group, then every collection found as a group of its
 * datasets, even of one. Datasets the databrowser cannot
 * open are shown but never reached.
 */
export const treeRows = ({
  matches,
  expanded,
  current,
  recents,
  recentOpen,
}: TreeInput): TreeRow[] => {
  const rows: TreeRow[] = [];
  if (current != null) {
    rows.push({
      kind: 'item',
      id: itemId('current', current.option),
      section: 'current',
      option: current.option,
    });
  }
  if (recents.length > 0) {
    rows.push({
      kind: 'group',
      id: RECENT_GROUP,
      section: 'recent',
      expanded: recentOpen,
    });
    if (recentOpen) {
      for (const { option } of recents) {
        rows.push({
          kind: 'item',
          id: itemId('recent', option),
          section: 'recent',
          option,
          parent: RECENT_GROUP,
        });
      }
    }
  }
  for (const match of matches) {
    const { collection } = match;
    const open = expanded.has(collection.id);
    rows.push({
      kind: 'group',
      id: groupId(collection),
      section: 'all',
      collection,
      expanded: open,
    });
    if (!open) continue;
    for (const option of match.catalogDatasets) {
      if (option.unavailable != null) continue;
      rows.push({
        kind: 'item',
        id: itemId('all', option),
        section: 'all',
        option,
        parent: groupId(collection),
      });
    }
  }
  return rows;
};

/** The row a key moves to from a row, or the change it asks for. */
export type TreeMove =
  | { kind: 'focus'; id: string }
  | { kind: 'expand'; id: string }
  | { kind: 'collapse'; id: string }
  | { kind: 'open'; option: CatalogDatasetOption }
  | { kind: 'none' };

/**
 * What a key does on the active row of the tree, the focus staying in the
 * search (the combobox with a tree popup): Down and Up move, Right opens a
 * group or enters it, Left closes a group or goes up to it, Enter opens a
 * dataset or folds a group. Home and End always move the caret, and so
 * do Left and Right while no row is active, so the search can be edited.
 */
export const treeMove = (
  rows: readonly TreeRow[],
  activeId: string | undefined,
  key: string
): TreeMove => {
  const at = rows.findIndex((row) => row.id === activeId);
  const row = rows[at];
  if (key === 'ArrowDown') {
    const next = rows[at < 0 ? 0 : Math.min(rows.length - 1, at + 1)];
    return next == null ? { kind: 'none' } : { kind: 'focus', id: next.id };
  }
  if (key === 'ArrowUp') {
    const previous = rows[Math.max(0, at - 1)];
    return previous == null || at < 0
      ? { kind: 'none' }
      : { kind: 'focus', id: previous.id };
  }
  if (row == null) return { kind: 'none' };
  if (key === 'ArrowRight' && row.kind === 'group') {
    if (!row.expanded) return { kind: 'expand', id: row.id };
    const child = rows[at + 1];
    return child?.kind === 'item' && child.parent === row.id
      ? { kind: 'focus', id: child.id }
      : { kind: 'none' };
  }
  if (key === 'ArrowLeft') {
    if (row.kind === 'group' && row.expanded) {
      return { kind: 'collapse', id: row.id };
    }
    if (row.kind === 'item' && row.parent != null) {
      return { kind: 'focus', id: row.parent };
    }
    return { kind: 'none' };
  }
  if (key === 'Enter') {
    if (row.kind === 'item') return { kind: 'open', option: row.option };
    return row.expanded
      ? { kind: 'collapse', id: row.id }
      : { kind: 'expand', id: row.id };
  }
  return { kind: 'none' };
};
