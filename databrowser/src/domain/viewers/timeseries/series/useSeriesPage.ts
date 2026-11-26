// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { computed, MaybeRef, ref, toValue, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import type { ChartSeries } from '@/components/chart/types';
import {
  clampRange,
  currentMinute,
  presetsFor,
  RangeSelection,
  resolveSelection,
  selectionToken,
} from '../../../timeseries/ranges';
import { HistoryPoint, parseHistoryRows } from '../../../timeseries/rows';
import { SeriesInfo, seriesInfo } from '../../../timeseries/seriesInfo';
import {
  baseRef,
  parseSeriesKey,
  SeriesRef,
  seriesKey,
} from '../../../timeseries/seriesKey';
import { historyUrl } from '../../../timeseries/timeseriesApi';
import { errorReason } from '../../../timeseries/timeseriesErrors';
import {
  useHistoryPage,
  useLatestRows,
  useSeriesHistories,
} from '../../../timeseries/useTimeseries';
import {
  decodeSeriesPage,
  encodeSeriesPage,
  SeriesPageState,
} from '../urlState';

const toChartSeries = (
  info: SeriesInfo,
  points: readonly HistoryPoint[],
  styleIndex: number
): ChartSeries => {
  const base = {
    key: info.key,
    label: info.ref.leaf ?? info.dataType,
    forecast: info.forecast,
    period: info.ref.mperiod,
    styleIndex,
  };
  return info.kind === 'string'
    ? {
        ...base,
        kind: 'string',
        points: points.filter(
          (p): p is { t: number; value: string } => typeof p.value === 'string'
        ),
      }
    : {
        ...base,
        kind: 'number',
        unit: info.unit,
        points: points.filter(
          (p): p is { t: number; value: number } => typeof p.value === 'number'
        ),
      };
};

/**
 * The page of one series or leaf: its latest value, its history over the
 * range of the address and, for a JSON series, the history of its ticked
 * leaves.
 */
export const useSeriesPage = (seriesRef: MaybeRef<SeriesRef>) => {
  const route = useRoute();
  const router = useRouter();
  const { t } = useI18n();

  const key = computed(() => seriesKey(toValue(seriesRef)));
  const state = computed(() => decodeSeriesPage(route.query, key.value));

  const write = (patch: Partial<SeriesPageState>, replace = false) => {
    const query = { ...route.query };
    delete query.t;
    delete query.tab;
    delete query.lv;
    return (replace ? router.replace : router.push)({
      query: { ...query, ...encodeSeriesPage({ ...state.value, ...patch }) },
    });
  };

  const base = computed(() => baseRef(toValue(seriesRef)));
  const latest = useLatestRows(
    computed(() => ({
      stype: base.value.stype,
      filters: {
        types: [base.value.tname],
        stations: [base.value.scode],
        periods: [base.value.mperiod],
      },
      limit: 1,
    }))
  );
  const summary = computed(() =>
    latest.data.value?.rows.find((row) => row.key === seriesKey(base.value))
  );
  const info = computed(() => seriesInfo(toValue(seriesRef), summary.value));
  // The range waits for the latest value, which says whether it is a forecast
  const known = computed(() => !latest.isPending.value);

  const defaultRange = computed<RangeSelection>(() => ({
    kind: 'preset',
    id: info.value.forecast ? 'around24h' : '24h',
  }));
  const selection = computed(() => state.value.range ?? defaultRange.value);
  const now = ref(currentMinute());
  watch(
    () => selectionToken(selection.value),
    () => {
      now.value = currentMinute();
    }
  );
  const clamp = computed(() =>
    clampRange(resolveSelection(selection.value, now.value))
  );
  const range = computed(() => (known.value ? clamp.value.range : undefined));

  // The series' own request: drawn unless it is JSON, and shown on the JSON tab
  const isJson = computed(() => info.value.kind === 'json');
  const own = useHistoryPage(
    computed(() =>
      !isJson.value || state.value.tab === 'json'
        ? toValue(seriesRef)
        : undefined
    ),
    range
  );

  const leafRefs = computed(() =>
    isJson.value
      ? state.value.leaves
          .map(parseSeriesKey)
          .filter((ref): ref is SeriesRef => ref != null)
      : []
  );
  const leafHistories = useSeriesHistories(leafRefs, range);

  const errorText = (err: unknown) =>
    t(`timeseries.errors.${errorReason(err)}`);

  const chart = computed(() => {
    if (!isJson.value) {
      const points = own.data.value
        ? parseHistoryRows(own.data.value.data, toValue(seriesRef).leaf)
        : [];
      return {
        series: [toChartSeries(info.value, points, 0)],
        loading: !known.value || own.isPending.value,
        error: own.error.value == null ? undefined : errorText(own.error.value),
      };
    }
    const results = leafHistories.value;
    const failed = results.find((r) => r.error != null)?.error;
    return {
      series: leafRefs.value.map((ref, i) =>
        toChartSeries(seriesInfo(ref, summary.value), results[i]?.data ?? [], i)
      ),
      loading: results.some((r) => r.isPending),
      error: failed == null ? undefined : errorText(failed),
    };
  });

  return {
    key,
    state,
    write,
    info,
    summary,
    summaryError: latest.error,
    selection,
    presets: computed(() => presetsFor({ forecast: info.value.forecast })),
    range,
    resolvedRange: computed(() => clamp.value.range),
    clamped: computed(() => clamp.value.clamped),
    now,
    chart,
    page: own,
    requestUrl: computed(() =>
      range.value == null
        ? undefined
        : historyUrl(toValue(seriesRef), range.value)
    ),
  };
};
