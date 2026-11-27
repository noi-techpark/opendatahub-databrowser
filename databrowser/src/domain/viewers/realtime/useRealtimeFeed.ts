// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { storeToRefs } from 'pinia';
import { computed } from 'vue';
import { useCatalogContextStore } from '../../catalog/catalogContextStore';
import { useNarrowScreen } from '../../home/useNarrowScreen';
import { pollInterval } from '../../live/liveFeed';
import { useLiveDocument } from '../../live/useLiveDocument';
import { realtimeEntity, viewerMediaType } from '../distributionKind';
import type { RealtimeEntity } from '../types';
import type { FormatOf } from './format';
import { countOf, type RealtimeFeed } from './model';
import type { RealtimeUrl } from './urlState';

/**
 * The feed of the distribution on the page, read by the live rules in the
 * encoding its media type names, and the entity it holds. The format comes
 * from the viewer, so this compares no standard.
 */
export const useRealtimeFeed = (formatOf: FormatOf, url: RealtimeUrl) => {
  const { distribution } = storeToRefs(useCatalogContextStore());

  // The registry matched an entity, so one is known once the page has its distribution
  const entity = computed<RealtimeEntity>(
    () =>
      (distribution.value && realtimeEntity(distribution.value)) ?? 'vehicles'
  );

  const format = computed(() =>
    formatOf(distribution.value && viewerMediaType(distribution.value))
  );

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
            count: (feed) => countOf(feed, entity.value),
          },
    interval: pollInterval,
    paused: () => url.state.value.pause,
    chosen: () => url.state.value.refresh,
    phone: useNarrowScreen(),
  });

  const count = computed(() =>
    live.doc.value == null ? 0 : countOf(live.doc.value, entity.value)
  );

  return {
    entity,
    format,
    accessUrl,
    live,
    feed: live.doc,
    count,
    ready: computed(() => count.value > 0),
  };
};
