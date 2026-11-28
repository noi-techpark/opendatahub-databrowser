<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The lanes of a chart that draw text series as coloured spans -->
<template>
  <g v-for="lane in lanes" :key="lane.key">
    <text :x="ml" :y="lane.y - 4" class="fill-gray-900 text-2xs font-semibold">
      {{ lane.label }}
    </text>
    <g
      v-for="segment in lane.segments"
      :key="segment.from"
      data-test="timeseries-chart-band-segment"
    >
      <title>{{ segment.title }}</title>
      <rect
        :x="segment.x"
        :y="lane.y"
        :width="segment.width"
        :height="LANE_HEIGHT"
        :class="segment.tint.fill"
      />
      <line
        :x1="segment.x"
        :x2="segment.x"
        :y1="lane.y"
        :y2="lane.y + LANE_HEIGHT"
        :class="segment.tint.stroke"
        stroke-width="1.5"
      />
      <text
        v-if="segment.labelled"
        :x="segment.x + segment.width / 2"
        :y="lane.y + 14"
        text-anchor="middle"
        class="text-[11px] font-semibold"
        :class="segment.tint.text"
      >
        {{ segment.value }}
      </text>
    </g>
  </g>
</template>

<script setup lang="ts">
import { LANE_HEIGHT, type ChartLayout } from './useChartLayout';

defineProps<{ lanes: ChartLayout['lanes']['value']; ml: number }>();
</script>
