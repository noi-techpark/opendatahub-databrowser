<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- An optional choice of catalog distributions, grouped by station type and
searched by title or id. Several may be chosen; none means any -->
<template>
  <div ref="root" class="relative flex flex-col gap-1">
    <span :id="labelId" class="text-sm font-semibold text-gray-700"
      >{{ t('timeseries.charts.add.filters.distribution') }}
      <span class="font-normal">{{
        t('timeseries.charts.add.filters.optional')
      }}</span></span
    >
    <button
      ref="trigger"
      type="button"
      class="flex h-10 w-full items-center justify-between gap-2 rounded-sm border border-gray-400 bg-white px-3 text-left text-sm"
      :aria-expanded="open"
      :aria-controls="popId"
      :aria-labelledby="`${labelId} ${summaryId}`"
      data-test="distribution-filter"
      @click="open = !open"
    >
      <span :id="summaryId" class="min-w-0 truncate">{{ summary }}</span>
      <ChevronRight
        class="size-3 shrink-0 transition-transform"
        :class="{ 'rotate-90': open }"
        aria-hidden="true"
      />
    </button>
    <div
      v-if="open"
      :id="popId"
      class="absolute top-full right-0 left-0 z-30 mt-1 flex flex-col gap-2 rounded-sm border border-gray-300 bg-white p-2 shadow-lg"
      data-test="distribution-filter-options"
      @keydown.esc.stop="dismiss"
    >
      <input
        ref="search"
        v-model="query"
        type="search"
        class="h-10 w-full rounded-sm border border-gray-400 px-3 text-sm focus:border-green-500 focus:ring-transparent"
        :placeholder="t('timeseries.charts.add.filters.distributionSearch')"
        :aria-label="t('timeseries.charts.add.filters.distributionSearch')"
      />
      <div
        class="-mx-2 max-h-64 overflow-y-auto overscroll-contain border-y border-gray-250"
      >
        <fieldset v-for="group in groups" :key="group.stype">
          <legend
            class="sticky top-0 w-full bg-gray-100 px-2.5 py-1 text-sm font-semibold"
          >
            {{ group.stype }}
          </legend>
          <label
            v-for="source in group.sources"
            :key="source.id"
            class="flex cursor-pointer items-start gap-2 px-2.5 py-1.5 text-sm hover:bg-gray-50"
          >
            <input
              type="checkbox"
              class="mt-0.5 size-4 shrink-0 rounded-sm border-gray-600 text-green-500"
              :checked="chosen.includes(source.id)"
              :data-test="`distribution-option-${source.id}`"
              @change="
                choose(source.id, ($event.target as HTMLInputElement).checked)
              "
            />
            <span class="min-w-0 break-words">{{ source.title }}</span>
          </label>
        </fieldset>
        <p v-if="groups.length === 0" class="p-2.5 text-sm text-gray-700">
          {{ t('timeseries.charts.add.filters.noDistribution') }}
        </p>
      </div>
      <div class="flex items-center justify-between gap-2">
        <button
          type="button"
          class="text-sm text-green-500 underline disabled:opacity-50"
          :disabled="chosen.length === 0"
          @click="emit('update', [])"
        >
          {{ t('timeseries.charts.add.filters.clearDistributions') }}
        </button>
        <button
          type="button"
          class="h-8 rounded-sm border border-gray-300 px-3 text-sm font-semibold hover:bg-gray-50"
          data-test="distribution-filter-done"
          @click="dismiss"
        >
          {{ t('timeseries.charts.add.filters.done') }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onClickOutside } from '@vueuse/core';
import { computed, nextTick, ref, useId, useTemplateRef, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import ChevronRight from '@/components/svg/ChevronRight.vue';
import { matchesTerm, normalizeTerm } from '@/components/utils/searchTerm';
import type { SeriesSource } from './seriesSources';

const props = defineProps<{
  sources: readonly SeriesSource[];
  chosen: readonly string[];
}>();

const emit = defineEmits<{ update: [ids: string[]] }>();

const { t } = useI18n();

const labelId = useId();
const summaryId = useId();
const popId = useId();

const open = ref(false);
const query = ref('');
const root = useTemplateRef<HTMLElement>('root');
const search = useTemplateRef<HTMLInputElement>('search');
const trigger = useTemplateRef<HTMLButtonElement>('trigger');

const close = () => {
  open.value = false;
};
// A click outside has put the focus where it wanted; Esc and Done hand it
// back to the button that opened the list
onClickOutside(root, close);
const dismiss = () => {
  close();
  trigger.value?.focus();
};

watch(open, async (isOpen) => {
  if (!isOpen) return;
  await nextTick();
  search.value?.focus();
});

const summary = computed(() => {
  if (props.chosen.length === 0) {
    return t('timeseries.charts.add.filters.anyDistribution');
  }
  if (props.chosen.length > 1) {
    return t('timeseries.charts.add.filters.someDistributions', {
      count: props.chosen.length,
    });
  }
  return (
    props.sources.find((s) => s.id === props.chosen[0])?.title ??
    props.chosen[0]
  );
});

const groups = computed(() => {
  const term = normalizeTerm(query.value);
  const shown = props.sources.filter(
    (s) => term === '' || matchesTerm(term, s.title, s.id, s.provider)
  );
  return [...new Set(shown.map((s) => s.stype))].map((stype) => ({
    stype,
    sources: shown.filter((s) => s.stype === stype),
  }));
});

const choose = (id: string, on: boolean) =>
  emit(
    'update',
    on ? [...props.chosen, id] : props.chosen.filter((c) => c !== id)
  );
</script>
