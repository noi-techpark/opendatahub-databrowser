// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { ChartsState } from '../chartsUrlState';
import {
  addPanel,
  moveSeries,
  PlacedSeries,
  placeSeries,
  PlacementTarget,
  removePanel,
  UnitOf,
  removeSeries,
  setHidden,
  setShowGaps,
  shiftPanel,
} from '../placement';
import { presetsFor, RangeSelection } from '../ranges';
import { errorReason } from '../timeseriesErrors';
import { panelViews, railCards, type ChartsModel } from './chartsPanels';
import type { AddSeriesState } from './addSeries/addSeriesUrlState';
import { useChartsRange } from './useChartsRange';
import { useChartsSeries } from './useChartsSeries';
import { useChartsUrl } from './useChartsUrl';

/**
 * The charts page: its address, its range, the series it draws and what the
 * panels and the rail show of them, with the changes a person makes.
 */
export const useChartsPage = () => {
  const { t } = useI18n();
  const { state, addSeriesState, valueRow, overflow, write } = useChartsUrl();
  const range = useChartsRange(computed(() => state.value.range));
  const series = useChartsSeries(state, range.range);

  const model = computed<ChartsModel>(() => ({
    panels: state.value.panels,
    styleOf: series.styleOf.value,
    infos: series.infos.value,
    homeless: series.homeless.value,
    historyOf: series.historyOf.value,
    catalogDatasetOf: series.catalogDatasetOf,
    errorText: (err) => t(`timeseries.errors.${errorReason(err)}`),
  }));

  const unitOf: UnitOf = (key) => {
    const info = series.infos.value.get(key);
    return info?.kind === 'number' ? info.unit : undefined;
  };

  const setPanels = (panels: ChartsState['panels']) =>
    write({ state: { ...state.value, panels } });

  return {
    state,
    addSeriesState,
    unitOf,
    range: range.range,
    selection: range.selection,
    clamped: range.clamped,
    now: range.now,
    valueRow,
    overflow,
    setValueRow: (on: boolean) => write({ valueRow: on }, true),
    presets: computed(() =>
      presetsFor({
        forecast: [...series.infos.value.values()].some(
          (info) => info.forecast
        ),
      })
    ),
    panels: computed(() => panelViews(model.value)),
    cards: computed(() => railCards(model.value)),
    keys: series.keys,
    setRange: (selection: RangeSelection) =>
      write({ state: { ...state.value, range: selection } }),
    addSeries: (added: readonly PlacedSeries[], target: PlacementTarget) =>
      write({
        state: {
          ...state.value,
          panels: placeSeries(state.value.panels, added, unitOf, target),
        },
      }),
    removeSeries: (key: string) =>
      setPanels(removeSeries(state.value.panels, key)),
    moveSeries: (key: string, to: string | 'new') =>
      setPanels(moveSeries(state.value.panels, key, to)),
    addPanel: () => setPanels(addPanel(state.value.panels)),
    removePanel: (id: string) => setPanels(removePanel(state.value.panels, id)),
    shiftPanel: (id: string, by: -1 | 1) =>
      setPanels(shiftPanel(state.value.panels, id, by)),
    // A view setting like the line of values: it replaces the address
    hideSeries: (id: string, keys: string[]) =>
      write(
        {
          state: {
            ...state.value,
            panels: setHidden(state.value.panels, id, keys),
          },
        },
        true
      ),
    showGaps: (id: string, show: boolean) =>
      write(
        {
          state: {
            ...state.value,
            panels: setShowGaps(state.value.panels, id, show),
          },
        },
        true
      ),
    setAddSeries: (next: AddSeriesState | null) =>
      write({ addSeries: next }, true),
  };
};
