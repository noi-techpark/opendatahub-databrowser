<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <div
    role="status"
    class="flex flex-col gap-1 px-4 pt-3 text-sm text-gray-700 empty:hidden"
  >
    <p v-if="urlState != null" data-test="home-search-url-state">
      {{ t(`home.search.url.${urlState}`) }}
    </p>
    <p v-if="urlResolution != null" data-test="home-search-url-hint">
      {{ t(`home.search.url.${urlResolution}`) }}
    </p>
    <p
      v-if="entriesState === 'busy'"
      class="flex flex-wrap items-center gap-x-2"
      data-test="home-search-entries-busy"
    >
      {{ t('home.search.entriesBusy') }}
      <button
        type="button"
        class="font-semibold text-green-500 underline focus-visible:ring-2 focus-visible:ring-green-500 focus-visible:outline-hidden"
        data-test="home-search-entries-retry"
        @click="emit('retry-entries')"
      >
        {{ t('home.search.retry') }}
      </button>
    </p>
    <p
      v-if="entriesState === 'failed'"
      class="text-hint-error"
      data-test="home-search-entries-failed"
    >
      {{ t('home.search.entriesFailed') }}
    </p>
    <p
      v-if="collectionsFailed"
      class="text-hint-error"
      data-test="home-search-collections-failed"
    >
      {{ t('home.search.collectionsFailed') }}
    </p>
    <p v-if="tooLong" data-test="home-search-too-long">
      {{ t('home.search.tooLong', { max: maxCollectionQuery }) }}
    </p>
    <p v-if="loading" data-test="home-search-loading">
      {{ t('home.search.loading') }}
    </p>
    <p v-else-if="nothingFound" class="pb-3" data-test="home-search-empty">
      {{ t('home.search.empty', { query }) }}
    </p>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { maxCollectionQuery } from '../search';
import type { EntriesState, UrlResolution, UrlState } from '../useHomeSearch';

const { t } = useI18n();

const props = withDefaults(
  defineProps<{
    query: string;
    loading: boolean;
    empty: boolean;
    urlState?: UrlState;
    urlResolution?: UrlResolution;
    entriesState?: EntriesState;
    collectionsFailed: boolean;
    tooLong: boolean;
  }>(),
  { urlState: undefined, urlResolution: undefined, entriesState: undefined }
);

const emit = defineEmits<{ 'retry-entries': [] }>();

// Only an answer with no results is "nothing found"; a failure says itself
const nothingFound = computed(
  () =>
    props.query !== '' &&
    props.empty &&
    props.urlState == null &&
    props.entriesState == null &&
    !props.collectionsFailed &&
    !props.tooLong
);
</script>
