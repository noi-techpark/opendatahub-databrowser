<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <!-- One tree for both widths: crossing the breakpoint moves the rail, it never rebuilds the map -->
  <div
    class="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)_auto] md:grid-cols-[380px_minmax(0,1fr)] md:grid-rows-[auto_minmax(0,1fr)]"
    data-test="home"
  >
    <div
      class="z-20 flex flex-col gap-2 border-b border-gray-250 bg-white p-3 md:col-start-1 md:row-start-1 md:border-r"
    >
      <slot name="switch"></slot>
      <slot name="search"></slot>
    </div>
    <!-- The map holds a minimum height of its own; the open sheet takes the row from it, never overlaps it -->
    <div
      class="relative min-h-0 overflow-hidden md:col-start-2 md:row-span-2 md:row-start-1"
      data-tour="home-map"
    >
      <slot></slot>
    </div>
    <div
      class="flex min-h-0 flex-col border-t border-gray-300 bg-white md:col-start-1 md:row-start-2 md:border-t-0 md:border-r md:border-gray-250"
      data-test="home-sheet"
    >
      <button
        type="button"
        class="flex min-h-12 w-full shrink-0 items-center gap-3 px-4 text-left md:hidden"
        :aria-expanded="railOpen"
        :aria-controls="railId"
        data-test="home-sheet-toggle"
        data-tour="home-sheet-toggle"
        @click="railOpen = !railOpen"
      >
        <span class="font-semibold">{{ t('home.rail.title') }}</span>
        <span class="min-w-0 flex-1 truncate text-sm text-gray-700">
          {{ summary }}
        </span>
        <IconStrokedArrowUp
          class="size-5 shrink-0 stroke-current transition-transform"
          :class="railOpen ? 'rotate-180' : ''"
          aria-hidden="true"
        />
      </button>
      <div
        :id="railId"
        class="flex min-h-0 flex-col max-md:max-h-[40dvh] md:flex-1"
        :class="railOpen ? '' : 'max-md:hidden'"
        data-test="home-rail-area"
      >
        <slot name="rail"></slot>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useId } from 'vue';
import { useI18n } from 'vue-i18n';
import IconStrokedArrowUp from '@/components/svg/IconStrokedArrowUp.vue';

defineProps<{
  /** What is on the map, on the closed sheet of a phone. */
  summary: string;
}>();

defineSlots<{
  default(): unknown;
  rail(): unknown;
  switch(): unknown;
  search(): unknown;
}>();

const { t } = useI18n();

const railId = useId();

/** Whether the sheet of a phone shows the rail. */
const railOpen = defineModel<boolean>('railOpen', { default: false });
</script>
