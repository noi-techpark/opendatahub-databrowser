// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { useQueryClient } from '@tanstack/vue-query';
import { computed, type Ref } from 'vue';
import { useRouter } from 'vue-router';
import type {
  CollectionOption,
  CatalogDatasetOption,
} from './collectionOptions';
import { openCatalogDataset } from './openCatalogDataset';
import {
  RECENT_COUNT,
  useRecentCatalogDatasets,
} from './recentCatalogDatasets';

/** A dataset of the lists with its collection. */
export interface CatalogDatasetPick {
  collection: CollectionOption;
  option: CatalogDatasetOption;
}

/**
 * What choosing a dataset shares wherever it happens: every
 * dataset of the lists by its id, the recent picks the databrowser can
 * open, apart from one shown elsewhere, and opening one, which is remembered.
 */
export const useCatalogDatasetPicks = (
  options: Ref<readonly CollectionOption[]>,
  shownApart: () => string | undefined = () => undefined
) => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const recent = useRecentCatalogDatasets();

  const byId = computed(
    () =>
      new Map(
        options.value.flatMap((collection) =>
          collection.catalogDatasets.map(
            (option): [string, CatalogDatasetPick] => [
              option.id,
              { collection, option },
            ]
          )
        )
      )
  );

  const recents = computed(() =>
    recent.ids.value
      .filter((id) => id !== shownApart())
      .flatMap((id) => {
        const pick = byId.value.get(id);
        return pick == null || pick.option.unavailable != null ? [] : [pick];
      })
      .slice(0, RECENT_COUNT)
  );

  const open = (id: string) => {
    recent.remember(id);
    return openCatalogDataset(queryClient, router, id);
  };

  return { byId, recents, open };
};
