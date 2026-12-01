// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { reactive } from 'vue';
import type { AddSeriesTab } from './addSeriesUrlState';
import { useSeriesSelection } from './useSeriesSelection';

/** Where a level 1 list was left on a drill-in: the entry opened, the scroll. */
export interface ListPlace {
  key: string;
  scrollTop: number;
}

/**
 * A list or drill-in of the panel, as the panel moves the focus into it: a
 * list to the entry of the key, or its search field when the entry is not
 * listed; a drill-in to its heading.
 */
export interface FocusableView {
  focusEntry: (key?: string, options?: FocusOptions) => Promise<void>;
}

/**
 * What the Add series panel keeps while the charts page lives, closed or
 * open, beside its address: the ticks before Add, the station searches listed
 * in spite of too many matches, and where each tab's list was left.
 */
export const useAddSeriesSession = () => {
  // Station queries listed in spite of too many matches, each as JSON
  const listed = reactive(new Set<string>());
  const places: Partial<Record<AddSeriesTab, ListPlace>> = {};
  return {
    selection: useSeriesSelection(),
    listed: listed as ReadonlySet<string>,
    list: (queryKey: string) => {
      listed.add(queryKey);
    },
    placeOf: (tab: AddSeriesTab): ListPlace | undefined => places[tab],
    keepPlace: (tab: AddSeriesTab, place: ListPlace) => {
      places[tab] = place;
    },
  };
};

export type AddSeriesSession = ReturnType<typeof useAddSeriesSession>;
