<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The station type and the provider of the distribution that holds a
station, with the distribution's full title for screen readers and on hover -->
<template>
  <span class="inline-flex flex-wrap items-center gap-1.5 text-sm">
    <span
      class="rounded-sm border border-gray-300 bg-white px-1.5 text-xs whitespace-nowrap text-gray-900"
      >{{ stype }}</span
    >
    <template v-if="source != null">
      <span :title="source.title" data-test="source-provider">{{
        source.provider
      }}</span>
      <span class="sr-only">, {{ source.title }}</span>
    </template>
    <StatusMarker v-else kind="uncataloged" />
  </span>
</template>

<script setup lang="ts">
import type { SeriesSource } from './seriesSources';
import StatusMarker from './StatusMarker.vue';

withDefaults(defineProps<{ stype: string; source?: SeriesSource }>(), {
  source: undefined,
});
</script>
