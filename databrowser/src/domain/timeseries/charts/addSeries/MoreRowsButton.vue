<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- A row of a list that shows more of it. When the last step takes it away
while it holds the focus, the focus stays in the panel -->
<template>
  <button
    ref="button"
    type="button"
    class="w-full border-b border-gray-250 px-4 py-2 text-left text-sm font-semibold text-green-500 hover:bg-gray-50"
  >
    <slot />
  </button>
</template>

<script setup lang="ts">
import { onBeforeUnmount, useTemplateRef } from 'vue';
import { usePanelFocus } from './panelFocus';

const focusPanel = usePanelFocus();
const button = useTemplateRef<HTMLButtonElement>('button');

onBeforeUnmount(() => {
  if (button.value != null && document.activeElement === button.value) {
    focusPanel();
  }
});
</script>
