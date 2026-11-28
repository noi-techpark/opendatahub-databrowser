// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { computed, ref, watch, type Ref } from 'vue';
import {
  clampRange,
  currentMinute,
  RangeSelection,
  resolveSelection,
  selectionToken,
} from '../ranges';

const DEFAULT_RANGE: RangeSelection = { kind: 'preset', id: '24h' };

/**
 * The time range of the charts: the selection of the address, a preset
 * resolved at the minute it was chosen so it stays put, and clamped to what
 * a request may span.
 */
export const useChartsRange = (chosen: Ref<RangeSelection | undefined>) => {
  const selection = computed(() => chosen.value ?? DEFAULT_RANGE);
  const now = ref(currentMinute());
  watch(
    () => selectionToken(selection.value),
    () => {
      now.value = currentMinute();
    }
  );
  const clamp = computed(() =>
    clampRange(resolveSelection(selection.value, now.value))
  );
  return {
    selection,
    now,
    range: computed(() => clamp.value.range),
    clamped: computed(() => clamp.value.clamped),
  };
};
