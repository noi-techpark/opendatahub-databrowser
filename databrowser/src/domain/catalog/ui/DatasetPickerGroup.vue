<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- A group of the selector, a dataset or the recent picks: a tree item
that owns its distributions. Its header folds it and counts them, "2 of 6"
while searching, and stays at the top of the list while its rows scroll -->
<template>
  <div :id="domId" role="treeitem" aria-level="1" :aria-expanded="expanded">
    <div
      class="sticky top-0 z-10 flex cursor-pointer items-center gap-2 border-l-4 py-2 pr-3 pl-2"
      :class="
        active
          ? 'border-green-500 bg-gray-50'
          : 'border-transparent bg-white hover:bg-gray-50'
      "
      data-test="picker-group-header"
      @click="emit('toggle')"
    >
      <IconArrowDown
        class="size-4 shrink-0 transition-transform"
        :class="{ '-rotate-90': !expanded }"
        aria-hidden="true"
      />
      <IconClock v-if="recent" class="size-4 shrink-0" aria-hidden="true" />
      <span class="flex min-w-0 flex-1 flex-col">
        <HighlightedText :text="title" :words="words" class="font-semibold" />
        <span v-if="subtitle" class="text-xs text-dialog">{{ subtitle }}</span>
      </span>
      <span
        class="shrink-0 text-xs text-dialog"
        data-test="picker-group-count"
        >{{ count }}</span
      >
    </div>
    <div v-if="expanded" role="group">
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
import IconArrowDown from '@/components/svg/IconArrowDown.vue';
import IconClock from '@/components/svg/IconClock.vue';
import HighlightedText from '@/components/text/HighlightedText.vue';

withDefaults(
  defineProps<{
    domId: string;
    title: string;
    subtitle?: string;
    count: string;
    expanded: boolean;
    active: boolean;
    words: readonly string[];
    recent?: boolean;
  }>(),
  { subtitle: undefined, recent: false }
);

const emit = defineEmits<{ toggle: [] }>();
</script>
