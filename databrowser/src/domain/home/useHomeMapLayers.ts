// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { LayerFilter, MapLayerSpec } from 'opendatahub-vue-design/map';
import { computed, shallowRef } from 'vue';
import { filteredLayers } from './layers';
import type { useHomeMapLive } from './useHomeMapLive';
import type { Home } from './useHome';

/**
 * The layers the map shows: those drawn, the live one with its features,
 * narrowed by the filter of the address, and the pin of a record the map
 * does not draw. The filters applied to tiles are those the filter panel
 * derives from the address; they are not state of their own.
 */
export function useHomeMapLayers(
  home: Home,
  live: ReturnType<typeof useHomeMapLive>
) {
  const filter = home.url.model('filter');
  const applied = shallowRef<Record<string, LayerFilter>>({});
  const pending = shallowRef<string[]>([]);

  const onApply = (filters: Record<string, LayerFilter>, held: string[]) => {
    applied.value = filters;
    pending.value = held;
  };

  const hasTiles = computed(() =>
    home.drawn.value.layers.some((layer) => layer.source?.type === 'tiles')
  );

  const shown = computed<MapLayerSpec[]>(() => [
    ...filteredLayers(
      home.drawn.value.layers.map((layer) =>
        layer === live.liveLayer.value && layer.source?.type === 'live'
          ? {
              ...layer,
              source: { ...layer.source, features: live.live.features.value },
            }
          : layer
      ),
      filter.value,
      applied.value,
      pending.value
    ),
    ...(home.selection.pinLayer.value ? [home.selection.pinLayer.value] : []),
  ]);

  return { filter, onApply, hasTiles, shown };
}
