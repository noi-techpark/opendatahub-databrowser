// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { watchDebounced } from '@vueuse/core';
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import type { ChartSeries } from '@/components/chart/types';
import { provideChartCursor } from '@/components/chart/useChartCursor';
import { ChartsPageName, decodeSent, sentQuery } from '../chartsRoute';
import {
  ChartsState,
  decodeChartsState,
  encodeChartsState,
} from '../chartsUrlState';
import { CsvSeries } from '../csv';
import {
  addPanel,
  moveSeries,
  PlacedSeries,
  placeSeries,
  PlacementTarget,
  removePanel,
  removeSeries,
  shiftPanel,
} from '../placement';
import {
  clampRange,
  currentMinute,
  presetsFor,
  RangeSelection,
  resolveSelection,
  selectionToken,
} from '../ranges';
import { HistoryPoint, SeriesSummary } from '../rows';
import { SeriesInfo, seriesInfo } from '../seriesInfo';
import { baseRef, parseSeriesKey, SeriesRef, seriesKey } from '../seriesKey';
import { errorReason } from '../timeseriesErrors';
import { useSeriesHistories, useStationsLatest } from '../useTimeseries';
import { decodePicker, encodePicker, PickerState } from './pickerUrlState';

export interface RailCard {
  info: SeriesInfo;
  panelId: string;
  panelIndex: number;
  styleIndex: number;
}

export interface PanelView {
  id: string;
  index: number;
  units: string[];
  series: ChartSeries[];
  csv: CsvSeries[];
  loading: boolean;
  // Every series failed: the chart shows this instead
  error?: string;
  // Some series failed, worded with their labels
  failed: string[];
  // JSON series, drawn only by their leaves
  notDrawn: string[];
}

const VALUE_ROW_KEY = 'vr';

const DEFAULT_RANGE: RangeSelection = { kind: 'preset', id: '24h' };
const CURSOR_DEBOUNCE_MS = 300;

const sameState = (a: ChartsState, b: ChartsState) =>
  JSON.stringify(encodeChartsState(a)) === JSON.stringify(encodeChartsState(b));

const uniqueStations = (refs: readonly SeriesRef[]) => {
  const seen = new Map<string, { stype: string; scode: string }>();
  for (const { stype, scode } of refs) {
    seen.set(`${stype}~${scode}`, { stype, scode });
  }
  return [...seen.values()];
};

const kindOf = (info: SeriesInfo, points: readonly HistoryPoint[]) =>
  info.kind ?? (typeof points[0]?.value === 'string' ? 'string' : 'number');

