// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { computed, type Ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { SeriesListState } from '../urlState';

interface SeriesFilterChip {
  id: string;
  text: string;
  // What removing the chip writes to the list's state
  clear: Partial<SeriesListState>;
}

/** One chip per filter of the series list that is set. */
export const useSeriesFilterChips = (state: Readonly<Ref<SeriesListState>>) => {
  const { t } = useI18n();

  const chips = computed<SeriesFilterChip[]>(() => {
    const s = state.value;
    const chip = (
      id: string,
      value: string,
      clear: Partial<SeriesListState>
    ): SeriesFilterChip => ({
      id,
      text: t(`viewers.timeseries.filters.chip.${id}`, { value }),
      clear,
    });
    const flag = (value: boolean, on: string, off: string) =>
      t(value ? on : off);
    return [
      s.q == null ? undefined : chip('q', s.q, { q: undefined }),
      s.types.length === 0
        ? undefined
        : chip('type', s.types.join(', '), { types: [] }),
      s.stations.length === 0
        ? undefined
        : chip('stations', s.stations.join(', '), { stations: [] }),
      s.periods.length === 0
        ? undefined
        : chip('period', s.periods.join(', '), { periods: [] }),
      s.active == null
        ? undefined
        : chip(
            'active',
            flag(
              s.active,
              'viewers.timeseries.series.active',
              'viewers.timeseries.series.inactive'
            ),
            { active: undefined }
          ),
      s.forecast == null
        ? undefined
        : chip(
            'forecast',
            flag(
              s.forecast,
              'viewers.timeseries.filters.forecastOnly',
              'viewers.timeseries.filters.forecastNone'
            ),
            { forecast: undefined }
          ),
      s.where == null
        ? undefined
        : chip('where', s.where, { where: undefined }),
    ].filter((c): c is SeriesFilterChip => c != null);
  });

  const clearOf = (id: string) =>
    chips.value.find((chip) => chip.id === id)?.clear ?? {};

  return { chips, clearOf };
};
