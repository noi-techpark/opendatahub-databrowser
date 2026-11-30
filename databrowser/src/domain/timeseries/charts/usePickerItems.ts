// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { computed, type Ref } from 'vue';
import { chartKey } from '../chartKey';
import type { PlacedSeries } from '../placement';
import { seriesInfo, toPlaced, type SeriesInfo } from '../seriesInfo';
import { useLatestRows } from '../useTimeseries';
import { listLeaves } from '../valueKinds';
import type { PickerState } from './pickerUrlState';
import type { usePickerDistribution } from './usePickerDistribution';

export const PICKER_PAGE = 50;

export interface PickerItem {
  info: SeriesInfo;
  placed?: PlacedSeries;
  shown: boolean;
}

/**
 * One page of the latest series of the listed distribution, filtered by the
 * picker. A JSON series is listed with its leaves, the only parts that are
 * drawn.
 */
export const usePickerItems = (
  picker: Ref<PickerState>,
  distribution: ReturnType<typeof usePickerDistribution>['distribution'],
  shown: Ref<string[]>
) => {
  const query = computed(() =>
    distribution.value == null
      ? undefined
      : {
          scope: distribution.value.scope,
          filters: {
            search: picker.value.q,
            active: picker.value.activeOnly ? true : undefined,
          },
          offset: picker.value.offset,
          limit: PICKER_PAGE,
        }
  );

  const { data, error, isFetching } = useLatestRows(query);

  const items = computed<PickerItem[]>(() => {
    const onCharts = new Set(shown.value);
    const id = distribution.value?.id ?? '';
    const item = (info: SeriesInfo): PickerItem => ({
      info,
      placed: toPlaced(info, id),
      shown: onCharts.has(chartKey(id, info.ref)),
    });
    return (data.value?.rows ?? []).flatMap((summary) => {
      const info = seriesInfo(summary.ref, summary);
      if (info.kind !== 'json') return [item(info)];
      const leaves = listLeaves([summary.value]).leaves.map((leaf) =>
        item(seriesInfo({ ...summary.ref, leaf: leaf.path }, summary))
      );
      return [item(info), ...leaves];
    });
  });

  const hasMore = computed(() => data.value?.hasMore ?? false);

  return { items, hasMore, error, isFetching };
};
