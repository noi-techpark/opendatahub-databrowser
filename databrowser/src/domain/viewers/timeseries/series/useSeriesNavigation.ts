// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { storeToRefs } from 'pinia';
import { computed, type Ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { useCatalogContextStore } from '../../../catalog/catalogContextStore';
import {
  computeCatalogRecordLocation,
  computeCatalogTableLocation,
} from '../../../catalog/catalogLocation';
import { useTableViewRouteQueryStore } from '../../../datasets/ui/tableView/tableViewRouteQueryStore';
import type { SeriesSummary } from '../../../timeseries/rows';
import {
  seriesInfo,
  toPlaced,
  type SeriesInfo,
} from '../../../timeseries/seriesInfo';
import { parseSeriesKey } from '../../../timeseries/seriesKey';
import type { SeriesPageState } from '../urlState';

/**
 * Where a series page leads: back to the list it came from, to its other
 * tab, to its sibling records and to the charts with its series.
 */
export const useSeriesNavigation = (
  state: Ref<SeriesPageState>,
  info: Ref<SeriesInfo>,
  summary: Ref<SeriesSummary | undefined>
) => {
  const { t } = useI18n();
  const router = useRouter();
  const { catalogDatasetId } = storeToRefs(useCatalogContextStore());
  const { routeQuery } = storeToRefs(useTableViewRouteQueryStore());

  const listLocation = computed(() =>
    catalogDatasetId.value == null
      ? undefined
      : computeCatalogTableLocation(catalogDatasetId.value, routeQuery.value)
  );

  const recordLocation = computed(() => {
    const id = catalogDatasetId.value;
    return id == null
      ? undefined
      : (key: string) => computeCatalogRecordLocation(id, key);
  });

  const tabLocation = (tab: SeriesPageState['tab']) => {
    const query = { ...router.currentRoute.value.query };
    delete query.tab;
    return { query: tab === 'json' ? { ...query, tab } : query };
  };

  const tabs = computed(() =>
    (['chart', 'json'] as const).map((tab) => ({
      id: tab,
      label: t(`viewers.timeseries.page.${tab}`),
      to: tabLocation(tab),
      active: state.value.tab === tab,
    }))
  );

  // A series of this dataset; a JSON one goes to the charts by its
  // ticked leaves
  const toChart = computed(() => {
    const id = catalogDatasetId.value;
    if (id == null) return [];
    const infos =
      info.value.kind !== 'json'
        ? [info.value]
        : state.value.leaves.flatMap((key) => {
            const ref = parseSeriesKey(key);
            return ref == null ? [] : [seriesInfo(ref, summary.value)];
          });
    return infos.flatMap((i) => toPlaced(i, id) ?? []);
  });

  return { listLocation, recordLocation, tabs, toChart };
};
