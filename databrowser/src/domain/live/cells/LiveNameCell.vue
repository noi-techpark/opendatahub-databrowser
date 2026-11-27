<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- A name over the id or code the feed gives with it -->
<template>
  <div class="flex min-w-0 flex-col items-start">
    <span class="font-semibold" :class="{ 'text-gray-600': dimmed }">{{
      title
    }}</span>
    <span
      v-if="code && code !== title"
      class="max-w-full truncate font-mono text-xs text-gray-700"
      :title="code"
      >{{ code }}</span
    >
  </div>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{ title?: string; code?: string; dimmed?: boolean }>(),
  { title: '–', code: undefined, dimmed: false }
);
</script>
