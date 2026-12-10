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
  CatalogDatasetTarget,
  computeCatalogDatasetTarget,
} from './catalogDatasetRoute';
import { bboxQueryKey } from './routeKeys';
import { computeRouteCatalogDatasetId } from './routeCatalogDataset';
import { pageCapabilities, pageKindOf } from './pageKind';
import { CatalogPage, isCatalogRouteName } from './routeNames';
import { familyCapabilities, resolveViewer } from './viewerLookup';
import { useDataService, useCollection, useCatalogDataset } from './useCatalog';

/**
 * What the catalog says about the dataset the current dataset route
 * shows. A path route without `catalogDatasetId` is a legacy route that no
 * dataset matched, it has no catalog context.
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

  const catalogDatasetId = computed(() =>
    computeRouteCatalogDatasetId(currentRoute.value)
  );

  const bbox = computed(() =>
    parseBbox(currentRoute.value.query[bboxQueryKey])
  );

  const {
    data: catalogDataset,
    isLoading: isCatalogDatasetLoading,
    error: catalogDatasetError,
  } = useCatalogDataset(catalogDatasetId);

  const { data: dataService, error: dataServiceError } = useDataService(
    computed(() => catalogDataset.value?.accessService)
  );

  const { data: collection } = useCollection(
    computed(() => catalogDataset.value?.collectionId)
  );

  const viewerResolution = computed(() =>
    catalogDataset.value == null
      ? undefined
      : resolveViewer(catalogDataset.value)
  );

  const viewer = computed(() =>
    viewerResolution.value?.kind === 'viewer'
      ? viewerResolution.value.viewer
      : undefined
  );

  // A path route that no dataset matched renders the configured body of
  // its domain's API family, so it offers that family's capabilities
  const capabilities = computed(() => {
    const page = pageKindOf(currentRoute.value);
    if (viewer.value != null) {
      return pageCapabilities(viewer.value, page);
    }
    const { domain } = currentRoute.value.params;
    const family =
      typeof domain === 'string' ? adapterForDomain(domain)?.id : undefined;
    return family == null ? undefined : familyCapabilities(family, page);
  });

  // The authored view of a configured body
  const resolution = computed(() =>
    catalogDataset.value == null || viewer.value?.family == null
      ? undefined
      : resolveView(viewRegistry, catalogDataset.value)
  );

  // Where the records are read from. The data service gives the endpoint that
  // is taken off the access URL, so it is awaited unless it is unavailable
  const targetOrError = computed<
    { target?: CatalogDatasetTarget } | { error: Error } | undefined
  >(() => {
    if (catalogDataset.value == null) {
      return undefined;
    }
    if (
      catalogDataset.value.accessService != null &&
      dataService.value == null &&
      dataServiceError.value == null
    ) {
      return undefined;
    }
    try {
      return {
        target: computeCatalogDatasetTarget(
          catalogDataset.value,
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

  // The dataset of the route is known, or known to be unavailable. A
  // catalog route also needs its target, because the route itself holds
  // neither path nor query of the API
  const isSettled = computed(() => {
    if (catalogDatasetId.value == null || catalogDatasetError.value != null) {
      return true;
    }
    return isCatalogRoute.value
      ? targetOrError.value != null
      : catalogDataset.value != null;
  });

  // A path route that no catalog dataset matched
  const isLegacyRoute = computed(() => catalogDatasetId.value == null);

  return {
    isCatalogRoute,
    isLegacyRoute,
    recordId,
    catalogDatasetId,
    catalogDataset,
    target,
    targetError,
    catalogDatasetError,
    isCatalogDatasetLoading,
    dataService,
    collection,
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
