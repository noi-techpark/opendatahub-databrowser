// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { storeToRefs } from 'pinia';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';
import { useCatalogContextStore } from '../../catalog/catalogContextStore';
import { computeCatalogTableLocation } from '../../catalog/catalogLocation';
import { useTableViewRouteQueryStore } from '../../datasets/ui/tableView/tableViewRouteQueryStore';
import { provideLiveClock } from '../../live/liveClock';
import type { RealtimeEntity, RealtimeFormatId } from './format';
import { useRealtimeFeed } from './useRealtimeFeed';
import { useRealtimeUrl } from './urlState';

/**
 * What the record page of one entity shares with the others: the feed it
 * keeps reading, the id of the record, its sub-bar and the way back.
 */
export const useRealtimeRecordPage = (
  entity: RealtimeEntity,
  formatId: RealtimeFormatId
) => {
  provideLiveClock();
  const { t } = useI18n();
  const route = useRoute();
  const url = useRealtimeUrl();
  const state = computed(() => url.state.value);
  const feed = useRealtimeFeed(entity, formatId, url);
  const { recordId, distributionId } = storeToRefs(useCatalogContextStore());

  const tabs = computed(() => {
    const to = (tab: 'view' | 'feed') => ({
      query: Object.fromEntries(
        url.schema.write({ tab }, route.fullPath.split('?')[1] ?? '')
      ),
    });
    return [
      {
        id: 'view',
        label: t(`viewers.realtime.record.tabs.${entity}`),
        to: to('view'),
      },
      {
        id: 'feed',
        label: t('viewers.realtime.record.tabs.json'),
        to: to('feed'),
      },
    ];
  });

  const { routeQuery } = storeToRefs(useTableViewRouteQueryStore());

  return {
    ...feed,
    entity,
    url,
    state,
    tabs,
    recordId,
    formatName: computed(() =>
      t(`viewers.realtime.formats.${feed.format.value.id}`)
    ),
    // The feed's time of the read, which says whether an alert is in force
    readTime: computed(
      () => feed.feed.value?.timestamp ?? feed.live.updatedAt.value ?? 0
    ),
    listLocation: computed(() =>
      distributionId.value == null
        ? undefined
        : computeCatalogTableLocation(distributionId.value, routeQuery.value)
    ),
  };
};

export type RealtimeRecordPage = ReturnType<typeof useRealtimeRecordPage>;
