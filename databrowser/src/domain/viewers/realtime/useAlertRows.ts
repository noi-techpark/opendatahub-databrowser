// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { computed, type Ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { isActive, type RealtimeFeed } from './model';
import { humanize } from '../../live/liveText';
import { textIn, useRealtimeText } from './realtimeText';
import {
  byRoute,
  type FilterChip,
  unique,
  useRealtimeLines,
} from './useRealtimeLines';
import type { RealtimeUrl } from './urlState';

/**
 * The alerts of the feed, filtered by line and by being active, ordered by
 * the address, their texts in a language of the feed.
 */
export const useAlertRows = (
  feed: Ref<RealtimeFeed | undefined>,
  url: RealtimeUrl,
  readAt: Ref<number | undefined>
) => {
  const { t } = useI18n();
  const text = useRealtimeText();
  const { state, readTime, onLine, lineChips, clearLine } = useRealtimeLines(
    feed,
    url,
    readAt
  );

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

  const rows = computed(() => {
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

  const chips = computed<FilterChip[]>(() => [
    ...lineChips.value,
    ...(state.value.active
      ? [{ id: 'active', text: t('viewers.realtime.chips.active') }]
      : []),
  ]);

  const clearChip = (id: string) =>
    id === 'active' ? url.set({ active: false }) : clearLine(id);

  return {
    rows,
    routes: computed(() =>
      unique((feed.value?.alerts ?? []).flatMap((alert) => alert.routes))
    ),
    languages,
    language,
    chips,
    clearChip,
  };
};
