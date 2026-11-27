<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- One trip of the feed: what the feed says of it and its stop updates -->
<template>
  <ContentAlignmentX class="flex flex-col gap-3 py-4">
    <div class="flex flex-wrap items-center gap-2">
      <h2 class="text-lg font-semibold">
        {{ term('route') }} {{ trip.routeId ?? '–' }}
      </h2>
      <TagCustom
        v-if="trip.cancelled"
        :text="t('viewers.realtime.delay.cancelled')"
        type="red"
        size="xs"
        has-dot
      />
    </div>
    <FactList :facts="tripFacts" mono />
    <h3 class="font-semibold">
      {{ t('viewers.realtime.record.stopUpdates', { stop: term('stop') }) }}
      <span class="font-normal text-gray-700">· {{ trip.stops.length }}</span>
    </h3>
    <p class="text-sm text-gray-700">
      {{
        trip.stops.some((stop) => stop.aimed != null)
          ? t('viewers.realtime.record.timesHint')
          : t('viewers.realtime.record.delaysHint')
      }}
    </p>
  </ContentAlignmentX>
  <div class="flex min-w-0 flex-col">
    <TableContent :rows="stopRecords" :cols="stopCols" :show-detail="false" />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import ContentAlignmentX from '@/components/content/ContentAlignmentX.vue';
import TagCustom from '@/components/tag/TagCustom.vue';
import TableContent from '../../datasets/ui/tableView/TableContent.vue';
import { computeRecordRows } from '../../datasets/ui/tableView/load/tableRows';
import FactList from '../../live/ui/FactList.vue';
import { stopColumns } from './columns';
import type { RealtimeFormat } from './format';
import type { Trip } from './model';
import { useRealtimeText } from './useRealtimeRows';

const props = defineProps<{ trip: Trip; terms: RealtimeFormat['terms'] }>();

const { t } = useI18n();

const text = useRealtimeText();

const term = (key: string) => t(`viewers.realtime.terms.${props.terms}.${key}`);

const tripFacts = computed(() => [
  { label: term('trip'), value: props.trip.tripId },
  {
    label: t('viewers.realtime.record.direction'),
    value: props.trip.direction,
  },
  {
    label: t('viewers.realtime.record.serviceDate'),
    value: props.trip.startDate,
  },
  { label: term('vehicle'), value: props.trip.vehicle },
  {
    label: t('viewers.realtime.columns.largestDelay'),
    value: text.delay(props.trip.largestDelay),
  },
  {
    label: t('viewers.realtime.record.reported'),
    value: text.time(props.trip.reportedAt),
  },
]);

const stopCols = computed(() => stopColumns(t, props.terms));

const stopRecords = computed(() =>
  computeRecordRows(
    stopCols.value,
    props.trip.stops.map((stop) => ({
      ...stop,
      order: stop.order == null ? '–' : String(stop.order),
      aimedText: text.clock(stop.aimed),
      expectedText: text.clock(stop.expected),
    })),
    (stop) => `${stop.order}:${stop.stopId}`
  )
);
</script>
