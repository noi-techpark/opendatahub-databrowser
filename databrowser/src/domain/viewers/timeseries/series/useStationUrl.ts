// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { useQuery } from '@tanstack/vue-query';
import { storeToRefs } from 'pinia';
import { computed, type Ref } from 'vue';
import { useRouter } from 'vue-router';
import { useCatalogContextStore } from '../../../catalog/catalogContextStore';
import { computeCatalogRecordLocation } from '../../../catalog/catalogLocation';
import { loadStationDistribution } from '../../../timeseries/seriesDistributions';
import type { SeriesRef } from '../../../timeseries/seriesKey';
import { retryTimeseries } from '../../../timeseries/useTimeseries';

/**
 * Where the station of a series lives: its record in the station
 * distribution of the page's dataset that lists it. None while it is looked
 * up, and none when no station distribution lists it or the lookup fails.
 */
export const useStationUrl = (series: Ref<SeriesRef>) => {
  const router = useRouter();
  const { distribution } = storeToRefs(useCatalogContextStore());

  const station = computed(() => ({
    stype: series.value.stype,
    scode: series.value.scode,
    datasetId: distribution.value?.datasetId,
  }));

  // The query holds null for none, as it keeps no undefined
  const listedIn = useQuery({
    queryKey: computed(() => [
      'timeseries',
      'station-distribution',
      station.value,
    ]),
    queryFn: async ({ signal }) =>
      (await loadStationDistribution(station.value, signal))?.id ?? null,
    enabled: computed(() => distribution.value != null),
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
