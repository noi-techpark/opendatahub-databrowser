<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <span class="relative inline-flex" @keydown.esc="open = false">
    <button
      type="button"
      class="flex items-center rounded-sm"
      :aria-expanded="open"
      :aria-label="title"
      @click="open = !open"
    >
      <MapIcon name="info" class="h-3 w-3 text-green-500" />
    </button>
    <div
      v-if="open"
      class="absolute top-full left-0 z-50 mt-2 w-max max-w-sm rounded-sm bg-white shadow-md ring-1 ring-gray-400"
      role="note"
    >
      <button
        type="button"
        class="float-right m-2 flex size-9 items-center justify-center rounded-sm border-none text-green-500 hover:bg-green-400/10"
        :aria-label="closeLabel"
        @click="open = false"
      >
        <MapIcon name="close" />
      </button>
      <div class="p-4 pb-0 font-bold text-gray-500">{{ title }}</div>
      <div class="flex max-w-sm flex-col gap-3 p-4 pt-2">
        <slot></slot>
      </div>
    </div>
  </span>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import MapIcon from '../MapIcon.vue';

defineProps<{ title: string; closeLabel: string }>();

const open = ref(false);
</script>
