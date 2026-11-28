<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- One trip of a realtime feed, with its stop updates -->
<template>
  <RealtimeRecordFrame :page="page" :record="trip">
    <TripRecord v-if="trip != null" :trip="trip" :terms="format.terms" />
  </RealtimeRecordFrame>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { RealtimeBodyProps } from './format';
import RealtimeRecordFrame from './RealtimeRecordFrame.vue';
import TripRecord from './TripRecord.vue';
import { useRealtimeRecordPage } from './useRealtimeRecordPage';

const props = defineProps<RealtimeBodyProps>();

const page = useRealtimeRecordPage('trips', props.format);
const { feed, format, recordId } = page;

const trip = computed(() =>
  feed.value?.trips.find((candidate) => candidate.id === recordId.value)
);
</script>
