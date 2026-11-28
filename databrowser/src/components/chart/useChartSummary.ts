// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { computed } from 'vue';
import type { ChartProps } from './chartProps';
import type { SummaryRow } from './entries';
import { formatNumber, formatValue, legendText, summarize } from './labels';
import { countInRange } from './lines';
import { formatDateTime } from '../utils/dateTime';
import type { ChartLayout } from './useChartLayout';
import type { ChartSeriesModel } from './useChartSeries';
import { useChartText } from './useChartText';

/** The words around the plot: counts, hidden units and the table of figures. */
export const useChartSummary = (
  props: ChartProps,
  series: ChartSeriesModel,
  layout: ChartLayout
) => {
  const { t, translate, locale } = useChartText();
  const { drawnEntries, groups } = series;

  const hiddenNames = computed(() =>
    groups.value.hidden
      .map((s) => legendText(s, t).name)
      .join(t('components.chart.separator', {}))
  );

  const countText = computed(() => {
    const count = drawnEntries.value.reduce(
      (sum, e) => sum + countInRange(e.series.points, props.range),
      0
    );
    const named = { count: formatNumber(count, locale.value, 0) };
    return layout.lines.value.some((l) => l.decimated)
      ? translate('components.chart.valuesDecimated', named, count)
      : translate('components.chart.values', named, count);
  });

  const summaryCaption = computed(() =>
    t('components.chart.table.caption', {
      from: formatDateTime(props.range.from),
      to: formatDateTime(props.range.to),
    })
  );

  const summaryRows = computed<SummaryRow[]>(() =>
    drawnEntries.value.map((e) => {
      const summary = summarize(e.series, props.range);
      const label = legendText(e.series, t).name;
      if (summary == null) {
        return {
          key: e.series.key,
          label,
          count: '0',
          range: '–',
          latest: '–',
        };
      }
      const unit = e.series.kind === 'number' ? e.series.unit : '';
      const show = (v: number | string) =>
        typeof v === 'number' ? formatValue(v, unit, locale.value) : v;
      return {
        key: e.series.key,
        label,
        count: formatNumber(summary.count, locale.value, 0),
        range:
          summary.kind === 'number'
            ? t('components.chart.table.between', {
                min: show(summary.min),
                max: show(summary.max),
              })
            : summary.values.join(', '),
        latest: t('components.chart.table.latestAt', {
          value: show(summary.latest.value),
          time: formatDateTime(summary.latest.t),
        }),
      };
    })
  );

  return { hiddenNames, countText, summaryCaption, summaryRows };
};
