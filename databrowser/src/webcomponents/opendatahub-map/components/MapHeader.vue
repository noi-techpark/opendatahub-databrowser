<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <div class="p-2 @3xl:px-6 @3xl:py-3">
    <header class="flex items-center justify-between gap-2">
      <div>
        <span class="text-xl">
          {{
            t('headerBig', { selectedCollectionCount, recordCount: formatted })
          }}
        </span>
        <span>{{ t('headerSmall', { collectionCount }) }}</span>
      </div>
      <div class="relative flex items-center gap-2">
        <LanguagePicker
          v-model="language"
          class="hidden @3xl:flex"
          :label="t('language')"
        />
        <button
          v-if="closable"
          type="button"
          class="flex size-9 items-center justify-center rounded-sm border border-lightgray leading-tight text-green-500 hover:border-green-400 hover:bg-green-400/10 focus-visible:border-green-400 focus-visible:bg-green-400/10 focus-visible:text-green-500 focus-visible:outline-hidden"
          :aria-label="t('close')"
          @click="emit('close')"
        >
          <MapIcon name="close" />
        </button>
      </div>
    </header>

    <div class="flex justify-between gap-2 @3xl:hidden">
      <button
        type="button"
        class="relative flex w-full items-center justify-center gap-2 rounded-sm border border-lightgray px-6 pt-1.5 pb-1.5 leading-tight text-green-500 hover:border-green-400 hover:bg-green-400/10 focus-visible:border-green-400 focus-visible:bg-green-400/10 focus-visible:outline-hidden"
        :aria-pressed="showFilter"
        @click="showFilter = !showFilter"
      >
        <div
          v-if="showFilter"
          class="absolute top-2 right-2 h-1.5 w-1.5 rounded-sm bg-green-500"
        ></div>
        <MapIcon name="collection" />
        {{ t('collections') }}
      </button>
      <button
        type="button"
        class="relative flex w-full items-center justify-center gap-2 rounded-sm border border-green-500 bg-transparent px-6 pt-1.5 pb-1.5 leading-tight text-green-500 opacity-25"
        disabled
      >
        <div
          class="absolute top-2 right-2 h-1.5 w-1.5 rounded-sm bg-green-500"
        ></div>
        <MapIcon name="filter" />
        {{ t('filter') }}
      </button>
      <LanguagePicker
        v-model="language"
        class="@3xl:hidden"
        :label="t('language')"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { formatCount, translate, type MessageKey } from '../lib/i18n';
import type { Language } from '../lib/types';
import MapIcon from './MapIcon.vue';
import LanguagePicker from './LanguagePicker.vue';

const language = defineModel<Language>('language', { required: true });
const showFilter = defineModel<boolean>('showFilter', { default: false });

const props = defineProps<{
  selectedCollectionCount: number;
  recordCount: number;
  collectionCount: number;
  closable: boolean;
}>();

const emit = defineEmits<{ close: [] }>();

const t = (key: MessageKey, values: Record<string, string | number> = {}) =>
  translate(language.value, key, values);

const formatted = computed(() =>
  formatCount(language.value, props.recordCount)
);
</script>
