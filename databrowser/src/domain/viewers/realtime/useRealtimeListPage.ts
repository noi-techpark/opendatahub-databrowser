// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { storeToRefs } from 'pinia';
import { computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';
import { useCatalogContextStore } from '../../catalog/catalogContextStore';
import { computeCatalogRecordLocation } from '../../catalog/catalogLocation';
import { useTableViewRouteQueryStore } from '../../datasets/ui/tableView/tableViewRouteQueryStore';
import { provideLiveClock } from '../../live/liveClock';
import { useStateLocation } from '../../live/useStateLocation';
import type { RealtimeEntity, RealtimeFormatId } from './format';
import { useFeedFacts } from './useFeedFacts';
import { useRealtimeFeed } from './useRealtimeFeed';
import { useRealtimeUrl } from './urlState';

/**
 * What the list page of one entity shares with the others: the feed, its
 * address, the sub-bar's tabs and summary, and the facts of the Feed view.
 */
export const useRealtimeListPage = (
  entity: RealtimeEntity,
  formatId: RealtimeFormatId
) => {
  const clock = provideLiveClock();
  const { t } = useI18n();
  const route = useRoute();
  const url = useRealtimeUrl();
  const state = computed(() => url.state.value);
  const locationOf = useStateLocation(url.schema);
  const feed = useRealtimeFeed(entity, formatId, url);

  const tabs = computed(() => {
    return [
      {
        id: 'view',
        label: t(`viewers.realtime.tabs.${entity}`),
        to: locationOf({ tab: 'view' }),
      },
      {
        id: 'feed',
        label: t('viewers.realtime.tabs.feed'),
        to: locationOf({ tab: 'feed' }),
      },
    ];
  });

  const { catalogDatasetId } = storeToRefs(useCatalogContextStore());
  const recordLocation = computed(() => {
    const id = catalogDatasetId.value;
    return id == null
      ? undefined
      : (key: string) => computeCatalogRecordLocation(id, key);
  });

  // The record page leads back to the list as it was
  const { setRouteQuery } = useTableViewRouteQueryStore();
  watch(() => route.query, setRouteQuery, { immediate: true });

  return {
    ...feed,
    clock,
    url,
    state,
    tabs,
    recordLocation,
    formatName: computed(() =>
      t(`viewers.realtime.formats.${feed.format.value.id}`)
    ),
    noun: computed(() => t(`viewers.realtime.nouns.${entity}`)),
    // The standard's word for a line: Route or Line
    routeTerm: computed(() =>
      t(`viewers.realtime.terms.${feed.format.value.terms}.route`)
    ),
    summary: computed(() =>
      feed.feed.value == null
        ? undefined
        : t(`viewers.realtime.counts.${entity}`, feed.count.value)
    ),
    facts: useFeedFacts(
      feed.feed,
      feed.live.size,
      feed.format,
      feed.live.policy
    ),
  };
};

export type RealtimeListPage = ReturnType<typeof useRealtimeListPage>;
