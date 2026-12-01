// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { useQueryClient } from '@tanstack/vue-query';
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import { searchWords } from '@/components/utils/searchTerm';
import {
  byOrder,
  chooseDatasets,
  emptyChooseData,
  FACETS,
  isBrowsing,
  type ChooseDataState,
  type Facet,
} from './chooseData';
import { decodeChooseData, encodeChooseData } from './chooseDataUrlState';
import { openDistribution } from './openDistribution';
import { RECENT_COUNT, useRecentDistributions } from './recentDistributions';
import { CatalogPage } from './routeNames';
import { useFacetLabel } from './ui/useFacetLabel';
import { useDatasetOptions } from './useDatasetOptions';

/**
 * The choose data view: what is searched and chosen, read from and written
 * to the address; the datasets found; the chips of the chosen facets; the
 * recent picks and the categories to browse; the pick staged before its
 * table opens.
 */
export const useChooseData = () => {
  const { t } = useI18n();
  const label = useFacetLabel();
  const route = useRoute();
  const router = useRouter();
  const queryClient = useQueryClient();
  const recent = useRecentDistributions();

  const { options, isLoading, error } = useDatasetOptions();

  const state = computed(() => decodeChooseData(route.query));
  const words = computed(() => searchWords(state.value.q));
  const browsing = computed(() => isBrowsing(state.value));
  const found = computed(() => chooseDatasets(options.value, state.value));

  const write = (next: ChooseDataState) =>
    router.replace({ name: CatalogPage.PICK, query: encodeChooseData(next) });

  const draft = ref(state.value.q);
  watch(
    () => state.value.q,
    (q) => {
      draft.value = q;
    }
  );
  const setQuery = (q: string) => write({ ...state.value, q });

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

  // Every distribution of the lists by its id, with its dataset
  const byId = computed(
    () =>
      new Map(
        options.value.flatMap((dataset) =>
          dataset.distributions.map((option) => [
            option.id,
            { dataset, option },
          ])
        )
      )
  );

  const recents = computed(() =>
    recent.ids.value
      .flatMap((id) => {
        const pick = byId.value.get(id);
        return pick == null || pick.option.unavailable != null ? [] : [pick];
      })
      .slice(0, RECENT_COUNT)
  );

  const byCategory = byOrder('category');
  const categoryTiles = computed(() => {
    const counts = new Map<string, number>();
    for (const { dataset } of chooseDatasets(options.value, state.value)) {
      dataset.categories.forEach((c) =>
        counts.set(c, (counts.get(c) ?? 0) + 1)
      );
    }
    return [...counts]
      .sort(([a], [b]) => byCategory(a, b))
      .map(([value, count]) => ({
        value,
        title: label('category', value),
        count: t('catalog.picker.datasetCount', count),
        href: router.resolve({
          name: CatalogPage.PICK,
          query: encodeChooseData({
            ...state.value,
            facets: { ...state.value.facets, category: [value] },
          }),
        }).fullPath,
      }));
  });

  const staged = ref<string>();
  const stage = (id: string | undefined) => {
    staged.value = id;
  };
  const stagedPick = computed(() =>
    staged.value == null ? undefined : byId.value.get(staged.value)
  );

  const open = (id: string) => {
    recent.remember(id);
    openDistribution(queryClient, router, id);
  };

  return {
    options,
    isLoading,
    error,
    state,
    words,
    browsing,
    found,
    draft,
    setQuery,
    toggle,
    chips,
    activeCount,
    removeChip,
    clearAll,
    recents,
    categoryTiles,
    staged,
    stage,
    stagedPick,
    open,
  };
};
