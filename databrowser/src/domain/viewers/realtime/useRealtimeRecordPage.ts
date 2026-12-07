// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { storeToRefs } from 'pinia';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useCatalogContextStore } from '../../catalog/catalogContextStore';
import { computeCatalogTableLocation } from '../../catalog/catalogLocation';
import { useTableViewRouteQueryStore } from '../../datasets/ui/tableView/tableViewRouteQueryStore';
import { provideLiveClock } from '../../live/liveClock';
import { useStateLocation } from '../../live/useStateLocation';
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
  const clock = provideLiveClock();
  const { t } = useI18n();
  const url = useRealtimeUrl();
  const state = computed(() => url.state.value);
  const locationOf = useStateLocation(url.schema);
  const feed = useRealtimeFeed(entity, formatId, url);
  const { recordId, catalogDatasetId } = storeToRefs(useCatalogContextStore());

  const tabs = computed(() => {
    return [
      {
        id: 'view',
        label: t(`viewers.realtime.record.tabs.${entity}`),
        to: locationOf({ tab: 'view' }),
      },
      {
        id: 'feed',
        label: t('viewers.realtime.record.tabs.json'),
        to: locationOf({ tab: 'feed' }),
      },
    ];
  });

  const { routeQuery } = storeToRefs(useTableViewRouteQueryStore());

  return {
    ...feed,
    clock,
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
      catalogDatasetId.value == null
        ? undefined
        : computeCatalogTableLocation(catalogDatasetId.value, routeQuery.value)
    ),
  };
};

export type RealtimeRecordPage = ReturnType<typeof useRealtimeRecordPage>;
