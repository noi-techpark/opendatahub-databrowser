// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { ref, type Ref } from 'vue';
import type { PlacedSeries } from '../placement';
import type { PickerItem } from './usePickerItems';

/** The series ticked in the picker before Add; a choice, not part of the view. */
export const usePickerTicks = (items: Ref<PickerItem[]>) => {
  const ticked = ref(new Map<string, PlacedSeries>());

  const tick = (key: string, on: boolean) => {
    const next = new Map(ticked.value);
    const placed = items.value.find((i) => i.info.key === key)?.placed;
    if (on && placed != null) next.set(key, placed);
    else next.delete(key);
    ticked.value = next;
  };

  const take = (): PlacedSeries[] => {
    const series = [...ticked.value.values()];
    ticked.value = new Map();
    return series;
  };

  return { ticked, tick, take };
};
