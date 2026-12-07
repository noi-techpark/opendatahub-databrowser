// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { computed, type Ref } from 'vue';
import { maxEntryQuery, useEntrySearch } from './search';
import { entrySelection, type HomeSelection } from './selection';
import { matchesLink, type LinkedRecord } from './selectionMapKeys';

/**
 * What the page knows of the linked record. A link names only the record:
 * its title and place come from what was picked or chosen, else from the
 * entry index.
 */
export function useSelectionRecord(
  link: Readonly<Ref<LinkedRecord>>,
  language: Readonly<Ref<string>>,
  sources: {
    picked: Readonly<Ref<HomeSelection | undefined>>;
    chosen: Readonly<Ref<HomeSelection | undefined>>;
    offMap: Readonly<Ref<boolean>>;
    live: Readonly<Ref<boolean>>;
  }
) {
  const { picked, chosen, offMap, live } = sources;

  const remembered = computed(() =>
    matchesLink(link.value, picked.value)
      ? picked.value
      : matchesLink(link.value, chosen.value)
        ? chosen.value
        : undefined
  );

  const lookup = useEntrySearch(
    computed(() => link.value?.id ?? ''),
    language,
    computed(
      () =>
        offMap.value &&
        remembered.value == null &&
        !live.value &&
        link.value!.id.length <= maxEntryQuery
    ),
    computed(() => ({ pagesize: 20, catalogDatasetId: link.value?.layer }))
  );
  const found = computed(() =>
    lookup.data.value?.items.find((entry) => entry.id === link.value?.id)
  );

  const current = computed<HomeSelection | undefined>(() => {
    if (!link.value) return undefined;
    if (remembered.value) return remembered.value;
    if (found.value)
      return {
        ...entrySelection(found.value),
        catalogDatasetId: link.value.layer,
      };
    return {
      catalogDatasetId: link.value.layer,
      featureId: link.value.id,
      title: link.value.id,
    };
  });

  /** Neither the map nor the index can place the record of the link. */
  const unavailable = computed(
    () =>
      offMap.value &&
      current.value?.point == null &&
      (live.value ||
        link.value!.id.length > maxEntryQuery ||
        lookup.isError.value ||
        lookup.isSuccess.value)
  );

  return { current, unavailable };
}
