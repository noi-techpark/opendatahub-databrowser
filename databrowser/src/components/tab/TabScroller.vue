<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- A row of tabs wider than the screen scrolls sideways without a native
scrollbar, which would take height from the bar: a fade and a button at each
end that has more tabs beyond it say that there are some. The bar is as high
as the header row of a table, so a table under it lines up with it. -->
<template>
  <div class="relative h-13.5">
    <div
      ref="scroller"
      class="h-full [scrollbar-width:none] overflow-x-auto whitespace-nowrap [&::-webkit-scrollbar]:hidden"
    >
      <slot />
    </div>
    <button
      v-if="!arrived.left"
      type="button"
      class="absolute inset-y-0 left-0 flex w-12 items-center justify-start bg-linear-to-r from-gray-50 from-50% to-transparent pl-2 text-gray-700 hover:text-green-500 focus-visible:text-green-500 focus-visible:outline-hidden"
      :aria-label="startLabel"
      data-test="tab-scroll-start"
      @click="scrollPage(-1)"
    >
      <ChevronRight class="h-3 w-2 rotate-180" />
    </button>
    <button
      v-if="!arrived.right"
      type="button"
      class="absolute inset-y-0 right-0 flex w-12 items-center justify-end bg-linear-to-l from-gray-50 from-50% to-transparent pr-2 text-gray-700 hover:text-green-500 focus-visible:text-green-500 focus-visible:outline-hidden"
      :aria-label="endLabel"
      data-test="tab-scroll-end"
      @click="scrollPage(1)"
    >
      <ChevronRight class="h-3 w-2" />
    </button>
  </div>
</template>

<script setup lang="ts">
import { useResizeObserver, useScroll } from '@vueuse/core';
import { computed, onMounted, useTemplateRef } from 'vue';
import ChevronRight from '../svg/ChevronRight.vue';

defineProps<{ startLabel: string; endLabel: string }>();

const scroller = useTemplateRef<HTMLElement>('scroller');

// The 1 px offset keeps a fractional scroll position from showing a button
// that scrolls nowhere
const { arrivedState: arrived, measure } = useScroll(scroller, {
  offset: { left: 1, right: 1 },
});

// The bar's width and the tabs' widths change with the window and the counts
useResizeObserver(scroller, measure);
useResizeObserver(
  computed(() => scroller.value?.firstElementChild as HTMLElement | undefined),
  measure
);
onMounted(measure);

// A page leaves the tab at the edge in view
const scrollPage = (direction: -1 | 1) =>
  scroller.value?.scrollBy({
    left: direction * scroller.value.clientWidth * 0.8,
    behavior: 'smooth',
  });
</script>
