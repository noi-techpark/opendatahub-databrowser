<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <svg
    viewBox="0 0 22 12"
    class="h-3 w-[22px] shrink-0"
    aria-hidden="true"
    focusable="false"
  >
    <template v-if="entry.kind === 'number'">
      <line
        x1="0"
        x2="22"
        y1="6"
        y2="6"
        :class="entry.style.stroke"
        :stroke-dasharray="entry.style.dash"
        stroke-width="2"
      />
      <ChartMarker
        :shape="entry.style.marker"
        :x="11"
        :y="6"
        :size="9"
        :class="entry.style.fill"
      />
    </template>
    <template v-else>
      <rect
        v-for="i in 3"
        :key="i"
        :x="(i - 1) * 7 + 1"
        y="2"
        width="6"
        height="8"
        :class="bandTint(i - 1).fill"
      />
    </template>
  </svg>
</template>

<script setup lang="ts">
import ChartMarker from './ChartMarker.vue';
import type { LegendEntry } from './entries';
import { bandTint } from './seriesStyle';

defineProps<{ entry: LegendEntry }>();
</script>
