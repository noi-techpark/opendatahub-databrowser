// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { computed, type Ref } from 'vue';
import { useI18n } from 'vue-i18n';
import type { RealtimeFeed } from './model';
import type { RealtimeUrl } from './urlState';

export const unique = (values: (string | undefined)[]) =>
  [...new Set(values.filter((v): v is string => v != null))].sort((a, b) =>
    a.localeCompare(b, undefined, { numeric: true })
  );

export const byRoute = <T extends { routeId?: string }>(a: T, b: T) =>
  (a.routeId ?? '').localeCompare(b.routeId ?? '', undefined, {
    numeric: true,
  });

/**
 * How far the feed's clock runs from this device's, so a feed that lags or a
 * recorded sample reads as it is: a report is `offset` ms older here.
 */
export const useFeedOffset = (
  feed: Ref<RealtimeFeed | undefined>,
  readAt: Ref<number | undefined>
) =>
  computed(() =>
    feed.value?.timestamp == null || readAt.value == null
      ? 0
      : feed.value.timestamp - readAt.value
  );

export interface FilterChip {
  id: string;
  text: string;
}

/**
 * What every realtime view filters alike: the lines of the address, and the
 * feed's clock against this one. They change with the read and the address
 * only; ages tick in their cells from the page's clock.
 */
export const useRealtimeLines = (
  feed: Ref<RealtimeFeed | undefined>,
  url: RealtimeUrl,
  readAt: Ref<number | undefined>
) => {
  const { t } = useI18n();
  const state = computed(() => url.state.value);

  const offset = useFeedOffset(feed, readAt);

  // The feed's time at the read, for what changes only from read to read
  const readTime = computed(() => (readAt.value ?? 0) + offset.value);

  const onLine = (route?: string | string[]) => {
    const lines = state.value.line;
    if (lines.length === 0) return true;
    const ids = Array.isArray(route) ? route : route == null ? [] : [route];
    return ids.some((id) => lines.includes(id));
  };

  const lineChips = computed<FilterChip[]>(() =>
    state.value.line.map((line) => ({
      id: `line:${line}`,
      text: t('viewers.realtime.chips.line', { line }),
    }))
  );

  const clearLine = (id: string) =>
    url.set({ line: state.value.line.filter((l) => `line:${l}` !== id) });

  return { state, offset, readTime, onLine, lineChips, clearLine };
};
