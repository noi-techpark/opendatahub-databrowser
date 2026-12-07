// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { QueryClient } from '@tanstack/vue-query';
import { Router } from 'vue-router';
import { fetchCatalogDataset } from './catalogApi';
import { computeCatalogTableLocation } from './catalogLocation';
import { catalogDatasetQueryKey, staleTime } from './useCatalog';

/**
 * Open a dataset from the selector. The dataset is requested under
 * the key the catalog route reads it from, so the route joins that request or
 * the cached answer instead of asking the catalog again.
 */
export const openCatalogDataset = (
  queryClient: QueryClient,
  router: Router,
  catalogDatasetId: string
) => {
  void queryClient.prefetchQuery({
    queryKey: catalogDatasetQueryKey(catalogDatasetId),
    queryFn: () => fetchCatalogDataset(catalogDatasetId),
    staleTime,
  });
  return router.push(computeCatalogTableLocation(catalogDatasetId));
};
