<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- A value of an archive: a link when it names an entity of the
graph, with a quieter hint beside it and, for a value that may name several,
a link to each -->
<template>
  <span
    v-if="cell != null"
    class="inline-flex max-w-full flex-wrap items-baseline gap-x-1.5"
    :title="cell.text"
  >
    <InternalLink
      v-if="cell.to"
      :to="cell.to"
      :class="{ 'font-mono text-sm break-all': cell.mono }"
      :data-tour="cell.tourKey ? 'transit-link' : undefined"
      :data-tour-key="cell.tourKey"
      @click.stop
      >{{ cell.text }}</InternalLink
    >
    <span
      v-else
      :class="{
        'font-mono text-sm break-all': cell.mono,
        'text-gray-500': cell.text === '–',
      }"
      >{{ cell.text }}</span
    >
    <!-- The flex gap spaces the hint on screen, the space for a screen
    reader and a copy -->
    <template v-if="cell.hint">
      {{ ' ' }}<span class="text-xs text-gray-700">{{ cell.hint }}</span>
    </template>
    <template v-for="link in cell.links" :key="link.text">
      {{ ' '
      }}<InternalLink :to="link.to" class="text-sm" @click.stop>{{
        link.text
      }}</InternalLink>
    </template>
  </span>
</template>

<script setup lang="ts">
import InternalLink from '@/components/link/InternalLink.vue';
import type { CellValue } from '../present';

// Absent while a configured table shows its loading rows
defineProps<{ cell?: CellValue }>();
</script>
