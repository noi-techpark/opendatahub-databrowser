<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The panel under the search box: the notes of the search and the groups of
options. Kept in the DOM by its parent, so its notes are a live region that
exists before they change; mousedown keeps focus in the input on any click -->
<template>
  <div
    class="absolute inset-x-0 top-full z-40 mt-1 max-h-[60dvh] overflow-y-auto rounded-sm border border-gray-300 bg-white shadow-xl"
    data-test="home-search-results"
    @mousedown.prevent
  >
    <HomeSearchNotes
      :query="query"
      :loading="loading"
      :empty="empty"
      :url-state="urlState"
      :url-resolution="urlResolution"
      :entries-state="entriesState"
      :collections-failed="collectionsFailed"
      :too-long="tooLong"
      @retry-entries="emit('retry-entries')"
    />
    <ul
      :id="listboxId"
      role="listbox"
      :aria-label="t('home.search.results')"
      class="pb-1"
    >
      <li v-for="group in groups" :key="group.key" role="none">
        <ul role="group" :aria-labelledby="`${inputId}-${group.key}`">
          <li
            :id="`${inputId}-${group.key}`"
            role="presentation"
            class="px-4 pt-3 pb-1 text-xs font-semibold tracking-wide text-gray-600 uppercase"
          >
            {{ t(`home.search.groups.${group.key}`) }}
          </li>
          <li
            v-for="option in group.options"
            :id="optionId(option)"
            :key="option.key"
            role="option"
            :aria-selected="option === activeOption"
            class="flex min-h-12 cursor-pointer flex-col justify-center px-4 py-2"
            :class="
              option === activeOption
                ? 'bg-green-500/10 outline-2 -outline-offset-2 outline-green-500'
                : 'hover:bg-green-400/10'
            "
            :data-test="`home-search-option-${group.key}`"
            @click="emit('choose', option)"
          >
            <span class="truncate font-semibold">{{ option.title }}</span>
            <span
              v-if="option.detail !== ''"
              class="truncate text-sm text-gray-600"
            >
              {{ option.detail }}
            </span>
          </li>
        </ul>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import type { SearchOption, useHomeSearch } from '../useHomeSearch';
import HomeSearchNotes from './HomeSearchNotes.vue';

type Search = ReturnType<typeof useHomeSearch>;

withDefaults(
  defineProps<{
    inputId: string;
    listboxId: string;
    query: string;
    groups: Search['groups']['value'];
    empty: boolean;
    activeOption?: SearchOption;
    optionId: (option: SearchOption) => string;
    loading: boolean;
    urlState?: Search['urlState']['value'];
    urlResolution?: Search['urlResolution']['value'];
    entriesState?: Search['entriesState']['value'];
    collectionsFailed: boolean;
    tooLong: boolean;
  }>(),
  {
    activeOption: undefined,
    urlState: undefined,
    urlResolution: undefined,
    entriesState: undefined,
  }
);

const emit = defineEmits<{
  choose: [option: SearchOption];
  'retry-entries': [];
}>();

const { t } = useI18n();
</script>
