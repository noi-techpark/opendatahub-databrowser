// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { storeToRefs } from 'pinia';
import { computed } from 'vue';
import { useCatalogContextStore } from '../../catalog/catalogContextStore';
import { loadSeriesDistribution } from '../../timeseries/seriesDistributions';
import { seriesScopeOf } from '../../timeseries/seriesScope';

/**
 * Where the timeseries bodies of the page read: the scope of the
 * distribution on the page, and the distribution that holds a station's
 * series. A series distribution holds its own; the series of a station
 * distribution are held by a series distribution of its dataset, found by
 * asking each one for the station.
 */
export const useSeriesSource = () => {
  const { distribution, viewer } = storeToRefs(useCatalogContextStore());

  const scope = computed(() =>
    distribution.value == null ? undefined : seriesScopeOf(distribution.value)
  );

  const holders = new Map<string, Promise<string | undefined>>();
  const holder = (scode: string): Promise<string | undefined> => {
    const own = distribution.value;
    if (own == null || scope.value == null) return Promise.resolve(undefined);
    if (viewer.value?.capabilities.charts === 'series') {
      return Promise.resolve(own.id);
    }
    const station = {
      stype: scope.value.stype,
      scode,
      datasetId: own.datasetId,
    };
    const key = JSON.stringify(station);
    let found = holders.get(key);
    if (found == null) {
      found = loadSeriesDistribution(station).then((d) => d?.id);
      found.catch(() => holders.delete(key));
      holders.set(key, found);
    }
    return found;
  };

  return { scope, holder };
};

export type SeriesSource = ReturnType<typeof useSeriesSource>;
