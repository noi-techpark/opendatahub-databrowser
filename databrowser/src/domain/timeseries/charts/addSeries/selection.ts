// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { ChartPanel } from '../../chartsUrlState';
import {
  placeSeries,
  type PlacedSeries,
  type PlacementTarget,
  type UnitOf,
} from '../../placement';
import type { PickableSeries } from './pickableSeries';

export type GroupCheck = 'all' | 'some' | 'none';

/** The state of a group's checkbox over the keys it holds. */
export const groupCheck = (
  keys: readonly string[],
  selected: ReadonlySet<string>
): GroupCheck => {
  const count = keys.filter((key) => selected.has(key)).length;
  if (count === 0) return 'none';
  return count === keys.length ? 'all' : 'some';
};

/**
 * The selected series of one unit. Text series form one share whatever their
 * unit, as placement puts them all on one chart.
 */
export interface UnitShare {
  id: string;
  kind: 'number' | 'string';
  unit: string;
  series: PickableSeries[];
}

export const unitShares = (
  selected: readonly PickableSeries[]
): UnitShare[] => {
  const shares = new Map<string, UnitShare>();
  for (const series of selected) {
    const placed = series.placed;
    if (placed == null) continue;
    const id = placed.kind === 'string' ? 'string' : `number:${placed.unit}`;
    const share = shares.get(id) ?? {
      id,
      kind: placed.kind,
      unit: placed.unit,
      series: [],
    };
    share.series.push(series);
    shares.set(id, share);
  }
  return [...shares.values()];
};

// Where Add puts a series: a chart by its position, or one Add opens; none
// for a series on a chart already, which stays where it is
export type Destination =
  { kind: 'chart'; index: number; opened: boolean } | { kind: 'shown' };

/**
 * Where each series would land on Add, by the same rules Add follows, so the
 * tray can say it before anything is placed.
 */
export const destinationsOf = (
  panels: readonly ChartPanel[],
  added: readonly PlacedSeries[],
  unitOf: UnitOf,
  target: PlacementTarget
): Map<string, Destination> => {
  const existing = new Set(panels.map((p) => p.id));
  const shown = new Set(panels.flatMap((p) => p.keys));
  const placed = placeSeries(panels, added, unitOf, target);
  const at = new Map<string, Destination>();
  placed.forEach((panel, index) => {
    for (const key of panel.keys) {
      at.set(key, { kind: 'chart', index, opened: !existing.has(panel.id) });
    }
  });
  return new Map(
    added.map((s): [string, Destination] => [
      s.key,
      shown.has(s.key) ? { kind: 'shown' } : at.get(s.key)!,
    ])
  );
};
