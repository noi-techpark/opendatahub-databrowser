<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <li class="leading-5">
    <details v-if="isBranch" :open="open" @toggle="onToggle">
      <summary
        class="cursor-pointer select-none focus-visible:ring-2 focus-visible:ring-green-500 focus-visible:outline-hidden"
      >
        <span class="text-gray-700">{{ name }}</span>
        <span class="text-gray-600">{{ countText }}</span>
      </summary>
      <ul class="ml-4 border-l border-gray-250 pl-2">
        <FeedTreeNode
          v-for="[key, child] in shown"
          :key="key"
          :name="key"
          :path="`${path}/${key}`"
          :value="child"
          :depth="depth + 1"
          :open-depth="openDepth"
        />
        <li v-if="hidden > 0" class="text-gray-600">
          {{ t('live.feed.more', { count: hidden }) }}
        </li>
      </ul>
    </details>
    <template v-else>
      <span class="text-gray-700">{{ name }}</span
      >:
      <span :class="leafClass" class="break-all">{{ leafText }}</span>
    </template>
  </li>
</template>

<script setup lang="ts">
import { computed, inject } from 'vue';
import { openedNodes } from './feedTree';
import { useI18n } from 'vue-i18n';

const props = defineProps<{
  name: string;
  // Where the node is in the tree, which names it across reads
  path: string;
  value: unknown;
  depth: number;
  openDepth: number;
}>();

const { t } = useI18n();

const opened = inject(openedNodes, () => new Map(), true);

const open = computed(
  () => opened.get(props.path) ?? props.depth < props.openDepth
);

const onToggle = (event: Event) =>
  opened.set(props.path, (event.target as HTMLDetailsElement).open);

// Long lists are cut so a big feed stays responsive; Copy has everything
const limit = 50;

const isBranch = computed(
  () => typeof props.value === 'object' && props.value !== null
);

const entries = computed<[string, unknown][]>(() =>
  isBranch.value ? Object.entries(props.value as object) : []
);

const countText = computed(() =>
  Array.isArray(props.value)
    ? ` [${entries.value.length}]`
    : ` { ${entries.value.length} }`
);

const shown = computed(() => entries.value.slice(0, limit));

const hidden = computed(() => Math.max(0, entries.value.length - limit));

const leafText = computed(() =>
  typeof props.value === 'string' ? `"${props.value}"` : String(props.value)
);

const leafClass = computed(() =>
  typeof props.value === 'string' ? 'text-green-700' : 'text-hint-calm'
);
</script>
