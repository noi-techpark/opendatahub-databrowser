<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- An entry of a level 1 list that drills in; the slot names it -->
<template>
  <li>
    <button
      ref="button"
      type="button"
      class="flex min-h-15 w-full items-center gap-2.5 border-b border-gray-250 px-4 py-2.5 text-left hover:bg-gray-50"
      v-bind="$attrs"
      @click="emit('open')"
    >
      <span class="flex min-w-0 flex-1 flex-col gap-0.5"><slot /></span>
      <ChevronRight class="size-3 shrink-0" aria-hidden="true" />
    </button>
  </li>
</template>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import ChevronRight from '@/components/svg/ChevronRight.vue';

defineOptions({ inheritAttrs: false });

const emit = defineEmits<{ open: [] }>();

const button = useTemplateRef<HTMLButtonElement>('button');

// The list restores its own scroll, so the focus must not move it
defineExpose({ focus: () => button.value?.focus({ preventScroll: true }) });
</script>
