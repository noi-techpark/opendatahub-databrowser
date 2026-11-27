<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- One trip or one alert of the feed, the record of a realtime
distribution. It keeps reading the feed, so its stop updates stay current,
and brings its own sub-bar as the series page does -->
<template>
  <section
    class="flex min-h-0 flex-1 flex-col overflow-y-auto"
    data-test="realtime-record"
  >
    <LiveBar
      :tabs="tabs"
      :active="state.tab"
      :status="live.status.value"
      :reading="live.reading.value"
      :updated-at="live.updatedAt.value"
      :next-at="live.nextAt.value"
      :size="live.size.value"
      :choice="live.policy.value.large"
      :paused="state.pause"
      @pause="url.set({ pause: $event })"
      @refresh="live.refresh"
      @choose="url.set({ refresh: $event })"
    >
      <template #start>
        <ButtonLink
          variant="ghost"
          size="xs"
          class="mr-2 flex h-6 shrink-0 items-center bg-white px-3 py-1 md:mr-6"
          :to="listLocation"
          data-test="record-back"
        >
          <IconStrokedArrowDown
            class="mr-1 -ml-1 size-5 rotate-90 stroke-current"
            aria-hidden="true"
          />
          {{ t(`viewers.realtime.tabs.${entity}`) }}
        </ButtonLink>
      </template>
    </LiveBar>

    <LiveState
      v-if="feed == null"
      :status="live.status.value"
      :url="accessUrl"
      :noun="t(`viewers.realtime.nouns.${entity}`)"
      :format="formatName"
      :interval="live.policy.value.interval"
    />

    <ContentAlignmentX
      v-else-if="trip == null && alert == null"
      class="flex flex-col gap-2 py-6"
      data-test="record-gone"
    >
      <h3 class="font-semibold">{{ t('viewers.realtime.record.gone') }}</h3>
      <p class="max-w-2xl text-sm text-gray-700">
        {{
          t(`viewers.realtime.record.goneHint.${entity}`, {
            at: text.time(feed.timestamp),
            id: recordId,
          })
        }}
      </p>
    </ContentAlignmentX>

    <FeedPanel
      v-else-if="state.tab === 'feed'"
      :url="accessUrl"
      :facts="[
        {
          label: t('viewers.realtime.facts.timestamp'),
          value: text.time(feed.timestamp),
        },
      ]"
      :tree="trip ?? alert"
      :root-name="t(`viewers.realtime.record.${entity}`)"
    />

    <TripRecord v-else-if="trip != null" :trip="trip" :terms="format.terms" />

    <AlertRecord
      v-else-if="alert != null"
      :alert="alert"
      :terms="format.terms"
      :at="readTime"
    />
  </section>
</template>

<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';
import ButtonLink from '@/components/button/ButtonLink.vue';
import ContentAlignmentX from '@/components/content/ContentAlignmentX.vue';
import IconStrokedArrowDown from '@/components/svg/IconStrokedArrowDown.vue';
import { useCatalogContextStore } from '../../catalog/catalogContextStore';
import { computeCatalogTableLocation } from '../../catalog/catalogLocation';
import { useTableViewRouteQueryStore } from '../../datasets/ui/tableView/tableViewRouteQueryStore';
import { provideLiveClock } from '../../live/liveClock';
import FeedPanel from '../../live/ui/FeedPanel.vue';
import LiveBar from '../../live/ui/LiveBar.vue';
import LiveState from '../../live/ui/LiveState.vue';
import type { FormatOf } from './format';
import { useRealtimeFeed } from './useRealtimeFeed';
import AlertRecord from './AlertRecord.vue';
import TripRecord from './TripRecord.vue';
import { useRealtimeText } from './useRealtimeRows';
import { useRealtimeUrl } from './urlState';

const props = defineProps<{ formatOf: FormatOf }>();

provideLiveClock();

const { t } = useI18n();
const text = useRealtimeText();
const route = useRoute();
const url = useRealtimeUrl();
const state = computed(() => url.state.value);

const { entity, format, accessUrl, live, feed } = useRealtimeFeed(
  props.formatOf,
  url
);

const formatName = computed(() =>
  t(`viewers.realtime.formats.${format.value.id}`)
);
// The feed's time of the read, which says whether an alert is in force
const readTime = computed(
  () => feed.value?.timestamp ?? live.updatedAt.value ?? 0
);

const { recordId, distributionId } = storeToRefs(useCatalogContextStore());

const trip = computed(() =>
  entity.value === 'trips'
    ? feed.value?.trips.find((candidate) => candidate.id === recordId.value)
    : undefined
);

const alert = computed(() =>
  entity.value === 'alerts'
    ? feed.value?.alerts.find((candidate) => candidate.id === recordId.value)
    : undefined
);

const tabs = computed(() => {
  const to = (tab: 'view' | 'feed') => ({
    query: Object.fromEntries(
      url.schema.write({ tab }, route.fullPath.split('?')[1] ?? '')
    ),
  });
  return [
    {
      id: 'view',
      label: t(`viewers.realtime.record.tabs.${entity.value}`),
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
const listLocation = computed(() =>
  distributionId.value == null
    ? undefined
    : computeCatalogTableLocation(distributionId.value, routeQuery.value)
);
</script>
