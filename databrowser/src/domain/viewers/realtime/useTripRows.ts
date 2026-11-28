// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { computed, type Ref } from 'vue';
import { useI18n } from 'vue-i18n';
import type { RealtimeFeed } from './model';
import { useRealtimeText } from './realtimeText';
import {
  byRoute,
  type FilterChip,
  unique,
  useRealtimeLines,
} from './useRealtimeLines';
import type { RealtimeUrl } from './urlState';

/** The trips of the feed, filtered by line and delay and ordered by the address. */
export const useTripRows = (
  feed: Ref<RealtimeFeed | undefined>,
  url: RealtimeUrl,
  readAt: Ref<number | undefined>
) => {
  const { t } = useI18n();
  const text = useRealtimeText();
  const { state, onLine, lineChips, clearLine } = useRealtimeLines(
    feed,
    url,
    readAt
  );

  const rows = computed(() => {
    const minimum = state.value.delay;
    const rows = (feed.value?.trips ?? [])
      .filter((trip) => onLine(trip.routeId))
      .filter(
        (trip) =>
          minimum == null ||
          (trip.largestDelay != null &&
            Math.abs(trip.largestDelay) >= minimum * 60)
      )
      .map((trip) => {
        const next = trip.nextStop;
        return {
          ...trip,
          directionText:
            trip.direction != null && /^\d+$/.test(trip.direction)
              ? t('viewers.realtime.direction', { id: trip.direction })
              : trip.direction,
          stopCount: String(trip.stops.length),
          nextStopId: next?.stopId,
          nextStopText:
            next == null
              ? undefined
              : [
                  next.order == null ? undefined : `#${next.order}`,
                  next.expected == null ? undefined : text.clock(next.expected),
                  text.delay(next.arrivalDelay ?? next.departureDelay),
                ]
                  .filter(Boolean)
                  .join(' · '),
        };
      });
    if (state.value.sort === 'delay')
      rows.sort(
        (a, b) => Math.abs(b.largestDelay ?? 0) - Math.abs(a.largestDelay ?? 0)
      );
    if (state.value.sort === 'route') rows.sort(byRoute);
    return rows;
  });

  const chips = computed<FilterChip[]>(() => [
    ...lineChips.value,
    ...(state.value.delay == null
      ? []
      : [
          {
            id: 'delay',
            text: t('viewers.realtime.chips.delay', {
              minutes: state.value.delay,
            }),
          },
        ]),
  ]);

  const clearChip = (id: string) =>
    id === 'delay' ? url.set({ delay: undefined }) : clearLine(id);

  return {
    rows,
    routes: computed(() =>
      unique((feed.value?.trips ?? []).map((trip) => trip.routeId))
    ),
    chips,
    clearChip,
  };
};
