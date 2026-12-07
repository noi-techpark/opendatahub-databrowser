// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { computed, MaybeRef, ToRefs, toValue } from 'vue';
import { useCatalogContextStore } from '../../../catalog/catalogContextStore';
import { generatedBaseKey } from '../../../user/viewSettings';
import { useUserSettings } from '../../../user/userSettings';
import { useComputeDatasetLocation } from '../../location/datasetLocation';
import { useOpenApiEnhancements } from '../../view/modifiers/openApiEnhancements/openApiEnhancements';
import { useComputeViewKey } from '../../view/viewKey';
import { useDatasetConfigSourceComputations } from '../datasetConfigSource';
import { useResolveDatasetConfig } from '../load/datasetConfigResolver';
import { useObjectValueReplacer } from '../mapping/objectValueReplacer';
import { useStringReplacer } from '../mapping/stringReplacer';
import { useValueExtractor } from '../mapping/valueExtractor';
import { RouteLocation } from '../types';
import { useDatasetConfigWithUserSettings } from './datasetConfigWithUserSettings';
import { useViewSettings } from './useViewSettings';

export const useDatasetBaseInfo = (
  routeLocation: MaybeRef<ToRefs<RouteLocation>>
) => {
  // Compute route location info
  const {
    routeName,
    routeDomain,
    routePath,
    routeId,
    routeQuery,
    routeFixedQuery,
  } = toValue(routeLocation);

  // Compute view key
  const viewKey = useComputeViewKey(routeName);

  // What the catalog says about the dataset of the route
  const catalog = useCatalogContextStore();

  // The user's view settings are keyed by dataset, or by path for a
  // legacy route that no dataset matches
  const viewSettingsKey = computed(
    () => catalog.catalogDatasetId ?? toValue(routePath).join('/')
  );
  const viewSettings = useViewSettings(viewSettingsKey);

  // Resolve dataset config. A catalog route waits until its dataset is
  // known, and then only the registry decides
  const resolveParams = computed(() =>
    catalog.isSettled &&
    catalog.catalogDatasetError == null &&
    !(catalog.isCatalogRoute && catalog.targetError != null)
      ? {
          baseChoice: viewSettings.baseChoice.value,
          domain: toValue(routeDomain),
          path: toValue(routePath),
          resolution:
            catalog.catalogDatasetId == null ? undefined : catalog.resolution,
        }
      : undefined
  );
  const { isResolving, isError, datasetConfig, error } =
    useResolveDatasetConfig(resolveParams);

  // User preferred dataset language, which is stored in local storage
  // This allows the user to select a preferred language for datasets
  // and have it persist across sessions.

  const preferredLanguage = useUserSettings().getUserSettingRef(
    'preferredDatasetLanguage'
  );

  // Compute dataset location info
  const {
    datasetDomain,
    datasetPath,
    datasetQuery,
    datasetId,
    fullPath,
    pushResponseFullPath,
  } = useComputeDatasetLocation({
    datasetConfig,
    viewKey,
    routeDomain,
    routePath,
    routeId,
    routeQuery,
    routeFixedQuery,
    preferredLanguage,
  });

  // Compute dataset config with user settings
  const baseKey = computed(() =>
    viewSettings.baseChoice.value === 'generated'
      ? generatedBaseKey
      : (catalog.resolution?.key ?? `legacy:${viewSettingsKey.value}`)
  );
  const {
    datasetConfigWithUserSettings,
    baseFingerprint,
    userViewBaseChanged,
  } = useDatasetConfigWithUserSettings(
    datasetConfig,
    viewKey,
    viewSettings.activeCustomConfig,
    baseKey
  );

  // Compute base views, enhanced with OpenAPI information
  const { baseViews } = useOpenApiEnhancements(
    datasetConfigWithUserSettings,
    datasetDomain,
    datasetPath,
    viewKey
  );

  // Build params replacement facilities
  const stringifiedQuery = computed(() => toValue(datasetQuery)?.stringified);
  const stringReplacer = useStringReplacer(stringifiedQuery);
  const objectValueReplacer = useObjectValueReplacer(stringReplacer);
  const extractValueByPath = useValueExtractor(stringReplacer);

  // Compute source type
  const { isEmbeddedSource, isGeneratedSource, isUserSource } =
    useDatasetConfigSourceComputations(datasetConfigWithUserSettings);

  return {
    isLoading: computed(
      () => isResolving.value && catalog.catalogDatasetError == null
    ),
    isError: computed(
      () => isError.value || catalog.catalogDatasetError != null
    ),
    error: computed(() => catalog.catalogDatasetError ?? error.value),
    viewSettingsKey,
    viewChoice: viewSettings.choice,
    baseFingerprint,
    userViewBaseChanged,
    source: computed(() => datasetConfigWithUserSettings.value?.source),
    datasetDomain,
    datasetPath,
    datasetQuery,
    datasetId,
    fullPath,
    pushResponseFullPath,
    viewKey,
    hasConfig: computed(() => datasetConfigWithUserSettings.value != null),
    baseViews,
    description: computed(
      () => datasetConfigWithUserSettings.value?.description
    ),
    operations: computed(() => datasetConfigWithUserSettings.value?.operations),
    stringReplacer,
    objectValueReplacer,
    extractValueByPath,
    isEmbeddedSource,
    isGeneratedSource,
    isUserSource,
  };
};
