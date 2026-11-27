// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { computed, type Ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { staleAfterMs } from '../../live/liveStyle';
import { clockTime, dateTime } from '../../live/liveTime';
import type { RealtimeEntity } from '../types';
import { isActive, type Period, type RealtimeFeed } from './model';
import type { RealtimeUrl } from './urlState';

const unique = (values: (string | undefined)[]) =>
  [...new Set(values.filter((v): v is string => v != null))].sort((a, b) =>
    a.localeCompare(b, undefined, { numeric: true })
  );

const byRoute = <T extends { routeId?: string }>(a: T, b: T) =>
  (a.routeId ?? '').localeCompare(b.routeId ?? '', undefined, {
    numeric: true,
  });

// UNKNOWN_EFFECT and noImpact as words; the feed's own value stays beside
export const humanize = (value?: string) => {
  if (value == null) return undefined;
  const words = value
    .replace(/_/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
};

// The text in the chosen language, else English, else the first there is
export const textIn = (texts: Record<string, string>, language: string) =>
  texts[language] ?? texts.en ?? Object.values(texts)[0];

/** The texts of delays, times and periods, in the viewer's words. */
export const useRealtimeText = () => {
  const { t } = useI18n();
  const delay = (seconds?: number) => {
    if (seconds == null) return undefined;
    const minutes = Math.round(seconds / 60);
    if (minutes === 0) return t('viewers.realtime.delay.onTime');
    return minutes > 0
      ? t('viewers.realtime.delay.late', { minutes })
      : t('viewers.realtime.delay.early', { minutes: -minutes });
  };
  const time = (ms?: number) => (ms == null ? '–' : dateTime(ms));
  const clock = (ms?: number) => (ms == null ? '–' : clockTime(ms));
  const period = ({ start, end }: Period) =>
    t('viewers.realtime.period.range', {
      start: time(start),
      end: end == null ? t('viewers.realtime.period.open') : time(end),
    });
  const periods = (all: Period[]) => {
    if (all.length === 0) return t('viewers.realtime.period.always');
    return all.length > 1
      ? t('viewers.realtime.period.more', {
          first: period(all[0]),
          count: all.length - 1,
        })
      : period(all[0]);
  };
  return { delay, time, clock, period, periods };
};

/**
 * The rows of a realtime view: the feed filtered and ordered by the address,
 * and the chips of the filters that are set. They change with the read and
 * the address only; ages tick in their cells from the page's clock.
 */
export const useRealtimeRows = (
  feed: Ref<RealtimeFeed | undefined>,
  entity: Ref<RealtimeEntity>,
  url: RealtimeUrl,
  readAt: Ref<number | undefined>
) => {
  const { t } = useI18n();
  const text = useRealtimeText();
  const state = computed(() => url.state.value);

  // How far the feed's clock runs from this one, so a feed that lags or a
  // recorded sample reads as it is: a report is `offset` ms older here
  const offset = computed(() =>
    feed.value?.timestamp == null || readAt.value == null
      ? 0
      : feed.value.timestamp - readAt.value
  );

  // The feed's time at the read, for what changes only from read to read
  const readTime = computed(() => (readAt.value ?? 0) + offset.value);

  const routes = computed(() => {
    const f = feed.value;
    if (f == null) return [];
    if (entity.value === 'vehicles')
      return unique(f.vehicles.map((v) => v.routeId));
    if (entity.value === 'trips')
      return unique(f.trips.map((trip) => trip.routeId));
    return unique(f.alerts.flatMap((alert) => alert.routes));
  });

  const languages = computed(() =>
    unique((feed.value?.alerts ?? []).flatMap((a) => Object.keys(a.header)))
  );

  // The chosen language when the feed has it, else English, else the first
  const language = computed(() =>
    languages.value.includes(state.value.lang)
      ? state.value.lang
      : languages.value.includes('en')
        ? 'en'
        : (languages.value[0] ?? '')
  );

  const onLine = (route?: string | string[]) => {
    const lines = state.value.line;
    if (lines.length === 0) return true;
    const ids = Array.isArray(route) ? route : route == null ? [] : [route];
    return ids.some((id) => lines.includes(id));
  };

  const vehicles = computed(() => {
    const rows = (feed.value?.vehicles ?? [])
      .filter((v) => onLine(v.routeId))
      .map((v) => ({
        ...v,
        seenAt: v.reportedAt == null ? undefined : v.reportedAt - offset.value,
        stale:
          v.reportedAt != null && readTime.value - v.reportedAt > staleAfterMs,
      }));
    if (state.value.sort === 'age')
      rows.sort((a, b) => (a.reportedAt ?? 0) - (b.reportedAt ?? 0));
    if (state.value.sort === 'route') rows.sort(byRoute);
    return rows;
  });

  const trips = computed(() => {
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

  const alerts = computed(() => {
    const rows = (feed.value?.alerts ?? [])
      .filter((alert) => onLine(alert.routes))
      .map((alert) => ({
        ...alert,
        effectText: humanize(alert.effect),
        code: [alert.effect, alert.severity].filter(Boolean).join(' · '),
        causeText: humanize(alert.cause),
        active: isActive(alert, readTime.value),
        period: text.periods(alert.periods),
        text: textIn(alert.header, language.value) ?? '–',
        textClasses: 'line-clamp-3',
        routeId: alert.routes[0],
      }))
      .filter((alert) => !state.value.active || alert.active);
    if (state.value.sort === 'route') rows.sort(byRoute);
    return rows;
  });

  const chips = computed(() => [
    ...state.value.line.map((line) => ({
      id: `line:${line}`,
      text: t('viewers.realtime.chips.line', { line }),
    })),
    ...(entity.value === 'trips' && state.value.delay != null
      ? [
          {
            id: 'delay',
            text: t('viewers.realtime.chips.delay', {
              minutes: state.value.delay,
            }),
          },
        ]
      : []),
    ...(entity.value === 'alerts' && state.value.active
      ? [{ id: 'active', text: t('viewers.realtime.chips.active') }]
      : []),
  ]);

  const clearChip = (id: string) => {
    if (id === 'delay') url.set({ delay: undefined });
    else if (id === 'active') url.set({ active: false });
    else url.set({ line: state.value.line.filter((l) => `line:${l}` !== id) });
  };

  return {
    offset,
    readTime,
    routes,
    languages,
    language,
    vehicles,
    trips,
    alerts,
    chips,
    clearChip,
    activeFilters: computed(() => chips.value.length),
  };
};
