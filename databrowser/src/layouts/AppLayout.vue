<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <!-- The page fills the visible window and scrolls inside itself, never the
  window. It is positioned, so absolutely placed content, as a visually
  hidden table, scrolls with it rather than lengthening the window -->
  <div class="relative flex h-dvh flex-col overflow-y-auto">
    <AppHeader
      :is-menu-open="isMenuOpen"
      class="relative z-20"
      @toggle-menu="toggleMenu"
    />
    <slot></slot>
    <AppFooter v-if="showAppFooter" />
    <div
      class="fixed inset-x-0 top-0 z-10 bg-black/60"
      :class="isMenuOpen ? 'h-full' : 'h-0'"
    ></div>
  </div>
</template>

<script setup lang="ts">
import AppHeader from './AppHeader.vue';
import AppFooter from './AppFooter.vue';
import { ref } from 'vue';

withDefaults(defineProps<{ showAppFooter?: boolean }>(), {
  showAppFooter: true,
});

const isMenuOpen = ref(false);

function toggleMenu() {
  isMenuOpen.value = !isMenuOpen.value;
}
</script>
