// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { inject, InjectionKey, provide, ref, Ref } from 'vue';

export type ChartCursor = Ref<number | undefined>;

const chartCursorKey: InjectionKey<ChartCursor> = Symbol('chartCursor');

// Charts under the caller share one cursor, so stacked charts read the same
// moment. Pass a ref to keep the cursor elsewhere too. A chart writes it on
// every pointer move, so a writer to the URL debounces
export const provideChartCursor = (
  cursor: ChartCursor = ref<number>()
): ChartCursor => {
  provide(chartCursorKey, cursor);
  return cursor;
};

// The shared cursor, or one of the chart's own without a provider
export const useChartCursor = (): ChartCursor =>
  inject(chartCursorKey, () => ref<number>(), true);
