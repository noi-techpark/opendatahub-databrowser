// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { storeToRefs } from 'pinia';
import { computed, MaybeRef, toValue } from 'vue';
import { RouteLocationNamedRaw, useRouter } from 'vue-router';
import { DatasetPage } from '../../../../routes';
import { computeAccessLocation } from '../../../catalog/accessLocation';
import { useCatalogContextStore } from '../../../catalog/catalogContextStore';
import { catalogDatasetIdQueryKey } from '../../../catalog/routeKeys';
import { useDatasetBaseInfoStore } from '../../config/store/datasetBaseInfoStore';
import { useDatasetQueryStore } from '../../location/store/datasetQueryStore';

export const usePathsForCurrentRoute = () => {
  const { buildPath, buildPathForId } = initPathBuilder();

  const detailViewPath = computed<RouteLocationNamedRaw>(() =>
    buildPath(DatasetPage.DETAIL)
  );
  const rawViewPath = computed<RouteLocationNamedRaw>(() =>
    buildPath(DatasetPage.RAW)
  );
  const editViewPath = computed<RouteLocationNamedRaw>(() =>
    buildPath(DatasetPage.EDIT)
  );
  const tableViewPath = computed<RouteLocationNamedRaw>(() =>
    buildPath(DatasetPage.TABLE, false)
  );
  const newViewPath = computed<RouteLocationNamedRaw>(() =>
    buildPath(DatasetPage.NEW, false)
  );

  const detailViewPathForId = (id: MaybeRef<string>) =>
    computed<RouteLocationNamedRaw>(() =>
      buildPathForId(DatasetPage.DETAIL, toValue(id))
    );
  const rawViewPathForId = (id: MaybeRef<string>) =>
    computed<RouteLocationNamedRaw>(() =>
      buildPathForId(DatasetPage.RAW, toValue(id))
    );
  const editViewPathForId = (id: MaybeRef<string>) =>
    computed<RouteLocationNamedRaw>(() =>
      buildPathForId(DatasetPage.EDIT, toValue(id))
    );
  const tableViewPathForId = (id: MaybeRef<string>) =>
    computed<RouteLocationNamedRaw>(() =>
      buildPathForId(DatasetPage.TABLE, toValue(id), false)
    );
  const newViewPathForId = (id: MaybeRef<string>) =>
    computed<RouteLocationNamedRaw>(() =>
      buildPathForId(DatasetPage.NEW, toValue(id), false)
    );

  return {
    detailViewPath,
    rawViewPath,
    editViewPath,
    tableViewPath,
    newViewPath,
    detailViewPathForId,
    rawViewPathForId,
    editViewPathForId,
    tableViewPathForId,
    newViewPathForId,
  };
};

const initPathBuilder = () => {
  const { catalogDataset } = storeToRefs(useCatalogContextStore());
  const { datasetDomain, datasetPath } = storeToRefs(useDatasetBaseInfoStore());
  const currentLanguage = useDatasetQueryStore().handle('language');
  const router = useRouter();

  const buildPath = (
    name: string,
    preserveHash: boolean = true
  ): RouteLocationNamedRaw => ({
    name: name,
    // A catalog route holds no path parameters, the path routes need them
    params: {
      domain: datasetDomain.value ?? '',
      pathSegments: datasetPath.value ?? [],
    },
    query: {
      ...(catalogDataset.value == null
        ? {}
        : computeAccessLocation(catalogDataset.value.accessURL).query),
      ...(catalogDataset.value == null
        ? {}
        : { [catalogDatasetIdQueryKey]: catalogDataset.value.id }),
      language: currentLanguage.value,
    },
    hash: preserveHash ? router.currentRoute.value.hash : undefined,
  });

  const buildPathForId = (
    name: string,
    id: string,
    preserveHash: boolean = true
  ) => {
    const path = buildPath(name, preserveHash);
    return { ...path, params: { ...path.params, id } };
  };

  return { buildPath, buildPathForId };
};
