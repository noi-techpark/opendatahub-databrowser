<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <circle v-if="shape === 'circle'" :cx="x" :cy="y" :r="size / 2" />
  <rect
    v-else-if="shape === 'square'"
    :x="x - size * 0.42"
    :y="y - size * 0.42"
    :width="size * 0.84"
    :height="size * 0.84"
  />
  <path
    v-else-if="shape === 'triangle'"
    :d="`M${x} ${y - size / 2}l${size / 2} ${size * 0.9}h${-size}z`"
  />
  <path
    v-else-if="shape === 'triangle-down'"
    :d="`M${x} ${y + size / 2}l${size / 2} ${-size * 0.9}h${-size}z`"
  />
  <path
    v-else
    :d="`M${x} ${y - size / 2}l${size / 2} ${size / 2}l${-size / 2} ${size / 2}l${-size / 2} ${-size / 2}z`"
  />
</template>

<script setup lang="ts">
import type { MarkerShape } from './seriesStyle';

withDefaults(
  defineProps<{
    shape: MarkerShape;
    x: number;
    y: number;
    size?: number;
  }>(),
  { size: 10 }
);
</script>
