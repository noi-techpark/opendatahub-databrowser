<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- One alert of a realtime feed, its texts in every language it has -->
<template>
  <RealtimeRecordFrame :page="page" :record="alert">
    <AlertRecord
      v-if="alert != null"
      :alert="alert"
      :terms="format.terms"
      :at="readTime"
    />
  </RealtimeRecordFrame>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import AlertRecord from './AlertRecord.vue';
import type { RealtimeBodyProps } from './format';
import RealtimeRecordFrame from './RealtimeRecordFrame.vue';
import { useRealtimeRecordPage } from './useRealtimeRecordPage';

const props = defineProps<RealtimeBodyProps>();

const page = useRealtimeRecordPage('alerts', props.format);
const { feed, format, recordId, readTime } = page;

const alert = computed(() =>
  feed.value?.alerts.find((candidate) => candidate.id === recordId.value)
);
</script>
