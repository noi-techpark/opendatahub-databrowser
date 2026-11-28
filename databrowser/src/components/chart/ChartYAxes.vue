<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The gridlines and the value axes of a chart, one per unit -->
<template>
  <g v-if="axes.length > 0" class="text-xs">
    <line
      v-for="(tick, i) in axes[0].scale.ticks"
      :key="`grid-${i}`"
      :x1="ml"
      :x2="width - mr"
      :y1="axes[0].y(tick)"
      :y2="axes[0].y(tick)"
      class="stroke-gray-300"
      data-test="timeseries-chart-gridline"
    />
    <g v-for="axis in axes" :key="axis.unit">
      <text
        v-for="(tick, i) in axis.scale.ticks"
        :key="tick"
        :x="axis.side === 'left' ? ml - 6 : width - mr + 6"
        :y="axis.y(tick) + 4"
        :text-anchor="axis.side === 'left' ? 'end' : 'start'"
        class="fill-gray-700"
      >
        {{ axis.labels[i] }}
      </text>
      <text
        :x="axis.side === 'left' ? ml - 6 : width - mr + 6"
        :y="top - 8"
        :text-anchor="axis.side === 'left' ? 'end' : 'start'"
        class="fill-gray-900 text-2xs font-semibold"
        data-test="timeseries-chart-unit"
      >
        {{ axis.name }}
      </text>
    </g>
  </g>
</template>

<script setup lang="ts">
import type { ChartLayout } from './useChartLayout';

defineProps<{
  axes: ChartLayout['axes']['value'];
  width: number;
  top: number;
  ml: number;
  mr: number;
}>();
</script>
