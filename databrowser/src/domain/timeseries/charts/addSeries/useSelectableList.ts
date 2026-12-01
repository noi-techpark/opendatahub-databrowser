// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { computed, type Ref } from 'vue';
import type { BrowseFilters } from './addSeriesUrlState';
import { isShown, type PickableSeries } from './pickableSeries';
import type { SeriesSelection } from './useSeriesSelection';

/**
 * The series a level 2 list shows under Fresh only, the stale ones it hides,
 * and the ones a tick can still take: placeable and not on a chart yet.
 * Every count it gives is over what was loaded.
 */
export const useSelectableList = (
  loaded: Ref<readonly PickableSeries[]>,
  filters: Ref<BrowseFilters>,
  shownSeriesKeys: Ref<ReadonlySet<string>>,
  selection: SeriesSelection
) => {
  const visible = computed(() =>
    filters.value.freshOnly
      ? loaded.value.filter((s) => !s.freshness.stale)
      : [...loaded.value]
  );
  const hiddenStale = computed(
    () => loaded.value.length - visible.value.length
  );
  const selectable = (series: readonly PickableSeries[]) =>
    series.filter(
      (s) => s.placed != null && !isShown(s, shownSeriesKeys.value)
    );
  const selectedCount = computed(
    () => visible.value.filter((s) => selection.keys.value.has(s.key)).length
  );
  return {
    visible,
    hiddenStale,
    selectable,
    selectedCount,
    isShown: (series: PickableSeries) => isShown(series, shownSeriesKeys.value),
    isSelected: (series: PickableSeries) =>
      selection.keys.value.has(series.key),
  };
};
