// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { MapFeatureInput } from 'opendatahub-vue-design/map';
import { computed, type Ref } from 'vue';
import { useLiveClock } from './liveClock';
import { reportedAt, staleAfterMs } from './liveStyle';

/** Whether a report made at `at` (ms, this device's clock) is past the stale limit, from the page's clock. */
export const useStale = (at: () => number | undefined) => {
  const now = useLiveClock();
  return computed(() => {
    const reported = at();
    return reported != null && now.value.getTime() - reported > staleAfterMs;
  });
};

/**
 * The ids of the features the feed has not reported for the stale limit.
 * Checked once a minute and on every read; the set keeps its identity until a
 * feature crosses the limit, so what draws from it is redrawn only then.
 * `offset` is how far the feed's clock runs from this device's; `now` is the
 * clock the page provides, which its own component cannot inject.
 */
export const useStaleIds = (
  features: Ref<readonly MapFeatureInput[]>,
  offset: Ref<number>,
  now: Ref<Date>
) => {
  const minute = computed(() => Math.floor(now.value.getTime() / 60_000));
  return computed<ReadonlySet<string>>((previous) => {
    const at = minute.value * 60_000 + offset.value;
    const ids = new Set<string>();
    for (const { id, properties } of features.value) {
      const reported = reportedAt(properties ?? {});
      if (reported !== undefined && at - reported > staleAfterMs) ids.add(id);
    }
    const unchanged =
      previous != null &&
      previous.size === ids.size &&
      [...ids].every((id) => previous.has(id));
    return unchanged ? previous : ids;
  });
};
