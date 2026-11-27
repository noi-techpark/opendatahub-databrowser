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
        @keydown="onKeydown"
      />
      <button
        v-if="text !== ''"
        type="button"
        class="flex size-8 shrink-0 items-center justify-center rounded-sm text-green-500 focus-visible:ring-2 focus-visible:ring-green-500 focus-visible:outline-hidden"
        :aria-label="t('home.search.clear')"
        data-test="home-search-clear"
        @click="clear"
      >
        <IconClose class="size-4" />
      </button>
    </div>

    <span class="sr-only" role="status">{{ announcement }}</span>

    <!-- Kept in the DOM, so its notes are a live region that exists before
         they change; mousedown keeps focus in the input on any click -->
    <div
      v-show="expanded"
      class="absolute inset-x-0 top-full z-40 mt-1 max-h-[60dvh] overflow-y-auto rounded-sm border border-gray-300 bg-white shadow-xl"
      data-test="home-search-results"
      @mousedown.prevent
    >
      <HomeSearchNotes
        :query="query"
        :loading="loading"
        :empty="options.length === 0"
        :url-state="urlState"
        :url-resolution="urlResolution"
        :entries-state="entriesState"
        :datasets-failed="datasetsFailed"
        :too-long="tooLong"
        @retry-entries="retry"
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
              @click="choose(option)"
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
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, useId, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import type { RouteLocationRaw } from 'vue-router';
import { computeInputWrapperClasses } from '@/components/input/styles';
import IconClose from '@/components/svg/IconClose.vue';
import IconSearch from '@/components/svg/IconSearch.vue';
import { useUserSettings } from '@/domain/user/userSettings';
import type { Entry } from '../search';
import { useHomeSearch, type SearchOption } from '../useHomeSearch';
import HomeSearchNotes from './HomeSearchNotes.vue';

// Long enough to skip the keystrokes of a word, short enough to feel live
const debounceMs = 300;

const { t } = useI18n();

const props = withDefaults(defineProps<{ modelValue?: string }>(), {
  modelValue: '',
});

const emit = defineEmits<{
  'update:modelValue': [query: string];
  'select-entry': [entry: Entry];
  'open-dataset': [datasetId: string];
  'open-location': [location: RouteLocationRaw];
  'show-live': [distributionId: string];
}>();

const inputId = useId();
const listboxId = `${inputId}-listbox`;

const root = ref<HTMLElement>();
const input = ref<HTMLInputElement>();
const text = ref(props.modelValue);
const open = ref(false);
const activeIndex = ref(-1);

// The text sent last; a model that comes back with it, or with what is
// typed, is our own echo, maybe trimmed, and must not overwrite the text
let sent = props.modelValue;

watch(
  () => props.modelValue,
  (value) => {
    const echo = value.trim();
    if (echo === sent.trim() || echo === text.value.trim()) return;
    text.value = value;
    sent = value;
  }
);

const query = computed(() => props.modelValue.trim());

const language = useUserSettings().getUserSettingRef(
  'preferredDatasetLanguage'
);

const {
  groups,
  urlResolution,
  entriesState,
  datasetsFailed,
  urlState,
  loading,
  tooLong,
  retryEntries,
} = useHomeSearch(query, language);

const options = computed(() => groups.value.flatMap((g) => g.options));

const activeOption = computed(() =>
  activeIndex.value < 0 ? undefined : options.value[activeIndex.value]
);

const expanded = computed(() => open.value && query.value !== '');

// The notes announce themselves; this counts only the results there are
const announcement = computed(() =>
  expanded.value && !loading.value && options.value.length > 0
    ? t('home.search.count', options.value.length)
    : ''
);

const wrapperClasses = computeInputWrapperClasses({});

watch(options, () => (activeIndex.value = -1));

const optionId = (option: SearchOption) =>
  `${inputId}-option-${options.value.indexOf(option)}`;

let timer: ReturnType<typeof setTimeout> | undefined;

onBeforeUnmount(() => clearTimeout(timer));

const send = (value: string) => {
  clearTimeout(timer);
  sent = value;
  emit('update:modelValue', value);
};

const sendLater = (value: string) => {
  clearTimeout(timer);
  timer = setTimeout(() => send(value), debounceMs);
};

const onInput = (event: Event) => {
  text.value = (event.target as HTMLInputElement).value;
  open.value = true;
  sendLater(text.value);
};

const clear = () => {
  text.value = '';
  send('');
  input.value?.focus();
};

const retry = () => {
  retryEntries();
  input.value?.focus();
};

const close = () => {
  open.value = false;
  activeIndex.value = -1;
};

const choose = (option: SearchOption) => {
  close();
  const { action } = option;
  if (action.kind === 'entry') emit('select-entry', action.entry);
  else if (action.kind === 'dataset') emit('open-dataset', action.datasetId);
  else if (action.kind === 'location') emit('open-location', action.location);
  else emit('show-live', action.distributionId);
};

const activate = async (index: number) => {
  activeIndex.value = index;
  await nextTick();
  const option = activeOption.value;
  if (option != null)
    document.getElementById(optionId(option))?.scrollIntoView({
      block: 'nearest',
    });
};

const move = (step: 1 | -1) => {
  const count = options.value.length;
  if (count === 0) return;
  if (activeIndex.value < 0) activate(step > 0 ? 0 : count - 1);
  else activate((activeIndex.value + step + count) % count);
};

const onKeydown = (event: KeyboardEvent) => {
  switch (event.key) {
    case 'ArrowDown':
    case 'ArrowUp':
      event.preventDefault();
      open.value = true;
      move(event.key === 'ArrowDown' ? 1 : -1);
      break;
    // Home and End move the caret until an option is active
    case 'Home':
    case 'End':
      if (activeOption.value == null) return;
      event.preventDefault();
      activate(event.key === 'Home' ? 0 : options.value.length - 1);
      break;
    case 'Enter':
      event.preventDefault();
      if (activeOption.value != null) choose(activeOption.value);
      else send(text.value);
      break;
    case 'Escape':
      if (expanded.value) close();
      else clear();
      break;
  }
};

const onFocusOut = (event: FocusEvent) => {
  if (!root.value?.contains(event.relatedTarget as Node | null)) close();
};
</script>
