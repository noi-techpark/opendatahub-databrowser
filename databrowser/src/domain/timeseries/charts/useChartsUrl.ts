// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { watchDebounced } from '@vueuse/core';
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { provideChartCursor } from 'opendatahub-vue-design';
import { urlBudget } from 'opendatahub-vue-design/url-state';
import { withForeignKeys } from '../../address/foreignKeys';
import { ChartsPageName } from '../chartsRoute';
import {
  ChartsState,
  decodeChartsState,
  encodeChartsState,
  ownsChartsStateKey,
} from '../chartsUrlState';
import {
  AddSeriesState,
  decodeAddSeries,
  encodeAddSeries,
  ownsAddSeriesKey,
} from './addSeries/addSeriesUrlState';

const VALUE_ROW_KEY = 'vr';

const CURSOR_DEBOUNCE_MS = 300;

const ownsKey = (key: string) =>
  ownsChartsStateKey(key) || ownsAddSeriesKey(key) || key === VALUE_ROW_KEY;

const sameState = (a: ChartsState, b: ChartsState) =>
  JSON.stringify(encodeChartsState(a)) === JSON.stringify(encodeChartsState(b));

export interface ChartsWrite {
  state?: ChartsState;
  addSeries?: AddSeriesState | null;
  valueRow?: boolean;
}

/**
 * The address of the charts page: its state, the Add series panel, the line of values
 * and the cursor, read from the query and written back, and whether it is
 * too long to share. The cursor moves
 * without redrawing, and reaches the address debounced.
 */
export const useChartsUrl = () => {
  const route = useRoute();
  const router = useRouter();

  // The charts and the panel keep their value while only the cursor moves
  // in the address, so a cursor write redraws nothing
  const state = computed<ChartsState>((previous) => {
    const next = decodeChartsState({ ...route.query, x: undefined });
    return previous != null && sameState(previous, next) ? previous : next;
  });
  const urlCursor = computed(() => decodeChartsState(route.query).cursor);
  const addSeriesState = computed<AddSeriesState | undefined>((previous) => {
    const next = decodeAddSeries(route.query);
    return JSON.stringify(previous) === JSON.stringify(next) ? previous : next;
  });

  // `vr=1`: the line of values under each legend also on a desktop, where
  // the tooltip reads them; a phone always shows it
  const valueRow = computed(() => route.query[VALUE_ROW_KEY] === '1');

  const cursor = provideChartCursor(ref(decodeChartsState(route.query).cursor));

  const write = (next: ChartsWrite, replace = false) => {
    const query = withForeignKeys(route.query, ownsKey, {
      ...encodeChartsState({
        cursor: cursor.value,
        ...(next.state ?? state.value),
      }),
      ...encodeAddSeries(
        next.addSeries === undefined
          ? addSeriesState.value
          : (next.addSeries ?? undefined)
      ),
      ...((next.valueRow ?? valueRow.value) ? { [VALUE_ROW_KEY]: '1' } : {}),
    });
    return (replace ? router.replace : router.push)({
      name: ChartsPageName,
      query,
    });
  };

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

  // Past the budget some proxies and chat apps cut the link, so a shared
  // address may no longer open the same charts
  const overflow = computed(
    () =>
      window.location.origin.length +
        router.resolve(route.fullPath).href.length >
      urlBudget
  );

  return {
    state,
    addSeriesState,
    valueRow,
    overflow,
    write,
  };
};
