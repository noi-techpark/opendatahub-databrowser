// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { computed } from 'vue';
import { catalogToolId } from '../../config/utils';
import { useUserSettings } from '../user/userSettings';
import { buildDatasetOptions } from './datasetOptions';
import {
  useDatasetSummaries,
  useDistributionSummaries,
  useTools,
} from './useCatalog';

/**
 * The two levels of the dataset selector, read from the catalog.
 */
export const useDatasetOptions = () => {
  const distributions = useDistributionSummaries();
  const datasets = useDatasetSummaries();
  const tools = useTools();
  const language = useUserSettings().getUserSettingRef(
    'preferredDatasetLanguage'
  );

  const options = computed(() =>
    distributions.data.value == null || datasets.data.value == null
      ? []
      : buildDatasetOptions(
          datasets.data.value,
          distributions.data.value,
          // The alternatives are a convenience, the selector works without them
          tools.data.value ?? [],
          language.value,
          catalogToolId
        )
  );

  return {
    options,
    isLoading: computed(
      () => distributions.isLoading.value || datasets.isLoading.value
    ),
    error: computed(() => distributions.error.value ?? datasets.error.value),
  };
};
