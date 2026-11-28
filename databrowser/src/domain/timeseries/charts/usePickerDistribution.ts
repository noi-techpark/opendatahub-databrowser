// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { computed, type Ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { pickLocalized } from '../../catalog/localized';
import { parseChartKey } from '../chartKey';
import type { PickerState } from './pickerUrlState';
import { useSeriesDistributions } from './useSeriesDistributions';

/**
 * The distributions the picker offers, titled and sorted, and the one it
 * lists: the chosen one, else that of the first series shown that names one,
 * else the first.
 */
export const usePickerDistribution = (
  picker: Ref<PickerState>,
  shown: Ref<string[]>
) => {
  const { locale } = useI18n();
  const seriesDistributions = useSeriesDistributions();

  const distributions = computed(() =>
    seriesDistributions.value
      .map((d) => ({
        ...d,
        title: pickLocalized(d.title, locale.value) ?? d.id,
      }))
      .sort((a, b) => a.title.localeCompare(b.title))
  );

  const distribution = computed(() => {
    const all = distributions.value;
    const shownId = shown.value
      .map((key) => parseChartKey(key)?.distribution)
      .find((id) => id != null);
    return (
      all.find((d) => d.id === picker.value.distribution) ??
      all.find((d) => d.id === shownId) ??
      all[0]
    );
  });

  return { distributions, distribution };
};
