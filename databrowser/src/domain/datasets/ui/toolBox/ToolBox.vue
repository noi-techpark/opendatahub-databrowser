<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <!-- ToolBox content -->
  <div
    class="absolute top-0 z-10 flex h-full flex-col overflow-x-auto bg-gray-50 transition-all md:relative"
    :class="{
      'w-full md:w-1/3': activeSection,
      'w-0': !activeSection,
      'bg-white': isWhite,
    }"
  >
    <div
      class="flex flex-1 overflow-y-auto md:block"
      :class="{ block: activeSection, hidden: !activeSection }"
    >
      <div v-if="activeSection" class="h-full w-full">
        <div class="mx-auto h-full w-full">
          <div class="flex flex-col justify-between">
            <div
              class="sticky top-0 z-10 flex flex-col justify-end bg-gray-50"
              :class="{
                'bg-white': isWhite,
              }"
            >
              <ToolBoxHeader
                :title="activeSection.title"
                :iconComponent="activeSection.iconComponent"
                :infoComponent="activeSection.infoComponent"
                :showCloseButton="true"
              />
            </div>

            <div class="flex-1 overflow-y-auto p-2">
              <component :is="activeSection.vnode" />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, watch, useSlots, VNode } from 'vue';
import { breakpointsTailwind, useBreakpoints } from '@vueuse/core';
import { useToolBoxStore } from './toolBoxStore';
import {
  ToolBoxSection,
  ToolBoxSectionKey,
} from '@/domain/datasets/ui/toolBox/types';
import ToolBoxHeader from '@/domain/datasets/ui/toolBox/ToolBoxHeader.vue';

withDefaults(
  defineProps<{
    isWhite?: boolean;
    hideExpandOnDesktop?: boolean;
    openToolBoxButtonLabel?: string;
    closeToolBoxButtonLabel?: string;
  }>(),
  {
    isWhite: false,
    hideExpandOnDesktop: false,
    openToolBoxButtonLabel: '',
    closeToolBoxButtonLabel: '',
  }
);

const slots = useSlots();
const toolBoxStore = useToolBoxStore();
const breakpoints = useBreakpoints(breakpointsTailwind);
const mdAndLarger = breakpoints.greater('md');

const sections = computed(() => {
  const vnodes = (slots.default?.() ?? []) as VNode[];
  return vnodes
    .filter((vnode) => vnode.props != null)
    .map((vnode) => {
      return {
        ...(vnode.props as ToolBoxSection),
        vnode,
      };
    });
});

const activeSection = computed(() =>
  sections.value.find((s) => s.sectionKey === toolBoxStore.activeSectionKey)
);

// On a phone the open panel covers the whole view, so it belongs to this view
// only: a view that follows must not open covered
const closeOnPhone = () => {
  if (!mdAndLarger.value) {
    toolBoxStore.setToolBoxSectionKey(ToolBoxSectionKey.NONE);
  }
};

watch(mdAndLarger, closeOnPhone);
onBeforeUnmount(closeOnPhone);
</script>
