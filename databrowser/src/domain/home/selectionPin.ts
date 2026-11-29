// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { MapLayerSpec } from 'opendatahub-vue-design/map';
import { computed, type Ref } from 'vue';
import type { HomeSelection } from './selection';
import type { LinkedRecord } from './selectionMapKeys';

/** The map layer that holds a selected record the map does not draw. */
export const selectionLayerId = 'selection';

/**
 * The pin of a record the map does not draw, at the place the click, the
 * search or the entry index gave.
 */
export function useSelectionPin(
  link: Readonly<Ref<LinkedRecord>>,
  offMap: Readonly<Ref<boolean>>,
  current: Readonly<Ref<HomeSelection | undefined>>
) {
  const pinned = computed(() => offMap.value && current.value?.point != null);

  const pinLayer = computed<MapLayerSpec | undefined>(() => {
    const selection = current.value;
    if (!pinned.value || !selection?.point) return undefined;
    // Untitled, so the legend leaves it out
    return {
      id: selectionLayerId,
      title: '',
      initial: selection.title.trim()[0]?.toUpperCase(),
      color: 'map-pin',
      source: {
        type: 'features',
        features: [
          {
            id: selection.featureId,
            title: selection.title,
            geometry: { type: 'Point', coordinates: selection.point },
          },
        ],
      },
    };
  });

  const pinKey = computed(() =>
    pinned.value && link.value
      ? `${selectionLayerId}:${link.value.id}`
      : undefined
  );

  return { pinLayer, pinKey };
}
