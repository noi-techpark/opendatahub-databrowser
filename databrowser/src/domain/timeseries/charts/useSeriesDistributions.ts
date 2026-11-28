// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { computed } from 'vue';
import { useDistributionSummaries } from '../../catalog/useCatalog';
import { seriesDistributionsOf } from '../seriesDistributions';

// The distributions whose records are series, each with its scope
export const useSeriesDistributions = () => {
  const { data } = useDistributionSummaries();
  return computed(() => seriesDistributionsOf(data.value ?? []));
};
