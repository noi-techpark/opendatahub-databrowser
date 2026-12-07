// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { computed } from 'vue';
import { useCatalogDatasetSummaries } from '../../catalog/useCatalog';
import { seriesCatalogDatasetsOf } from '../seriesCatalogDatasets';

// The datasets whose records are series, each with its scope
export const useSeriesCatalogDatasets = () => {
  const { data } = useCatalogDatasetSummaries();
  return computed(() => seriesCatalogDatasetsOf(data.value ?? []));
};
