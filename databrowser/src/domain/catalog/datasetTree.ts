// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type {
  DatasetMatch,
  DatasetOption,
  DistributionOption,
} from './datasetOptions';

/** Where a row of the selector stands. */
export type TreeSection = 'current' | 'recent' | 'all';

/** A row of the selector the keyboard can reach, in the order shown. */
export type TreeRow =
  | {
      kind: 'group';
      id: string;
      section: 'recent' | 'all';
      // The dataset; none for the group of recent picks
      dataset?: DatasetOption;
      expanded: boolean;
    }
  | {
      kind: 'item';
      id: string;
      section: TreeSection;
      option: DistributionOption;
      // The group row it belongs to, none for the current distribution
      parent?: string;
    };

export const RECENT_GROUP = 'recent';

const GROUP = 'group:';

/** The ids of the rows: one scheme for the tree and the rows drawn. */
export const treeRowId = {
  group: (datasetId: string) => `${GROUP}${datasetId}`,
  item: (section: TreeSection, distributionId: string) =>
    `${section}:${distributionId}`,
};

/** The dataset a group row stands for; none for the group of recent picks. */
export const datasetOfGroup = (id: string): string | undefined =>
  id.startsWith(GROUP) ? id.slice(GROUP.length) : undefined;

const groupId = (dataset: DatasetOption) => treeRowId.group(dataset.id);
const itemId = (section: TreeSection, option: DistributionOption) =>
  treeRowId.item(section, option.id);

interface TreeInput {
  matches: readonly DatasetMatch[];
  expanded: ReadonlySet<string>;
  current?: { dataset: DatasetOption; option: DistributionOption };
  recents: readonly { dataset: DatasetOption; option: DistributionOption }[];
  recentOpen: boolean;
}

/**
 * The rows of the selector: the current distribution pinned on top, the
 * recent picks as a group, then every dataset found as a group of its
 * distributions, even of one. Distributions the databrowser cannot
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
    const { dataset } = match;
    const open = expanded.has(dataset.id);
    rows.push({
      kind: 'group',
      id: groupId(dataset),
      section: 'all',
      dataset,
      expanded: open,
    });
    if (!open) continue;
    for (const option of match.distributions) {
      if (option.unavailable != null) continue;
      rows.push({
        kind: 'item',
        id: itemId('all', option),
        section: 'all',
        option,
        parent: groupId(dataset),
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
  | { kind: 'open'; option: DistributionOption }
  | { kind: 'none' };

/**
 * What a key does on the active row of the tree, the focus staying in the
 * search (the combobox with a tree popup): Down and Up move, Right opens a
 * group or enters it, Left closes a group or goes up to it, Enter opens a
 * distribution or folds a group. Home and End always move the caret, and so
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
