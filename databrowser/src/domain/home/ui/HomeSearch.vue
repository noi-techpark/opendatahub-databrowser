<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <div ref="root" class="relative w-full" @focusout="onFocusOut">
    <div :class="wrapperClasses" class="shadow-md">
      <IconSearch class="size-5 shrink-0 text-green-500" aria-hidden="true" />
      <input
        :id="inputId"
        ref="input"
        :value="text"
        type="text"
        role="combobox"
        autocomplete="off"
        spellcheck="false"
        class="w-full min-w-0 border-none bg-transparent pl-0 text-base focus:ring-0 md:text-sm"
        :placeholder="t('home.search.placeholder')"
        :aria-label="t('home.search.label')"
        aria-autocomplete="list"
        :aria-expanded="expanded"
        :aria-controls="listboxId"
        :aria-activedescendant="
          activeOption ? optionId(activeOption) : undefined
        "
        data-test="home-search-input"
        @input="onInput"
        @focus="open = true"
        @keydown="
          onKeydown($event, {
            choose,
            send: () => send(text),
            clear: clearText,
          })
        "
      />
      <button
        v-if="text !== ''"
        type="button"
        class="flex size-8 shrink-0 items-center justify-center rounded-sm text-green-500 focus-visible:ring-2 focus-visible:ring-green-500 focus-visible:outline-hidden"
        :aria-label="t('home.search.clear')"
        data-test="home-search-clear"
        @click="clearText"
      >
        <IconClose class="size-4" />
      </button>
    </div>

    <span class="sr-only" role="status">{{ announcement }}</span>

    <HomeSearchResults
      v-show="expanded"
      :input-id="inputId"
      :listbox-id="listboxId"
      :query="query"
      :groups="groups"
      :empty="options.length === 0"
      :active-option="activeOption"
      :option-id="optionId"
      :loading="loading"
      :url-state="urlState"
      :url-resolution="urlResolution"
      :entries-state="entriesState"
      :collections-failed="collectionsFailed"
      :too-long="tooLong"
      @choose="choose"
      @retry-entries="retry"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, toRef, useId } from 'vue';
import { useI18n } from 'vue-i18n';
import type { RouteLocationRaw } from 'vue-router';
import { computeInputWrapperClasses } from '@/components/input/styles';
import IconClose from '@/components/svg/IconClose.vue';
import IconSearch from '@/components/svg/IconSearch.vue';
import { useUserSettings } from '@/domain/user/userSettings';
import type { Entry } from '../search';
import { useHomeSearch, type SearchOption } from '../useHomeSearch';
import { useSearchListbox } from '../useSearchListbox';
import { useSearchText } from '../useSearchText';
import HomeSearchResults from './HomeSearchResults.vue';

const { t } = useI18n();

const props = withDefaults(defineProps<{ modelValue?: string }>(), {
  modelValue: '',
});

const emit = defineEmits<{
  'update:modelValue': [query: string];
  'select-entry': [entry: Entry];
  'open-collection': [collectionId: string];
  'open-catalog-dataset': [catalogDatasetId: string];
  'open-location': [location: RouteLocationRaw];
  'show-live': [catalogDatasetId: string];
}>();

const inputId = useId();
const listboxId = `${inputId}-listbox`;

const root = ref<HTMLElement>();
const input = ref<HTMLInputElement>();

const { text, type, send, clear } = useSearchText(
  toRef(props, 'modelValue'),
  (query) => emit('update:modelValue', query)
);

const query = computed(() => props.modelValue.trim());

const language = useUserSettings().getUserSettingRef(
  'preferredDatasetLanguage'
);

const {
  groups,
  urlResolution,
  entriesState,
  collectionsFailed,
  urlState,
  loading,
  tooLong,
  retryEntries,
} = useHomeSearch(query, language);

const options = computed(() => groups.value.flatMap((g) => g.options));

const optionId = (option: SearchOption) =>
  `${inputId}-option-${options.value.indexOf(option)}`;

const { open, activeOption, expanded, close, onKeydown } = useSearchListbox(
  options,
  query,
  optionId
);

// The notes announce themselves; this counts only the results there are
const announcement = computed(() =>
  expanded.value && !loading.value && options.value.length > 0
    ? t('home.search.count', options.value.length)
    : ''
);

const wrapperClasses = computeInputWrapperClasses({});

const clearText = () => {
  clear();
  input.value?.focus();
};

const retry = () => {
  retryEntries();
  input.value?.focus();
};

const choose = (option: SearchOption) => {
  close();
  const { action } = option;
  if (action.kind === 'entry') emit('select-entry', action.entry);
  else if (action.kind === 'collection')
    emit('open-collection', action.collectionId);
  else if (action.kind === 'catalogDataset')
    emit('open-catalog-dataset', action.catalogDatasetId);
  else if (action.kind === 'location') emit('open-location', action.location);
  else emit('show-live', action.catalogDatasetId);
};

const onInput = (event: Event) => {
  open.value = true;
  type((event.target as HTMLInputElement).value);
};

const onFocusOut = (event: FocusEvent) => {
  if (!root.value?.contains(event.relatedTarget as Node | null)) close();
};
</script>
