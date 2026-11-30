// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { SeriesSparklineLabels } from 'opendatahub-vue-design';
import { computed } from 'vue';
import { useChartText } from './useChartText';

/**
 * What every SeriesSparkline of the databrowser is given besides its data:
 * the `components.chart` messages as its labels, and the locale. Bind it with
 * `v-bind`; the labels follow the locale.
 */
export const useSparklineText = () => {
  const { message, locale } = useChartText();

  const labels = computed<SeriesSparklineLabels>(() => ({
    description: message('sparkline', 'label', 'min', 'max', 'latest'),
    empty: message('sparklineEmpty'),
    failed: message('sparklineFailed'),
  }));

  return computed(() => ({ labels: labels.value, locale: locale.value }));
};
