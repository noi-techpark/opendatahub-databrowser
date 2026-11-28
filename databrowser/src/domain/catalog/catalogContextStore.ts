// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { acceptHMRUpdate, defineStore } from 'pinia';
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { viewRegistry } from '../datasets/config/registry/viewRegistry';
import { resolveView } from '../datasets/config/registry/resolveView';
import { adapterForDomain, parseBbox } from './adapters';
import {
  DistributionTarget,
  computeDistributionTarget,
} from './distributionRoute';
import { bboxQueryKey } from './routeKeys';
import { computeRouteDistributionId } from './routeDistribution';
import { CatalogPage, isCatalogRouteName } from './routeNames';
import { familyCapabilities, resolveViewer } from './viewerLookup';
import { useDataService, useDataset, useDistribution } from './useCatalog';

/**
 * What the catalog says about the distribution the current dataset route
 * shows. A path route without `distributionId` is a legacy route that no
 * distribution matched, it has no catalog context.
 */
export const useCatalogContextStore = defineStore('catalogContext', () => {
  const { currentRoute } = useRouter();

  const isCatalogRoute = computed(() =>
    isCatalogRouteName(currentRoute.value.name)
  );

  const recordId = computed(() => {
    const { name, params } = currentRoute.value;
    return name === CatalogPage.RECORD ? String(params.recordId) : undefined;
  });

  const distributionId = computed(() =>
    computeRouteDistributionId(currentRoute.value)
  );

  const bbox = computed(() =>
    parseBbox(currentRoute.value.query[bboxQueryKey])
  );

  const {
    data: distribution,
    isLoading: isDistributionLoading,
    error: distributionError,
  } = useDistribution(distributionId);

  const { data: dataService, error: dataServiceError } = useDataService(
    computed(() => distribution.value?.accessService)
  );

  const { data: dataset } = useDataset(
    computed(() => distribution.value?.datasetId)
  );

  const viewerResolution = computed(() =>
    distribution.value == null ? undefined : resolveViewer(distribution.value)
  );

  const viewer = computed(() =>
    viewerResolution.value?.kind === 'viewer'
      ? viewerResolution.value.viewer
      : undefined
  );

  // A path route that no distribution matched renders the configured body of
  // its domain's API family, so it offers that family's capabilities
  const capabilities = computed(() => {
    if (viewer.value != null) {
      return recordId.value == null
        ? viewer.value.capabilities
        : { ...viewer.value.capabilities, ...viewer.value.recordCapabilities };
    }
    const { domain } = currentRoute.value.params;
    const family =
      typeof domain === 'string' ? adapterForDomain(domain)?.id : undefined;
    return family == null ? undefined : familyCapabilities(family);
  });

  // The authored view of a configured body
  const resolution = computed(() =>
    distribution.value == null || viewer.value?.family == null
      ? undefined
      : resolveView(viewRegistry, distribution.value)
  );

  // Where the records are read from. The data service gives the endpoint that
  // is taken off the access URL, so it is awaited unless it is unavailable
  const targetOrError = computed<
    { target?: DistributionTarget } | { error: Error } | undefined
  >(() => {
    if (distribution.value == null) {
      return undefined;
    }
    if (
      distribution.value.accessService != null &&
      dataService.value == null &&
      dataServiceError.value == null
    ) {
      return undefined;
    }
    try {
      return {
        target: computeDistributionTarget(
          distribution.value,
          dataService.value?.endpointURL
        ),
      };
    } catch (error) {
      return { error: error as Error };
    }
  });

  const target = computed(() =>
    targetOrError.value != null && 'target' in targetOrError.value
      ? targetOrError.value.target
      : undefined
  );

  const targetError = computed(() =>
    targetOrError.value != null && 'error' in targetOrError.value
      ? targetOrError.value.error
      : undefined
  );

  // The distribution of the route is known, or known to be unavailable. A
  // catalog route also needs its target, because the route itself holds
  // neither path nor query of the API
  const isSettled = computed(() => {
    if (distributionId.value == null || distributionError.value != null) {
      return true;
    }
    return isCatalogRoute.value
      ? targetOrError.value != null
      : distribution.value != null;
  });

  // A path route that no catalog distribution matched
  const isLegacyRoute = computed(() => distributionId.value == null);

  return {
    isCatalogRoute,
    isLegacyRoute,
    recordId,
    distributionId,
    distribution,
    target,
    targetError,
    distributionError,
    isDistributionLoading,
    dataService,
    dataset,
    viewerResolution,
    viewer,
    capabilities,
    resolution,
    bbox,
    isSettled,
  };
});

if (import.meta.hot) {
  import.meta.hot.accept(
    acceptHMRUpdate(useCatalogContextStore, import.meta.hot)
  );
}
