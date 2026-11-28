// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { useI18n } from 'vue-i18n';
import { formatClock, formatDateTime } from '@/components/utils/dateTime';
import type { Period } from './model';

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
  const time = (ms?: number) =>
    ms == null ? '–' : formatDateTime(ms, { seconds: true });
  const clock = (ms?: number) => (ms == null ? '–' : formatClock(ms));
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
