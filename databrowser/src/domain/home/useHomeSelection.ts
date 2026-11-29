// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { MapErrorEvent, MapLayerFeature } from 'opendatahub-vue-design/map';
import type { UrlState } from 'opendatahub-vue-design/url-state/vue';
import { computed, shallowRef, type Ref } from 'vue';
import type { homeUrl } from './homeUrlState';
import type { Entry } from './search';
import { entrySelection, type HomeSelection } from './selection';
import { useSelectionMapKeys, type SelectionLayers } from './selectionMapKeys';
import { selectionLayerId, useSelectionPin } from './selectionPin';
import { useSelectionRecord } from './selectionRecord';

export type { SelectionLayers };

const pointOf = (feature: MapLayerFeature): [number, number] | undefined =>
  feature.geometry.type === 'Point'
    ? (feature.geometry.coordinates as [number, number])
    : undefined;

const zoomToEntry = 16;

/**
 * The selected record. The link holds its distribution and record id, and
 * the map keys a drawn record by them. A record the map does not draw, its
 * layer off or not found there, is a pin of its own at the place the click,
 * the search or the entry index gave, or else a notice.
 */
export function useHomeSelection(
  url: UrlState<typeof homeUrl.fields>,
  layers: Readonly<Ref<SelectionLayers>>,
  language: Readonly<Ref<string>>
) {
  const link = computed(() => url.state.value.sel);
  const picked = shallowRef<HomeSelection>();
  const chosen = shallowRef<HomeSelection>();

  const { pickedKey, tried, live, keys, missed, offMap } = useSelectionMapKeys(
    link,
    layers,
    picked
  );
  const { current, unavailable } = useSelectionRecord(link, language, {
    picked,
    chosen,
    offMap,
    live,
  });
  const { pinLayer, pinKey } = useSelectionPin(link, offMap, current);

  /** `selected` of the map. */
  const mapKey = computed(() =>
    link.value == null ? undefined : (pinKey.value ?? keys.value[tried.value])
  );

  /**
   * The map gave up on `mapKey`: the next key of a merged layer is tried,
   * then the record is missed. True when the map's own clearing of its
   * selection, which follows, must leave the link alone.
   */
  function onMapError(event: MapErrorEvent) {
    if (event.code !== 'selection-not-found' || event.message !== mapKey.value)
      return false;
    tried.value += 1;
    return true;
  }

  // A record of a merged layer comes with an empty layer when several of its
  // distributions hold it, and with the merged layer itself when its tile
  // names none: it keeps the distribution of the link, or else the first of
  // the merged layer's
  function distributionOf(feature: MapLayerFeature) {
    const merged = layers.value.merged;
    const children = [...merged.keys()];
    const isMerged = [...merged.values()].includes(feature.layerId);
    if (feature.layerId && !isMerged) return feature.layerId;
    if (link.value?.id === feature.id && merged.has(link.value.layer))
      return link.value.layer;
    return (
      children.find((child) => merged.get(child) === feature.layerId) ??
      children[0]
    );
  }

  function pickFeature(feature: MapLayerFeature) {
    if (feature.layerId === selectionLayerId) return;
    picked.value = {
      distributionId: distributionOf(feature),
      featureId: feature.id,
      title: feature.title,
      kind:
        typeof feature.properties.kind === 'string'
          ? feature.properties.kind
          : undefined,
      point: pointOf(feature),
    };
    pickedKey.value = feature.layerId
      ? `${feature.layerId}:${feature.id}`
      : feature.id;
    url.set({ sel: { layer: picked.value.distributionId, id: feature.id } });
  }

  function selectEntry(entry: Entry) {
    const selection = entrySelection(entry);
    chosen.value = selection;
    url.set({
      sel: { layer: selection.distributionId, id: selection.featureId },
      ...(selection.point && {
        map: {
          center: selection.point,
          zoom: Math.max(url.state.value.map?.zoom ?? 0, zoomToEntry),
        },
      }),
    });
  }

  const clear = () => url.set({ sel: undefined });

  return {
    current,
    mapKey,
    missed,
    unavailable,
    pinLayer,
    onMapError,
    pickFeature,
    selectEntry,
    clear,
  };
}
