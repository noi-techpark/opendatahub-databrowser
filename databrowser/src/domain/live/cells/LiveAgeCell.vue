<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The age of a report, ticking from the page's clock, greyed past 5
minutes: the vehicle may have left the feed's coverage. Data age, not a
judgement of the feed -->
<template>
  <span v-if="at == null" class="text-gray-600">–</span>
  <span
    v-else
    class="flex flex-col items-start"
    :class="{ 'text-gray-600': stale }"
  >
    <span class="tabular-nums">{{
      t('live.ago', { age: t(text.key, text.params) })
    }}</span>
    <span v-if="stale" class="text-xs">{{ t('live.stale') }}</span>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useLiveClock } from '../liveClock';
import { staleAfterMs } from '../liveStyle';
import { age } from '../liveTime';

// When it was reported, on this device's clock
const props = withDefaults(defineProps<{ at?: number }>(), { at: undefined });

const { t } = useI18n();

const now = useLiveClock();

const elapsed = computed(() =>
  props.at == null ? 0 : Math.max(0, now.value.getTime() - props.at)
);

const stale = computed(() => elapsed.value > staleAfterMs);

const text = computed(() => age(elapsed.value / 1000));
</script>
