<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- Facts of a feed or one of its records, in two pairs of columns on a
desktop and one on a phone; a fact the feed does not give reads "–" -->
<template>
  <dl
    class="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-sm md:grid-cols-[auto_1fr_auto_1fr]"
  >
    <template v-for="fact in facts" :key="fact.label">
      <dt class="text-gray-700">{{ fact.label }}</dt>
      <dd class="min-w-0" :class="mono ? 'font-mono break-all' : 'break-words'">
        <a
          v-if="fact.href"
          :href="fact.href"
          class="underline"
          target="_blank"
          rel="noopener"
          >{{ fact.value }}</a
        >
        <template v-else>{{ fact.value ?? '–' }}</template>
      </dd>
    </template>
  </dl>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    facts: { label: string; value?: string; href?: string }[];
    mono?: boolean;
  }>(),
  { mono: false }
);
</script>
