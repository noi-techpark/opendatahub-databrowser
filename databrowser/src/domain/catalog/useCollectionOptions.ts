// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { computed } from 'vue';
import { catalogToolId } from '../../config/utils';
import { useUserSettings } from '../user/userSettings';
import { buildCollectionOptions } from './collectionOptions';
import {
  useCollectionSummaries,
  useCatalogDatasetSummaries,
  useTools,
} from './useCatalog';

/**
 * The two levels of the collection selector, read from the catalog.
 */
export const useCollectionOptions = () => {
  const catalogDatasets = useCatalogDatasetSummaries();
  const collections = useCollectionSummaries();
  const tools = useTools();
  const language = useUserSettings().getUserSettingRef(
    'preferredDatasetLanguage'
  );

  const options = computed(() =>
    catalogDatasets.data.value == null || collections.data.value == null
      ? []
      : buildCollectionOptions(
          collections.data.value,
          catalogDatasets.data.value,
          // The alternatives are a convenience, the selector works without them
          tools.data.value ?? [],
          language.value,
          catalogToolId
        )
  );

  return {
    options,
    isLoading: computed(
      () => catalogDatasets.isLoading.value || collections.isLoading.value
    ),
    error: computed(
      () => catalogDatasets.error.value ?? collections.error.value
    ),
  };
};
