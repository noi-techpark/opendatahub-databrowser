// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type {
  MapErrorEvent,
  MapLayerFeature,
  MapLayerSpec,
} from '@odh/design-system/map';
import type { UrlState } from '@odh/design-system/url-state/vue';
import { computed, ref, shallowRef, watch, type Ref } from 'vue';
import type { homeUrl } from './homeUrlState';
import { maxEntryQuery, useEntrySearch, type Entry } from './search';
import { entrySelection, type HomeSelection } from './selection';

/** The map layer that holds a selected record the map does not draw. */
export const selectionLayerId = 'selection';

const pointOf = (feature: MapLayerFeature): [number, number] | undefined =>
  feature.geometry.type === 'Point'
    ? (feature.geometry.coordinates as [number, number])
    : undefined;

const zoomToEntry = 16;

export interface SelectionLayers {
  /** Ids of the distributions drawn now, those of a merged layer included. */
  drawn: ReadonlySet<string>;
  live: ReadonlySet<string>;
  /** The merged layer each distribution drawn in one belongs to. */
  merged: ReadonlyMap<string, string>;
}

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
  const sel = computed(() => url.state.value.sel);
  const picked = shallowRef<HomeSelection>();
  const chosen = shallowRef<HomeSelection>();
  /** The map's own key of the record picked last, tried first. */
  const pickedKey = ref<string>();
  /** How many of the map keys of the record the map has given up on. */
  const tried = ref(0);

  const matches = (selection: HomeSelection | undefined) =>
    selection != null &&
    selection.distributionId === sel.value?.layer &&
    selection.featureId === sel.value.id;

  const drawn = computed(
    () => sel.value != null && layers.value.drawn.has(sel.value.layer)
  );

  watch(
    () => sel.value && `${sel.value.layer}:${sel.value.id}`,
    () => {
      if (!matches(picked.value)) pickedKey.value = undefined;
    }
  );
  const live = computed(
    () => sel.value != null && layers.value.live.has(sel.value.layer)
  );

  // A merged layer keys a record by the distribution its tile names, or by
  // the merged layer when the tile names none. A record several of its
  // distributions hold has an empty layer and is keyed by its id alone; the
  // map finds that key only for the record just picked, so a link to it
  // ends as a pin
  const keys = computed(() => {
    const wanted = sel.value;
    if (!wanted || !drawn.value) return [];
    const own = `${wanted.layer}:${wanted.id}`;
    const merged = layers.value.merged.get(wanted.layer);
    const known = merged ? [own, `${merged}:${wanted.id}`] : [own];
    return pickedKey.value
      ? [pickedKey.value, ...known.filter((key) => key !== pickedKey.value)]
      : known;
  });

  // Other keys, a new record or its layer switched on, merged or dissolved,
  // are looked for afresh
  watch(
    () => keys.value.join('\n'),
    () => (tried.value = 0)
  );
  const missed = computed(
    () => drawn.value && tried.value >= keys.value.length
  );
  const offMap = computed(
    () => sel.value != null && (!drawn.value || missed.value)
  );

  const remembered = computed(() =>
    matches(picked.value)
      ? picked.value
      : matches(chosen.value)
        ? chosen.value
        : undefined
  );

  // A link names only the record: its title and place come from the index
  const lookup = useEntrySearch(
    computed(() => sel.value?.id ?? ''),
    language,
    computed(
      () =>
        offMap.value &&
        remembered.value == null &&
        !live.value &&
        sel.value!.id.length <= maxEntryQuery
    ),
    computed(() => ({ pagesize: 20, distributionId: sel.value?.layer }))
  );
  const found = computed(() =>
    lookup.data.value?.items.find((entry) => entry.id === sel.value?.id)
  );

  const current = computed<HomeSelection | undefined>(() => {
    if (!sel.value) return undefined;
    if (remembered.value) return remembered.value;
    if (found.value)
      return {
        ...entrySelection(found.value),
        distributionId: sel.value.layer,
      };
    return {
      distributionId: sel.value.layer,
      featureId: sel.value.id,
      title: sel.value.id,
    };
  });

  const pinned = computed(() => offMap.value && current.value?.point != null);

  /** `selected` of the map. */
  const mapKey = computed(() => {
    if (!sel.value) return undefined;
    if (pinned.value) return `${selectionLayerId}:${sel.value.id}`;
    return keys.value[tried.value];
  });

  /** Neither the map nor the index can place the record of the link. */
  const unavailable = computed(
    () =>
      offMap.value &&
      current.value?.point == null &&
      (live.value ||
        sel.value!.id.length > maxEntryQuery ||
        lookup.isError.value ||
        lookup.isSuccess.value)
  );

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
    if (sel.value?.id === feature.id && merged.has(sel.value.layer))
      return sel.value.layer;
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
