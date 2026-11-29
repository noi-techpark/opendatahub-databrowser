<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <button
    v-if="phone"
    ref="opener"
    type="button"
    class="flex min-h-11 items-center gap-2 rounded-sm border border-gray-300 bg-white px-3 text-sm font-semibold"
    aria-haspopup="dialog"
    :aria-expanded="sheetOpen"
    data-test="home-filters-open"
    @click="sheetOpen = true"
  >
    <IconFilter class="size-4 text-green-500" aria-hidden="true" />
    {{ t('home.filters.open') }}
  </button>
  <!-- On a phone the sheet covers the whole page, header and search included; the panel stays mounted to emit what each layer takes, also while the sheet is closed -->
  <Teleport to="body" :disabled="!phone">
    <div
      v-if="phone && sheetOpen"
      class="fixed inset-0 z-40 bg-black/40"
      aria-hidden="true"
      data-test="home-filters-backdrop"
      @click="sheetOpen = false"
    ></div>
    <div
      v-show="!phone || sheetOpen"
      ref="sheet"
      :role="phone ? 'dialog' : undefined"
      :aria-modal="phone ? 'true' : undefined"
      :aria-label="phone ? t('home.filters.title') : undefined"
      :class="
        phone
          ? 'fixed inset-x-0 bottom-0 z-50 flex max-h-[70dvh] flex-col border-t border-gray-300 bg-white shadow-lg'
          : ''
      "
      data-test="home-filters"
      @keydown.tab="trapFocus"
    >
      <div v-if="phone" class="flex shrink-0 justify-end pt-1 pr-1">
        <button
          ref="closer"
          type="button"
          class="flex min-h-11 items-center gap-1 rounded-sm px-2 font-semibold text-green-500"
          data-test="home-filters-close"
          @click="sheetOpen = false"
        >
          <IconClose class="size-5" aria-hidden="true" />
          {{ t('home.filters.close') }}
        </button>
      </div>
      <div :class="phone ? 'min-h-0 flex-1 overflow-y-auto px-3 pb-3' : ''">
        <MapLayerFilters
          v-model="filter"
          :layers="layers"
          :open="phone"
          :labels="labels"
          :names="names"
          :class="phone ? 'w-full' : ''"
          @apply="(filters, pending) => emit('apply', filters, pending)"
        />
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import {
  MapLayerFilters,
  type LayerFilter,
  type MapLayerSpec,
} from 'opendatahub-vue-design/map';
import { useEventListener } from '@vueuse/core';
import { nextTick, ref, useTemplateRef, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import IconClose from '@/components/svg/IconClose.vue';
import IconFilter from '@/components/svg/IconFilter.vue';
import { useDesignLabels } from '@/designSystem/designLabels';

const props = defineProps<{
  layers: MapLayerSpec[];
  phone: boolean;
}>();

const emit = defineEmits<{
  apply: [filters: Record<string, LayerFilter>, pending: string[]];
}>();

const filter = defineModel<LayerFilter>({ required: true });

const { t } = useI18n();

const labels = useDesignLabels('home.filters.labels');

// geo-api names an attribute by its key only; the known ones read better
const names = useDesignLabels('home.filters.names');

const sheetOpen = ref(false);

const opener = useTemplateRef('opener');

const sheet = useTemplateRef('sheet');

const closer = useTemplateRef('closer');

watch(sheetOpen, async (open) => {
  await nextTick();
  (open ? closer : opener).value?.focus();
});

watch(
  () => props.phone,
  () => (sheetOpen.value = false)
);

useEventListener(document, 'keydown', (event: KeyboardEvent) => {
  if (event.key === 'Escape' && sheetOpen.value) sheetOpen.value = false;
});

const focusable = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

function trapFocus(event: KeyboardEvent) {
  if (!props.phone) return;
  const items = [
    ...sheet.value!.querySelectorAll<HTMLElement>(focusable),
  ].filter((item) => item.checkVisibility());
  const first = items[0];
  const last = items.at(-1)!;
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}
</script>
