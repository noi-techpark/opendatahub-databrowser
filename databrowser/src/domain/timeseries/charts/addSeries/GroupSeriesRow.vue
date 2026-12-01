<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- A series of a station type group: its station, the leaf of a JSON value,
its provider and its period -->
<template>
  <SeriesRow
    :series="series"
    :checked="checked"
    :shown="shown"
    @toggle="emit('toggle', $event)"
    @parts="emit('parts', $event)"
  >
    <span class="font-semibold break-words">{{ series.stationName }}</span>
    <span class="text-gray-700"> ({{ series.info.ref.scode }})</span>
    <span v-if="series.info.ref.leaf" class="block text-xs">{{
      series.info.label
    }}</span>
    <span class="mt-0.5 flex flex-wrap items-center gap-1.5">
      <span v-if="series.source != null" :title="series.source.title"
        >{{ series.source.provider
        }}<span class="sr-only">, {{ series.source.title }}</span></span
      >
      <StatusMarker v-else kind="uncataloged" />
      <span class="text-xs text-gray-700">{{
        t('timeseries.charts.every', {
          period: periodText(series.info.ref.mperiod),
        })
      }}</span>
    </span>
  </SeriesRow>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { usePeriodText } from '../../ui/usePeriodText';
import type { PickableSeries } from './pickableSeries';
import SeriesRow from './SeriesRow.vue';
import StatusMarker from './StatusMarker.vue';

defineProps<{ series: PickableSeries; checked: boolean; shown: boolean }>();

const emit = defineEmits<{
  toggle: [on: boolean];
  parts: [button: HTMLElement];
}>();

const { t } = useI18n();
const periodText = usePeriodText();
</script>
