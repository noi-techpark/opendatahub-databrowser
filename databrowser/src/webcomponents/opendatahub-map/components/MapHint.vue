<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <div v-if="visible" class="bg-dialog px-4 py-2 text-white">
    <div class="flex items-center justify-between gap-3">
      <div class="grow font-semibold">{{ title }}</div>
      <button type="button" :aria-label="closeLabel" @click="hide">
        <MapIcon name="close" class="size-4 rounded-full border" />
      </button>
    </div>
    <div class="mr-8"><slot></slot></div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import MapIcon from './MapIcon.vue';

defineProps<{ title: string; closeLabel: string }>();

const storageKey = 'opendatahub-map:hide-note';

function stored() {
  try {
    return localStorage.getItem(storageKey) === 'true';
  } catch {
    return false;
  }
}

const visible = ref(!stored());

function hide() {
  visible.value = false;
  try {
    localStorage.setItem(storageKey, 'true');
  } catch {
    // The note stays hidden for this session only.
  }
}
</script>
