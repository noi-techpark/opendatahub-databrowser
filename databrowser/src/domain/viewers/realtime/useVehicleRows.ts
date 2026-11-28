// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { computed, type Ref } from 'vue';
import type { RealtimeFeed } from './model';
import { byRoute, unique, useRealtimeLines } from './useRealtimeLines';
import type { RealtimeUrl } from './urlState';

/** The vehicles of the feed, filtered and ordered by the address. */
export const useVehicleRows = (
  feed: Ref<RealtimeFeed | undefined>,
  url: RealtimeUrl,
  readAt: Ref<number | undefined>
) => {
  const { state, offset, onLine, lineChips, clearLine } = useRealtimeLines(
    feed,
    url,
    readAt
  );

  const rows = computed(() => {
    const rows = (feed.value?.vehicles ?? [])
      .filter((v) => onLine(v.routeId))
      .map((v) => ({
        ...v,
        seenAt: v.reportedAt == null ? undefined : v.reportedAt - offset.value,
      }));
    if (state.value.sort === 'age')
      rows.sort((a, b) => (a.reportedAt ?? 0) - (b.reportedAt ?? 0));
    if (state.value.sort === 'route') rows.sort(byRoute);
    return rows;
  });

  return {
    offset,
    rows,
    routes: computed(() =>
      unique((feed.value?.vehicles ?? []).map((v) => v.routeId))
    ),
    chips: lineChips,
    clearChip: clearLine,
  };
};
