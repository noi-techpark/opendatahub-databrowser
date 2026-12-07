<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <ul class="divide-y" :aria-label="label">
    <li v-for="parent in items" :key="parent.id">
      <div class="flex items-center justify-between p-2">
        <CollectionSelectorItem
          :item="parent"
          :language="language"
          @toggle="emit('toggleCollection', $event)"
        />
        <button
          v-if="parent.expandable"
          type="button"
          class="self-start rounded-sm border border-none border-lightgray px-2.5 py-2 leading-tight text-green-500 hover:border-green-400 hover:bg-green-400/10 focus-visible:border-green-400 focus-visible:bg-green-400/10 focus-visible:text-green-500 focus-visible:outline-hidden"
          :aria-expanded="isOpen(parent.id)"
          :aria-label="expandLabel(parent)"
          @click="toggleParent(parent.id)"
        >
          <MapIcon
            name="arrowLine"
            :class="isOpen(parent.id) ? '-rotate-90' : 'rotate-90'"
          />
        </button>
      </div>
      <ul v-if="parent.expandable && isOpen(parent.id)" class="ml-4 divide-y">
        <li v-for="child in parent.children" :key="child.id" class="p-2">
          <CollectionSelectorItem
            :item="child"
            :language="language"
            @toggle="emit('toggleDataset', $event)"
          />
        </li>
      </ul>
    </li>
  </ul>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { translate } from '../../lib/i18n';
import type { Language } from '../../lib/types';
import type { ListItem } from '../../lib/useCollectionList';
import MapIcon from '../MapIcon.vue';
import CollectionSelectorItem from './CollectionSelectorItem.vue';

const props = defineProps<{
  items: ListItem[];
  language: Language;
  label: string;
}>();

const emit = defineEmits<{
  toggleCollection: [id: string];
  toggleDataset: [id: string];
  expand: [id: string];
}>();

const open = ref<Record<string, boolean>>({});

const isOpen = (id: string) => open.value[id] === true;

const expandLabel = (item: ListItem) =>
  translate(props.language, isOpen(item.id) ? 'collapse' : 'expand', {
    title: item.name,
  });

function toggleParent(id: string) {
  const next = !isOpen(id);
  open.value = { ...open.value, [id]: next };
  if (next) emit('expand', id);
}
</script>
