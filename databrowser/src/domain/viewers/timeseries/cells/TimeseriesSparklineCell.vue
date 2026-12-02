<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <div ref="cell" class="w-full" data-test="timeseries-sparkline-cell">
    <SeriesSparkline
      v-bind="sparklineText"
      :points="points"
      :failed="isError"
      :range="range"
      :period="data?.period ?? 1"
      :label="label"
      :gaps="defaultGaps"
    />
  </div>
</template>

<script setup lang="ts">
import { useIntersectionObserver } from '@vueuse/core';
import { SeriesSparkline } from 'opendatahub-vue-design';
import { computed, ref, useAttrs, useTemplateRef } from 'vue';
import { useSparklineText } from '@/components/chart/useSparklineText';
import { defaultGaps } from '../../../timeseries/chartGaps';
import { TimeRange } from '../../../timeseries/ranges';
import { useSparkline } from '../../../timeseries/useTimeseries';
import { useSeriesSource } from '../useSeriesSource';

// The column's params map a station type to the data type it draws; they
// reach the cell as attributes named by the station type
defineOptions({ inheritAttrs: false });

const props = withDefaults(
  defineProps<{ stationType?: string; stationCode?: string }>(),
  { stationType: undefined, stationCode: undefined }
);

const attrs = useAttrs();
const sparklineText = useSparklineText();

const DAY = 86_400_000;
// The end is rounded, so the rows of one page and a page seen again share
// their requests while the values are fresh
const STEP = 5 * 60_000;
const end = Math.floor(Date.now() / STEP) * STEP;
const range: TimeRange = { from: end - DAY, to: end };

const dataType = computed(() => {
  const value =
    props.stationType == null ? undefined : attrs[props.stationType];
  return typeof value === 'string' && value !== '' ? value : undefined;
});

const label = computed(() => `${dataType.value ?? ''}, ${props.stationCode}`);

// Each cell loads its own values once it is on screen
const cell = useTemplateRef<HTMLElement>('cell');
const visible = ref(false);
const { stop } = useIntersectionObserver(cell, ([entry]) => {
  if (entry?.isIntersecting) {
    visible.value = true;
    stop();
  }
});

// Read within the scope of the distribution on the page
const { scope } = useSeriesSource();

const query = computed(() =>
  scope.value == null ||
  scope.value.stype !== props.stationType ||
  props.stationCode == null ||
  dataType.value == null
    ? undefined
    : {
        scope: scope.value,
        scode: props.stationCode,
        tname: dataType.value,
        range,
      }
);

const { data, isError, isSuccess } = useSparkline(query, visible);

// A station type without a data type has nothing to load: it is empty at once
const points = computed(() => {
  if (dataType.value == null) return [];
  if (!isSuccess.value) return undefined;
  return data.value?.points ?? [];
});
</script>