const toChartSeries = (
  info: SeriesInfo,
  points: readonly HistoryPoint[],
  styleIndex: number
): ChartSeries => {
  const base = {
    key: info.key,
    label: info.label,
    detail: info.stationName ?? info.ref.scode,
    forecast: info.forecast,
    period: info.ref.mperiod,
    styleIndex,
  };
  return kindOf(info, points) === 'string'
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
 * The charts page: its state read from and written to the address, the
 * latest value of every station it shows and the history of every series.
 */
export const useChartsPage = () => {
  const route = useRoute();
  const router = useRouter();
  const { t } = useI18n();

  // The charts and the picker keep their value while only the cursor moves
  // in the address, so a cursor write redraws nothing
  const state = computed<ChartsState>((previous) => {
    const next = decodeChartsState({ ...route.query, x: undefined });
    return previous != null && sameState(previous, next) ? previous : next;
  });
  const urlCursor = computed(() => decodeChartsState(route.query).cursor);
  const picker = computed<PickerState | undefined>((previous) => {
    const next = decodePicker(route.query);
    return JSON.stringify(previous) === JSON.stringify(next) ? previous : next;
  });

  // `vr=1`: the line of values under each legend also on a desktop, where
  // the tooltip reads them; a phone always shows it
  const valueRow = computed(() => route.query[VALUE_ROW_KEY] === '1');

  const cursor = provideChartCursor(ref(decodeChartsState(route.query).cursor));

  const write = (
    next: {
      state?: ChartsState;
      picker?: PickerState | null;
      sent?: number;
      valueRow?: boolean;
    },
    replace = false
  ) => {
    const query = {
      ...encodeChartsState({
        cursor: cursor.value,
        ...(next.state ?? state.value),
      }),
      ...encodePicker(
        next.picker === undefined ? picker.value : (next.picker ?? undefined)
      ),
      ...sentQuery(next.sent ?? 0),
      ...((next.valueRow ?? valueRow.value) ? { [VALUE_ROW_KEY]: '1' } : {}),
    };
    return (replace ? router.replace : router.push)({
      name: ChartsPageName,
      query,
    });
  };

  const setPanels = (panels: ChartsState['panels']) =>
    write({ state: { ...state.value, panels } });

  // Range: a preset is resolved when it is chosen, so it stays put
  const selection = computed(() => state.value.range ?? DEFAULT_RANGE);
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
  const range = computed(() => clamp.value.range);
  const setRange = (range: RangeSelection) =>
    write({ state: { ...state.value, range } });

  watch(urlCursor, (x) => {
    if (x !== cursor.value) cursor.value = x;
  });
  watchDebounced(
    cursor,
    (x) => {
      if (x !== urlCursor.value) {
        write({ state: { ...state.value, cursor: x } }, true);
      }
    },
    { debounce: CURSOR_DEBOUNCE_MS }
  );

  // Series and their latest values
  const keys = computed(() => state.value.panels.flatMap((p) => p.keys));
  const refs = computed(() =>
    keys.value
      .map(parseSeriesKey)
      .filter((ref): ref is SeriesRef => ref != null)
  );
  const stations = computed(() => uniqueStations(refs.value));
  const latest = useStationsLatest(stations);
  // A series is drawn once its latest value says it is not JSON, or once
  // its station could not be read
  const settled = computed(
    () =>
      new Set(
        stations.value
          .filter((_, i) => latest.value[i]?.isPending === false)
          .map(({ stype, scode }) => `${stype}~${scode}`)
      )
  );
  const summaries = computed(() => {
    const byKey = new Map<string, SeriesSummary>();
    for (const result of latest.value) {
      for (const summary of result.data ?? []) byKey.set(summary.key, summary);
    }
    return byKey;
  });
  const infos = computed(
    () =>
      new Map(
        refs.value.map((ref) => {
          const info = seriesInfo(
            ref,
            summaries.value.get(seriesKey(baseRef(ref)))
          );
          return [info.key, info];
        })
      )
  );

  const drawn = computed(() =>
    refs.value.filter(
      (ref) =>
        settled.value.has(`${ref.stype}~${ref.scode}`) &&
        infos.value.get(seriesKey(ref))?.kind !== 'json'
    )
  );
  const histories = useSeriesHistories(drawn, range);
  const historyOf = computed(
    () =>
      new Map(drawn.value.map((ref, i) => [seriesKey(ref), histories.value[i]]))
  );

  const errorText = (err: unknown) =>
    t(`timeseries.errors.${errorReason(err)}`);

  const panels = computed<PanelView[]>(() =>
    state.value.panels.map((panel, index) => {
      const view: PanelView = {
        id: panel.id,
        index,
        units: [],
        series: [],
        csv: [],
        loading: false,
        failed: [],
        notDrawn: [],
      };
      let lastError: unknown;
      for (const key of panel.keys) {
        const info = infos.value.get(key);
        if (info == null) continue;
        const history = historyOf.value.get(key);
        if (history == null) {
          if (info.kind === 'json') view.notDrawn.push(info.label);
          else view.loading = true;
          continue;
        }
        if (history.isPending) view.loading = true;
        if (history.error != null) {
          lastError = history.error;
          view.failed.push(
            `${info.label}, ${info.stationName ?? info.ref.scode}: ${errorText(history.error)}`
          );
          continue;
        }
        const points = history.data ?? [];
        const series = toChartSeries(info, points, keys.value.indexOf(key));
        view.series.push(series);
        if (series.kind === 'number' && !view.units.includes(series.unit)) {
          view.units.push(series.unit);
        }
        view.csv.push({
          key,
          label: info.label,
          station: info.stationName,
          unit: info.unit,
          points,
        });
      }
      if (view.series.length === 0 && lastError != null) {
        view.error = errorText(lastError);
        view.failed = [];
      }
      return view;
    })
  );

  const cards = computed<RailCard[]>(() =>
    state.value.panels.flatMap((panel, panelIndex) =>
      panel.keys.flatMap((key) => {
        const info = infos.value.get(key);
        return info == null
          ? []
          : [
              {
                info,
                panelId: panel.id,
                panelIndex,
                styleIndex: keys.value.indexOf(key),
              },
            ];
      })
    )
  );

  const unitOf = (key: string) => {
    const info = infos.value.get(key);
    return info?.kind === 'number' ? info.unit : undefined;
  };

  const presets = computed(() =>
    presetsFor({
      forecast: [...infos.value.values()].some((info) => info.forecast),
    })
  );

  return {
    state,
    picker,
    range,
    selection,
    clamped: computed(() => clamp.value.clamped),
    sent: computed(() => decodeSent(route.query)),
    valueRow,
    setValueRow: (on: boolean) => write({ valueRow: on }, true),
    dismissSent: () => write({}, true),
    presets,
    now,
    panels,
    cards,
    keys,
    setRange,
    // More than the page holds: it says how many were asked for
    addSeries: (series: readonly PlacedSeries[], target: PlacementTarget) => {
      const asked = new Set([...keys.value, ...series.map((s) => s.key)]);
      return write({
        state: {
          ...state.value,
          panels: placeSeries(state.value.panels, series, unitOf, target),
        },
        sent: asked.size,
      });
    },
    removeSeries: (key: string) =>
      setPanels(removeSeries(state.value.panels, key)),
    moveSeries: (key: string, to: string | 'new') =>
      setPanels(moveSeries(state.value.panels, key, to)),
    addPanel: () => setPanels(addPanel(state.value.panels)),
    removePanel: (id: string) => setPanels(removePanel(state.value.panels, id)),
    shiftPanel: (id: string, by: -1 | 1) =>
      setPanels(shiftPanel(state.value.panels, id, by)),
    setPicker: (next: PickerState | null) => write({ picker: next }, true),
  };
};
