// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { storeToRefs } from 'pinia';
import { computed } from 'vue';
import { useCatalogContextStore } from '../../catalog/catalogContextStore';
import { loadSeriesCatalogDataset } from '../../timeseries/seriesCatalogDatasets';
import { seriesScopeOf } from '../../timeseries/seriesScope';

/**
 * Where the timeseries bodies of the page read: the scope of the
 * dataset on the page, and the dataset that holds a station's
 * series. A series dataset holds its own; the series of a station
 * dataset are held by a series dataset of its collection, found by
 * asking each one for the station.
 */
export const useSeriesSource = () => {
  const { catalogDataset, viewer } = storeToRefs(useCatalogContextStore());

  const scope = computed(() =>
    catalogDataset.value == null
      ? undefined
      : seriesScopeOf(catalogDataset.value)
  );

  const holders = new Map<string, Promise<string | undefined>>();
  const holder = (scode: string): Promise<string | undefined> => {
    const own = catalogDataset.value;
    if (own == null || scope.value == null) return Promise.resolve(undefined);
    if (viewer.value?.capabilities.charts === 'series') {
      return Promise.resolve(own.id);
    }
    const station = {
      stype: scope.value.stype,
      scode,
      collectionId: own.collectionId,
    };
    const key = JSON.stringify(station);
    let found = holders.get(key);
    if (found == null) {
      found = loadSeriesCatalogDataset(station).then((d) => d?.id);
      found.catch(() => holders.delete(key));
      holders.set(key, found);
    }
    return found;
  };

  return { scope, holder };
};

export type SeriesSource = ReturnType<typeof useSeriesSource>;
