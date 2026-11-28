// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { computed, ref, watch, type Ref } from 'vue';
import type { HomeSelection } from './selection';

export interface SelectionLayers {
  /** Ids of the distributions drawn now, those of a merged layer included. */
  drawn: ReadonlySet<string>;
  live: ReadonlySet<string>;
  /** The merged layer each distribution drawn in one belongs to. */
  merged: ReadonlyMap<string, string>;
}

/** The link's record: the layer of its distribution and its id. */
export type LinkedRecord = { layer: string; id: string } | undefined;

/** Whether a remembered selection is the record the link names. */
export const matchesLink = (
  link: LinkedRecord,
  selection: HomeSelection | undefined
) =>
  selection != null &&
  selection.distributionId === link?.layer &&
  selection.featureId === link.id;

/**
 * The keys the map knows the linked record by, and how many of them it has
 * given up on. A record the map does not draw, or has no key for, is off the
 * map.
 */
export function useSelectionMapKeys(
  link: Readonly<Ref<LinkedRecord>>,
  layers: Readonly<Ref<SelectionLayers>>,
  picked: Readonly<Ref<HomeSelection | undefined>>
) {
  /** The map's own key of the record picked last, tried first. */
  const pickedKey = ref<string>();
  /** How many of the map keys of the record the map has given up on. */
  const tried = ref(0);

  const drawn = computed(
    () => link.value != null && layers.value.drawn.has(link.value.layer)
  );
  const live = computed(
    () => link.value != null && layers.value.live.has(link.value.layer)
  );

  watch(
    () => link.value && `${link.value.layer}:${link.value.id}`,
    () => {
      if (!matchesLink(link.value, picked.value)) pickedKey.value = undefined;
    }
  );

  // A merged layer keys a record by the distribution its tile names, or by
  // the merged layer when the tile names none. A record several of its
  // distributions hold has an empty layer and is keyed by its id alone; the
  // map finds that key only for the record just picked, so a link to it
  // ends as a pin
  const keys = computed(() => {
    const wanted = link.value;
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
    () => link.value != null && (!drawn.value || missed.value)
  );

  return { pickedKey, tried, live, keys, missed, offMap };
}
