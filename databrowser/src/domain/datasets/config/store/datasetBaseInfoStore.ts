// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { acceptHMRUpdate, defineStore } from 'pinia';
import { useRouter } from 'vue-router';
import { useCatalogContextStore } from '../../../catalog/catalogContextStore';
import { useComputeRouteLocation } from '../../location/routeLocation';
import { useDatasetBaseInfo } from './datasetBaseInfo';
import { useQueryParamsCleanUp } from './utils';

export const useDatasetBaseInfoStore = defineStore(
  'datasetBaseInfoStore',
  () => {
    const router = useRouter();
    const { currentRoute } = router;
    const catalog = useCatalogContextStore();
    const routeLocation = useComputeRouteLocation(
      currentRoute,
      () => catalog.target
    );

    // Compute reactive dataset base info
    const baseInfo = useDatasetBaseInfo(routeLocation);

    // Watch datasetQuery changes and update route if:
    // - search or filters changed => jump to first page
    // - default values are part of query params => remove them from URL
    useQueryParamsCleanUp(
      baseInfo.viewKey,
      baseInfo.datasetDomain,
      baseInfo.datasetQuery
    );

    return baseInfo;
  }
);

// Add support for hot-module-reload
if (import.meta.hot) {
  import.meta.hot.accept(
    acceptHMRUpdate(useDatasetBaseInfoStore, import.meta.hot)
  );
}
