// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { useQueryClient } from '@tanstack/vue-query';
import { computed, type Ref } from 'vue';
import { useRouter } from 'vue-router';
import type { DatasetOption, DistributionOption } from './datasetOptions';
import { openDistribution } from './openDistribution';
import { RECENT_COUNT, useRecentDistributions } from './recentDistributions';

/** A distribution of the lists with its dataset. */
export interface DistributionPick {
  dataset: DatasetOption;
  option: DistributionOption;
}

/**
 * What choosing a distribution shares wherever it happens: every
 * distribution of the lists by its id, the recent picks the databrowser can
 * open, apart from one shown elsewhere, and opening one, which is remembered.
 */
export const useDistributionPicks = (
  options: Ref<readonly DatasetOption[]>,
  shownApart: () => string | undefined = () => undefined
) => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const recent = useRecentDistributions();

  const byId = computed(
    () =>
      new Map(
        options.value.flatMap((dataset) =>
          dataset.distributions.map((option): [string, DistributionPick] => [
            option.id,
            { dataset, option },
          ])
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
    return openDistribution(queryClient, router, id);
  };

  return { byId, recents, open };
};
