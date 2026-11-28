// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { storeToRefs } from 'pinia';
import { computed } from 'vue';
import { useCatalogContextStore } from '../../catalog/catalogContextStore';
import { useNarrowScreen } from '@/components/utils/useNarrowScreen';
import { pollInterval } from '../../live/liveFeed';
import { useLiveDocument } from '../../live/useLiveDocument';
import type { RealtimeEntity, RealtimeFormatId } from './format';
import { realtimeFormats } from './formats';
import { countOf, type RealtimeFeed } from './model';
import type { RealtimeUrl } from './urlState';

/**
 * The feed of the distribution on the page, read in the format its registry
 * row declares, counted by the entity of the body that shows it.
 */
export const useRealtimeFeed = (
  entity: RealtimeEntity,
  formatId: RealtimeFormatId,
  url: RealtimeUrl
) => {
  const { distribution } = storeToRefs(useCatalogContextStore());

  const format = computed(() => realtimeFormats[formatId]);

  const accessUrl = computed(() => distribution.value?.accessURL ?? '');

  const live = useLiveDocument<RealtimeFeed>({
    source: () =>
      accessUrl.value === ''
        ? undefined
        : {
            key: `${format.value.accept} ${accessUrl.value}`,
            url: accessUrl.value,
            accept: format.value.accept,
            decode: format.value.decode,
            count: (feed) => countOf(feed, entity),
          },
    interval: pollInterval,
    paused: () => url.state.value.pause,
    chosen: () => url.state.value.refresh,
    phone: useNarrowScreen(),
  });

  const count = computed(() =>
    live.doc.value == null ? 0 : countOf(live.doc.value, entity)
  );

  return {
    format,
    accessUrl,
    live,
    feed: live.doc,
    count,
    ready: computed(() => count.value > 0),
  };
};
