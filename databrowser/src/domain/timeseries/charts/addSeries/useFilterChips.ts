// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { computed, type Ref } from 'vue';
import { useI18n } from 'vue-i18n';
import type { BrowseFilters } from './addSeriesUrlState';
import type { SeriesSource } from './seriesSources';

/** A filter that is set, named, with the filters as they are without it. */
export interface FilterChip {
  id: string;
  label: string;
  without: BrowseFilters;
}

/**
 * The filters that differ from the defaults and narrow a list of stations or
 * timeseries, one chip each. The filter box shows them, and a state without
 * results offers to remove each. Fresh only has none: it hides series inside
 * a station or a timeseries, and no list of either.
 */
export const useFilterChips = (
  filters: Ref<BrowseFilters>,
  sources: Ref<readonly SeriesSource[]>
) => {
  const { t } = useI18n();
  return computed<FilterChip[]>(() => {
    const f = filters.value;
    const chip = (
      id: string,
      label: string,
      without: Partial<BrowseFilters>
    ) => ({
      id,
      label,
      without: { ...f, ...without },
    });
    const titleOf = (id: string) =>
      sources.value.find((s) => s.id === id)?.title ?? id;
    return [
      ...(f.stype == null
        ? []
        : [
            chip(
              'stype',
              t('timeseries.charts.add.filters.chip.stationType', {
                value: f.stype,
              }),
              { stype: undefined }
            ),
          ]),
      ...f.catalogDatasets.map((id) =>
        chip(
          `d:${id}`,
          t('timeseries.charts.add.filters.chip.dataset', {
            value: titleOf(id),
          }),
          {
            catalogDatasets: f.catalogDatasets.filter((d) => d !== id),
          }
        )
      ),
      ...(f.showInactive
        ? [
            chip(
              'inactive',
              t('timeseries.charts.add.filters.chip.showInactive'),
              { showInactive: false }
            ),
          ]
        : []),
    ];
  });
};
