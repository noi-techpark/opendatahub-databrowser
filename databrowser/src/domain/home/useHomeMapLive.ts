// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { computed, ref } from 'vue';
import { pickLocalized } from '../catalog/localized';
import { provideLiveClock } from '../live/liveClock';
import { livePolicy, pollInterval } from '../live/liveFeed';
import { liveFeatureStyle } from '../live/liveStyle';
import { useLiveFeed } from '../live/useLiveFeed';
import { useStaleIds } from '../live/useStale';
import type { Home } from './useHome';

/**
 * The live layer of the home map: how it is read, which of its pins are
 * stale and what its status line says.
 */
export function useHomeMapLive(home: Home, phone: () => boolean) {
  const refresh = home.url.model('refresh');

  const policy = computed(() =>
    livePolicy(pollInterval, phone(), refresh.value)
  );

  const live = useLiveFeed(
    computed(() => home.drawn.value.live),
    { policy: () => policy.value }
  );

  const clock = provideLiveClock();

  // A new style function only when a vehicle crosses the stale limit, so the
  // map redraws its pins then and the layers stay as they are. Another layer
  // may hold a feature with the same id, so only the live layer's count
  const staleIds = useStaleIds(
    computed(() => live.features.value),
    ref(0),
    clock
  );

  const liveStyle = computed(() => {
    const stale = staleIds.value;
    return liveFeatureStyle({
      stale: ({ layerId, id }) =>
        layerId === home.drawn.value.live?.layerId && stale.has(id),
    });
  });

  const liveLayer = computed(() =>
    home.drawn.value.layers.find(
      (layer) => layer.id === home.drawn.value.live?.layerId
    )
  );

  const titleOf = (id: string) => {
    const catalogDataset = home.catalogDatasets.data.value?.find(
      (d) => d.id === id
    );
    return catalogDataset
      ? (pickLocalized(catalogDataset.title, home.language.value) ??
          catalogDataset.id)
      : id;
  };

  const liveStatus = computed(() => {
    const notice = home.liveNotice.value;
    return (
      liveLayer.value && {
        title: liveLayer.value.title,
        status: live.status.value,
        updatedAt: live.updatedAt.value,
        notice:
          notice && 'replaced' in notice
            ? { replaced: titleOf(notice.replaced) }
            : notice,
      }
    );
  });

  return { live, policy, refresh, liveStyle, liveLayer, liveStatus };
}
