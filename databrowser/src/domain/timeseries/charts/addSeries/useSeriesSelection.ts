// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { computed, shallowRef } from 'vue';
import type { PlacedSeries } from '../../placement';
import type { PickableSeries } from './pickableSeries';

/**
 * The series ticked before Add, in the order they were ticked. It outlives
 * every tab switch, drill-in and closing of the panel; only Add and Clear
 * empty it. Only a series that can go on a chart is taken.
 */
export const useSeriesSelection = () => {
  const selected = shallowRef(new Map<string, PickableSeries>());

  const write = (change: (next: Map<string, PickableSeries>) => void) => {
    const next = new Map(selected.value);
    change(next);
    selected.value = next;
  };

  const setMany = (series: readonly PickableSeries[], on: boolean) =>
    write((next) => {
      for (const s of series) {
        if (on && s.placed != null) next.set(s.key, s);
        else if (!on) next.delete(s.key);
      }
    });

  const take = (): PlacedSeries[] => {
    const placed = [...selected.value.values()].flatMap((s) =>
      s.placed == null ? [] : [s.placed]
    );
    selected.value = new Map();
    return placed;
  };

  return {
    series: computed(() => [...selected.value.values()]),
    keys: computed(() => new Set(selected.value.keys())),
    setMany,
    toggle: (series: PickableSeries, on: boolean) => setMany([series], on),
    remove: (key: string) => write((next) => next.delete(key)),
    clear: () => {
      selected.value = new Map();
    },
    take,
  };
};

export type SeriesSelection = ReturnType<typeof useSeriesSelection>;
