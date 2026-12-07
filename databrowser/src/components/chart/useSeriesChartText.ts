// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { SeriesChartLabels } from 'opendatahub-vue-design';
import { computed } from 'vue';
import { formatDateTime } from '../utils/dateTime';
import { useChartText } from './useChartText';

/**
 * What every SeriesChart of the databrowser is given besides its data: the
 * `components.chart` messages as its labels, the locale, and the one form in
 * which the databrowser writes a moment. Bind it with `v-bind`; the labels
 * follow the locale.
 */
export const useSeriesChartText = () => {
  const { message, locale } = useChartText();

  const labels = computed<SeriesChartLabels>(() => ({
    hint: message('hint'),
    cursorLabel: message('cursorLabel'),
    cursorValue: message('cursorValue', 'time', 'readings'),
    reading: message('reading', 'name', 'value'),
    separator: message('separator'),
    loading: message('loading'),
    noSeries: message('noSeries'),
    noValues: message('noValues'),
    legendForecast: message('legend.forecast', 'label'),
    legendDetail: message('legend.detail', 'label', 'detail'),
    legendUnit: message('legend.unit', 'name', 'unit'),
    legendRange: message('legend.range', 'min', 'max'),
    now: message('now'),
    valueOne: message('valueOne', 'count'),
    valueOther: message('valueOther', 'count'),
    valueDecimatedOne: message('valueDecimatedOne', 'count'),
    valueDecimatedOther: message('valueDecimatedOther', 'count'),
    hiddenUnits: message('hiddenUnits', 'series'),
    bandSpan: message('bandSpan', 'value', 'from', 'to'),
    tableCaption: message('table.caption', 'from', 'to'),
    tableSeries: message('table.series'),
    tableCount: message('table.count'),
    tableRange: message('table.range'),
    tableLatest: message('table.latest'),
    tableBetween: message('table.between', 'min', 'max'),
    tableLatestAt: message('table.latestAt', 'value', 'time'),
    tooltipWithDetail: message('tooltip.withDetail', 'detail', 'value'),
    tooltipValue: message('tooltip.value', 'value'),
    tooltipMore: message('tooltip.more', 'count'),
    heldValue: message('heldValue', 'value', 'time'),
    legendLabel: message('legend.label'),
    legendFilter: message('legend.filter'),
    legendNone: message('legend.none'),
    legendShown: message('legend.shown', 'shown', 'count'),
    legendShowAll: message('legend.showAll'),
  }));

  return computed(() => ({
    labels: labels.value,
    locale: locale.value,
    formatDateTime,
  }));
};
