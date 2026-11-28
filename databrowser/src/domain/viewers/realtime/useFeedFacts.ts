// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { computed, type Ref } from 'vue';
import { useI18n } from 'vue-i18n';
import type { LivePolicy } from '../../live/liveFeed';
import type { LiveSize } from '../../live/livePoller';
import { formatDateTime } from '@/components/utils/dateTime';
import { byteSize } from '../../live/liveTime';
import type { RealtimeFormat } from './format';
import type { RealtimeFeed } from './model';

/** The facts of the Feed view: what the answer says of itself, and what reading it cost. */
export const useFeedFacts = (
  feed: Ref<RealtimeFeed | undefined>,
  size: Ref<LiveSize | undefined>,
  format: Ref<RealtimeFormat>,
  policy: Ref<LivePolicy>
) => {
  const { t } = useI18n();
  const bytes = (n: number) => {
    const { key, params } = byteSize(n);
    return t(key, params);
  };
  return computed(() => [
    {
      label: t('viewers.realtime.facts.format'),
      value: t(`viewers.realtime.formats.${format.value.id}`),
    },
    ...(feed.value?.facts ?? []).map((fact) => ({
      label: t(`viewers.realtime.facts.${fact.key}`),
      value:
        fact.value == null
          ? '–'
          : fact.time
            ? formatDateTime(Number(fact.value), { seconds: true })
            : String(fact.value),
    })),
    {
      label: t('live.facts.bytes'),
      value: size.value == null ? '–' : bytes(size.value.bytes),
    },
    { label: t('live.facts.large'), value: bytes(policy.value.threshold) },
  ]);
};
