<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <div class="flex items-start gap-2">
    <div class="mt-px flex">
      <label class="inline-flex cursor-pointer items-center">
        <input
          ref="box"
          type="checkbox"
          class="size-5 cursor-pointer rounded-sm border-gray-400 text-green-700"
          :checked="item.selected"
          :aria-label="item.name"
          @change="emit('toggle', item.id)"
        />
      </label>
    </div>
    <div class="break-all">{{ item.name }}</div>
    <div
      v-if="item.selected || item.partial"
      :style="{ backgroundColor: item.color }"
      class="flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold"
    >
      {{ item.letter }}
    </div>

    <span v-if="item.error" class="relative mt-1 inline-flex">
      <button
        type="button"
        class="flex items-center rounded-sm"
        :aria-expanded="errorOpen"
        :aria-label="item.error"
        @click="errorOpen = !errorOpen"
      >
        <MapIcon name="warning" class="size-5 text-red-500" />
      </button>
      <div
        v-if="errorOpen"
        class="absolute top-full left-0 z-50 mt-2 w-max max-w-xs rounded-sm bg-white p-4 text-red-500 shadow-md ring-1 ring-gray-400"
        role="alert"
      >
        {{ item.error }}
      </div>
    </span>

    <MapIcon
      v-if="item.fetching"
      name="cycle"
      class="animate-spin text-dialog"
      role="status"
    />
    <template
      v-else-if="item.count !== undefined && (item.selected || item.partial)"
    >
      ({{ count }})
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUpdated, ref } from 'vue';
import { formatCount } from '../../lib/i18n';
import type { Language } from '../../lib/types';
import type { ListItem } from '../../lib/useCollectionList';
import MapIcon from '../MapIcon.vue';

const props = defineProps<{ item: ListItem; language: Language }>();

const emit = defineEmits<{ toggle: [id: string] }>();

const box = ref<HTMLInputElement>();
const errorOpen = ref(false);

const count = computed(() =>
  formatCount(props.language, props.item.count ?? 0)
);

const syncIndeterminate = () => {
  if (box.value) box.value.indeterminate = props.item.partial;
};

onMounted(syncIndeterminate);
onUpdated(syncIndeterminate);
</script>
