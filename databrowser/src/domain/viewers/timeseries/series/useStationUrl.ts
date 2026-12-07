// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { useQuery } from '@tanstack/vue-query';
import { storeToRefs } from 'pinia';
import { computed, type Ref } from 'vue';
import { useRouter } from 'vue-router';
import { useCatalogContextStore } from '../../../catalog/catalogContextStore';
import { computeCatalogRecordLocation } from '../../../catalog/catalogLocation';
import { loadStationCatalogDataset } from '../../../timeseries/seriesCatalogDatasets';
import type { SeriesRef } from '../../../timeseries/seriesKey';
import { retryTimeseries } from '../../../timeseries/useTimeseries';

/**
 * Where the station of a series lives: its record in the station
 * dataset of the page's collection that lists it. None while it is looked
 * up, and none when no station dataset lists it or the lookup fails.
 */
export const useStationUrl = (series: Ref<SeriesRef>) => {
  const router = useRouter();
  const { catalogDataset } = storeToRefs(useCatalogContextStore());

  const station = computed(() => ({
    stype: series.value.stype,
    scode: series.value.scode,
    collectionId: catalogDataset.value?.collectionId,
  }));

  // The query holds null for none, as it keeps no undefined
  const listedIn = useQuery({
    queryKey: computed(() => [
      'timeseries',
      'station-catalog-dataset',
      station.value,
    ]),
    queryFn: async ({ signal }) =>
      (await loadStationCatalogDataset(station.value, signal))?.id ?? null,
    enabled: computed(() => catalogDataset.value != null),
    staleTime: Infinity,
    retry: retryTimeseries,
  });

  return computed(() => {
    const id = listedIn.data.value;
    return id == null
      ? undefined
      : router.resolve(computeCatalogRecordLocation(id, station.value.scode))
          .href;
  });
};
