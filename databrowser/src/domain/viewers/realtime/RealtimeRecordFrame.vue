<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The frame of a realtime record, a trip or an alert of the feed. It
keeps reading the feed, so the record stays current, and brings its own
sub-bar as the series page does; the record's view comes in its slot -->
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
      v-else-if="record == null"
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
      :tree="record"
      :root-name="t(`viewers.realtime.record.${entity}`)"
    />

    <slot v-else />
  </section>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import ButtonLink from '@/components/button/ButtonLink.vue';
import ContentAlignmentX from '@/components/content/ContentAlignmentX.vue';
import IconStrokedArrowDown from '@/components/svg/IconStrokedArrowDown.vue';
import FeedPanel from '../../live/ui/FeedPanel.vue';
import LiveBar from '../../live/ui/LiveBar.vue';
import LiveState from '../../live/ui/LiveState.vue';
import { useRealtimeText } from './realtimeText';
import type { RealtimeRecordPage } from './useRealtimeRecordPage';

const props = defineProps<{
  page: RealtimeRecordPage;
  // The record of the route in the last read; none once it left the feed
  record: object | undefined;
}>();

const { t } = useI18n();
const text = useRealtimeText();

// The body makes the page once; taken apart, its refs unwrap in the template
const {
  entity,
  tabs,
  state,
  live,
  url,
  accessUrl,
  feed,
  formatName,
  recordId,
  listLocation,
} = props.page;
</script>
