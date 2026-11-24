// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { QueryClient } from '@tanstack/vue-query';
import { Router } from 'vue-router';
import { fetchDistribution } from './catalogApi';
import { computeCatalogTableLocation } from './catalogLocation';
import { distributionQueryKey, staleTime } from './useCatalog';

/**
 * Open a distribution from the selector. The distribution is requested under
 * the key the catalog route reads it from, so the route joins that request or
 * the cached answer instead of asking the catalog again.
 */
export const openDistribution = (
  queryClient: QueryClient,
  router: Router,
  distributionId: string
) => {
  void queryClient.prefetchQuery({
    queryKey: distributionQueryKey(distributionId),
    queryFn: () => fetchDistribution(distributionId),
    staleTime,
  });
  return router.push(computeCatalogTableLocation(distributionId));
};
