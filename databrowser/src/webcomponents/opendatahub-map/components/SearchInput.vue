<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <div
    class="flex h-11 items-center justify-between gap-2 rounded-sm border border-lightgray bg-white p-2 py-5 text-black focus-within:border-green-500 focus-within:bg-green-500/10"
  >
    <MapIcon name="search" class="size-5 text-green-500" />
    <input
      :id="id"
      v-model="text"
      type="text"
      class="w-full border-none bg-transparent pl-0 text-sm focus:ring-0"
      :placeholder="placeholder"
      :aria-label="label"
    />
    <div class="flex items-center gap-2">
      <button
        type="button"
        class="rounded-sm p-1 text-green-500"
        :class="{ hidden: !text }"
        :aria-label="clearLabel"
        @click="text = ''"
      >
        <MapIcon name="close" class="size-4" />
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import MapIcon from './MapIcon.vue';

const text = defineModel<string>({ default: '' });

defineProps<{
  id?: string;
  placeholder: string;
  label: string;
  clearLabel: string;
}>();
</script>
