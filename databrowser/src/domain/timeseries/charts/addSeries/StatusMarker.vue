<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- A word that marks a station or series: stale, not active, not in the
catalog, or a forecast. The word carries the meaning; the border only tells
them apart -->
<template>
  <span
    class="inline-flex items-center rounded-sm border bg-white px-1.5 text-xs font-semibold whitespace-nowrap text-gray-900"
    :class="styles[kind]"
    :data-test="`marker-${kind}`"
    >{{ t(`timeseries.charts.add.markers.${kind}`) }}</span
  >
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';

export type MarkerKind = 'stale' | 'inactive' | 'uncataloged' | 'forecast';

defineProps<{ kind: MarkerKind }>();

const { t } = useI18n();

const styles: Record<MarkerKind, string> = {
  stale: 'border-gray-600 bg-gray-100',
  inactive: 'border-dashed border-gray-600',
  uncataloged: 'border-dotted border-gray-600',
  forecast: 'border-green-500',
};
</script>
