<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The Filters panel of the toolbox, as the series list's: plain fields,
each written to the address as it changes -->
<template>
  <form
    class="flex flex-col gap-4 p-2 text-sm"
    data-test="realtime-filters"
    @submit.prevent
  >
    <label class="flex flex-col gap-1">
      <span class="font-semibold">{{ term('route') }}</span>
      <select
        class="rounded-sm border-gray-400 text-sm"
        :value="state.line[0] ?? ''"
        data-test="filter-line"
        @change="setLine(($event.target as HTMLSelectElement).value)"
      >
        <option value="">
          {{ t('viewers.realtime.filters.all', { count: routes.length }) }}
        </option>
        <option v-for="route in routes" :key="route" :value="route">
          {{ route }}
        </option>
      </select>
    </label>

    <label v-if="entity === 'trips'" class="flex flex-col gap-1">
      <span class="font-semibold">{{
        t('viewers.realtime.filters.delay')
      }}</span>
      <input
        type="number"
        min="1"
        inputmode="numeric"
        class="rounded-sm border-gray-400 text-sm"
        :value="state.delay ?? ''"
        :placeholder="t('viewers.realtime.filters.anyDelay')"
        aria-describedby="realtime-filter-delay-hint"
        data-test="filter-delay"
        @change="setDelay(($event.target as HTMLInputElement).value)"
      />
      <span id="realtime-filter-delay-hint" class="text-xs text-gray-700">
        {{ t('viewers.realtime.filters.delayHint') }}
      </span>
    </label>

    <label v-if="entity === 'alerts'" class="flex items-center gap-2">
      <input
        type="checkbox"
        class="rounded-sm"
        :checked="state.active"
        data-test="filter-active"
        @change="
          url.set({ active: ($event.target as HTMLInputElement).checked })
        "
      />
      <span class="font-semibold">{{
        t('viewers.realtime.filters.active')
      }}</span>
    </label>

    <label
      v-if="entity === 'alerts' && languages.length > 0"
      class="flex flex-col gap-1"
    >
      <span class="font-semibold">{{
        t('viewers.realtime.filters.language')
      }}</span>
      <select
        class="rounded-sm border-gray-400 text-sm"
        :value="language"
        aria-describedby="realtime-filter-language-hint"
        data-test="filter-lang"
        @change="url.set({ lang: ($event.target as HTMLSelectElement).value })"
      >
        <option v-for="option in languages" :key="option" :value="option">
          {{ option || t('viewers.realtime.filters.noLanguage') }}
        </option>
      </select>
      <span id="realtime-filter-language-hint" class="text-xs text-gray-700">
        {{ t('viewers.realtime.filters.languageHint') }}
      </span>
    </label>

    <label class="flex flex-col gap-1">
      <span class="font-semibold">{{
        t('viewers.realtime.filters.order')
      }}</span>
      <select
        class="rounded-sm border-gray-400 text-sm"
        :value="state.sort"
        data-test="filter-sort"
        @change="setSort(($event.target as HTMLSelectElement).value)"
      >
        <option v-for="sort in sorts" :key="sort" :value="sort">
          {{
            sort === 'route'
              ? t('viewers.realtime.filters.sorts.route', {
                  route: term('route'),
                })
              : t(`viewers.realtime.filters.sorts.${sort}`)
          }}
        </option>
      </select>
    </label>
  </form>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import type { RealtimeEntity } from '../types';
import type { RealtimeFormat } from './format';
import { realtimeSchema, type RealtimeUrl } from './urlState';

const props = defineProps<{
  entity: RealtimeEntity;
  url: RealtimeUrl;
  terms: RealtimeFormat['terms'];
  routes: string[];
  // The languages of the feed's texts and the one shown
  languages: string[];
  language: string;
}>();

const { t } = useI18n();

const state = computed(() => props.url.state.value);

const term = (key: string) => t(`viewers.realtime.terms.${props.terms}.${key}`);

const sorts = computed(() => [
  'feed' as const,
  ...(props.entity === 'trips' ? (['delay'] as const) : []),
  ...(props.entity === 'vehicles' ? (['age'] as const) : []),
  'route' as const,
]);

const setLine = (value: string) =>
  props.url.set({ line: value === '' ? [] : [value] });

const setDelay = (value: string) => {
  const minutes = Number(value);
  props.url.set({
    delay: Number.isInteger(minutes) && minutes > 0 ? minutes : undefined,
  });
};

const setSort = (value: string) =>
  props.url.set({ sort: realtimeSchema.fields.sort.parse([value]) });
</script>
