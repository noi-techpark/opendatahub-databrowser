<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The time of a last value relative to now, with the absolute time in the
text for screen readers and on hover -->
<template>
  <time
    v-if="freshness.time != null"
    :datetime="new Date(freshness.time).toISOString()"
    :title="absolute"
    class="text-xs text-gray-700"
    data-test="freshness-time"
    >{{ relative
    }}<span class="sr-only"
      >, {{ t('timeseries.charts.add.time.at', { time: absolute }) }}</span
    ></time
  >
  <span v-else class="text-xs text-gray-700" data-test="freshness-time">{{
    t('timeseries.charts.add.time.unknown')
  }}</span>
</template>

<script setup lang="ts">
import { format, formatDistanceStrict } from 'date-fns';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import type { Freshness } from './freshness';

const props = defineProps<{ freshness: Freshness }>();

const { t } = useI18n();

const MINUTE = 60_000;

const absolute = computed(() =>
  props.freshness.time == null ? '' : format(props.freshness.time, 'PPp')
);

const relative = computed(() => {
  const { time, age, ahead } = props.freshness;
  if (time == null || age == null) return '';
  if (ahead) return t('timeseries.charts.add.time.ahead');
  if (age < MINUTE) return t('timeseries.charts.add.time.justNow');
  return formatDistanceStrict(time, time + age, { addSuffix: true });
});
</script>
