<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <div class="flex flex-col gap-2 overflow-auto @3xl:flex">
    <div class="flex flex-1 flex-col overflow-y-hidden rounded-sm border">
      <div class="flex items-center justify-center gap-2 p-2">
        <SearchInput
          id="search-collection"
          v-model="searchTerm"
          class="flex w-full bg-[#F4F8F9]"
          :placeholder="t('searchPlaceholder')"
          :label="t('searchCollections')"
          :clear-label="t('close')"
        />
      </div>
      <div class="relative h-full overflow-x-hidden overflow-y-auto">
        <div
          v-if="loading"
          class="absolute inset-0 flex items-center justify-center transition-all"
          role="status"
        >
          <MapIcon name="cycle" class="animate-spin text-dialog" />
          <span class="sr-only">{{ t('loadingItem') }}</span>
        </div>

        <template v-if="!loading">
          <CollectionSelector
            v-if="results.length > 0"
            :items="results"
            :language="language"
            :label="t('collections')"
            @toggle-collection="emit('toggleCollection', $event)"
            @toggle-dataset="emit('toggleDataset', $event)"
            @expand="emit('expand', $event)"
          />
          <div
            v-else
            class="flex h-full w-full flex-col items-center justify-center"
          >
            <MapIcon name="eyeWithLid" class="size-20" />
            <p class="p-5 text-center">{{ t('noSearchResult') }}</p>
          </div>
        </template>
      </div>
    </div>
    <MapHint
      class="rounded-sm"
      :title="t('hintTitle')"
      :close-label="t('hintClose')"
    >
      {{ t('hint') }}
    </MapHint>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { translate, type MessageKey } from '../../lib/i18n';
import { searchItems } from '../../lib/search';
import type { Language } from '../../lib/types';
import type { ListItem } from '../../lib/useCollectionList';
import MapIcon from '../MapIcon.vue';
import MapHint from '../MapHint.vue';
import SearchInput from '../SearchInput.vue';
import CollectionSelector from './CollectionSelector.vue';

const props = defineProps<{
  items: ListItem[];
  loading: boolean;
  language: Language;
}>();

const emit = defineEmits<{
  toggleCollection: [id: string];
  toggleDataset: [id: string];
  expand: [id: string];
}>();

const t = (key: MessageKey) => translate(props.language, key);

const searchTerm = ref('');

const results = computed(() => searchItems(props.items, searchTerm.value));
</script>
