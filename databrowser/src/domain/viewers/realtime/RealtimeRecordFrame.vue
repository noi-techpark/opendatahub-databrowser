<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The frame of a realtime record, a trip or an alert of the feed. It
keeps reading the feed, so the record stays current, and brings its own
sub-bar as the series page does; the record's view comes in its slot -->
<template>
  <section
    class="scroll-panel flex min-h-0 flex-1 flex-col"
    data-test="realtime-record"
  >
    <LivePageBar :live="live" :url="url" :tabs="tabs">
      <template #start>
        <RecordBackLink
          :to="listLocation"
          :label="t(`viewers.realtime.tabs.${entity}`)"
        />
      </template>
    </LivePageBar>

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
      data-tour="record-gone"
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
      :tree="tree ?? record"
      :root-name="t(`viewers.realtime.record.${entity}`)"
    />

    <slot v-else />
  </section>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import ContentAlignmentX from '@/components/content/ContentAlignmentX.vue';
import RecordBackLink from '../../datasets/ui/header/RecordBackLink.vue';
import FeedPanel from '../../live/ui/FeedPanel.vue';
import LivePageBar from '../../live/ui/LivePageBar.vue';
import LiveState from '../../live/ui/LiveState.vue';
import { useRealtimeText } from './realtimeText';
import type { RealtimeRecordPage } from './useRealtimeRecordPage';

const props = defineProps<{
  page: RealtimeRecordPage;
  // The record of the route in the last read; none once it left the feed
  record: object | undefined;
  // What the Feed view shows in place of the record, such as the feed's own
  // entity of a record the viewer has reshaped
  tree?: unknown;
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
