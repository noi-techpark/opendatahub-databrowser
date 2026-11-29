// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { MapFeatureInput } from 'opendatahub-vue-design/map';
import { onScopeDispose, ref, shallowRef, watch, type Ref } from 'vue';
import type { LiveFeedSpec } from './liveFeed';
import {
  createLivePoller,
  type LivePollerOptions,
  type LiveSize,
  type LiveStatus,
} from './livePoller';

/**
 * Polls the one feed on the map. A new feed starts unpaused and empty; a
 * paused or removed feed has its request aborted, and so has every feed
 * when the scope ends.
 */
export function useLiveFeed(
  feed: Readonly<Ref<LiveFeedSpec | undefined>>,
  options: Pick<LivePollerOptions, 'policy' | 'fetch' | 'page'>
) {
  const features = shallowRef<MapFeatureInput[]>([]);
  const status = shallowRef<LiveStatus>();
  // The poller forgets the age of its last read when it is paused; the
  // person still wants to see how old the positions on the map are
  const updatedAt = ref<number>();
  // Kept through the next read, which says nothing of size until it ends
  const size = shallowRef<LiveSize>();
  const paused = ref(false);
  const poller = createLivePoller({
    ...options,
    onFeatures: (_, next) => (features.value = next),
    onStatus: (_, next) => {
      status.value = next;
      if (next.updatedAt != null) updatedAt.value = next.updatedAt;
      if (next.state === 'ok' || next.state === 'empty') size.value = next.size;
    },
  });
  watch(
    () => feed.value?.layerId,
    () => {
      paused.value = false;
      features.value = [];
      status.value = undefined;
      updatedAt.value = undefined;
      size.value = undefined;
    }
  );
  watch(
    [feed, paused],
    ([spec, isPaused]) => poller.setFeed(isPaused ? undefined : spec),
    { immediate: true }
  );
  // A large feed chosen live, or a page turned narrow, plans its next read anew
  if (options.policy) watch(options.policy, () => poller.reschedule());
  onScopeDispose(() => poller.stop());
  return { features, status, updatedAt, size, paused, refresh: poller.refresh };
}
