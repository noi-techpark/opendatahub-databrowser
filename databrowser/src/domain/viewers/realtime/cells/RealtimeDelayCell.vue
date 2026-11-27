<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <span v-if="cancelled" class="font-semibold text-hint-error">{{
    t('viewers.realtime.delay.cancelled')
  }}</span>
  <span v-else-if="seconds == null" class="text-gray-600">–</span>
  <span v-else class="tabular-nums" :class="tone">{{ delay(seconds) }}</span>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRealtimeText } from '../useRealtimeRows';

const props = withDefaults(
  defineProps<{ seconds?: number; cancelled?: boolean }>(),
  { seconds: undefined, cancelled: false }
);

const { t } = useI18n();

const { delay } = useRealtimeText();

// Rounded to the minute as passengers read it; under a minute is on time
const tone = computed(() => {
  const minutes = Math.round((props.seconds ?? 0) / 60);
  if (minutes >= 5) return 'font-semibold text-hint-error';
  return minutes === 0 ? 'text-green-700' : '';
});
</script>
