// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  emptyChooseData,
  FACETS,
  narrowCollections,
  type ChooseDataState,
  type Facet,
} from './chooseData';
import { withForeignKeys } from '../address/foreignKeys';
import {
  decodeChooseData,
  encodeChooseData,
  ownsChooseDataKey,
} from './chooseDataUrlState';
import { CatalogPage } from './routeNames';
import { useCollectionOptions } from './useCollectionOptions';
import { useFacetLabel } from './useFacetLabel';

/**
 * The choose data view: what is searched and chosen, read from and written
 * to the address; the collections the chosen facets leave to the selector; the
 * chips of the chosen facets.
 */
export const useChooseData = () => {
  const label = useFacetLabel();
  const route = useRoute();
  const router = useRouter();

  const { options, isLoading, error } = useCollectionOptions();

  const state = computed(() => decodeChooseData(route.query));
  const collections = computed(() =>
    narrowCollections(options.value, state.value.facets)
  );

  const query = (next: ChooseDataState) => ({
    name: CatalogPage.PICK,
    query: withForeignKeys(
      route.query,
      ownsChooseDataKey,
      encodeChooseData(next)
    ),
  });

  // A facet or a chip is a step a person took and pushes, so Back undoes it
  const write = (next: ChooseDataState) => router.push(query(next));

  // The search answers every key at once and the address follows it,
  // replaced so Back does not step through every letter; the search follows
  // the address only when it changes from elsewhere, as on Back
  const search = ref(state.value.q);
  watch(
    () => state.value.q,
    (q) => {
      if (q !== search.value.trim()) search.value = q;
    }
  );
  watch(search, (q) => {
    if (q.trim() !== state.value.q)
      void router.replace(query({ ...state.value, q }));
  });

  const toggle = (facet: Facet, value: string, on: boolean) => {
    const chosen = state.value.facets[facet].filter((v) => v !== value);
    write({
      ...state.value,
      facets: {
        ...state.value.facets,
        [facet]: on ? [...chosen, value] : chosen,
      },
    });
  };

  const chips = computed(() =>
    FACETS.flatMap((facet) =>
      state.value.facets[facet].map((value) => ({
        id: `${facet}:${value}`,
        label: label(facet, value),
      }))
    )
  );
  const activeCount = computed(() => chips.value.length);
  const removeChip = (id: string) => {
    const at = id.indexOf(':');
    toggle(id.slice(0, at) as Facet, id.slice(at + 1), false);
  };
  const clearAll = () => write(emptyChooseData());

  return {
    options,
    isLoading,
    error,
    state,
    collections,
    search,
    toggle,
    chips,
    activeCount,
    removeChip,
    clearAll,
  };
};
