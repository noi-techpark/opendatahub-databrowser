<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The time axis of a chart: its line, ticks and labels -->
<template>
  <g class="text-xs">
    <line
      :x1="ml"
      :x2="width - mr"
      :y1="axisY"
      :y2="axisY"
      class="stroke-gray-300"
    />
    <g v-for="tick in ticks" :key="tick.t">
      <line
        :x1="x(tick.t)"
        :x2="x(tick.t)"
        :y1="axisY"
        :y2="axisY + 4"
        class="stroke-gray-300"
      />
      <text
        :x="x(tick.t)"
        :y="axisY + 16"
        text-anchor="middle"
        class="fill-gray-700"
        :class="{ 'font-semibold': tick.major }"
      >
        {{ tick.label }}
      </text>
    </g>
  </g>
</template>

<script setup lang="ts">
import type { ChartLayout } from './useChartLayout';

defineProps<{
  ticks: ChartLayout['ticks']['value'];
  x: ChartLayout['x'];
  axisY: number;
  width: number;
  ml: number;
  mr: number;
}>();
</script>
