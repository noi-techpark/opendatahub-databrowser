<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <div
    ref="rootEl"
    class="@container"
    :class="overlay ? 'fixed inset-0 z-1000 bg-black/25 p-2' : 'h-full w-full'"
    part="root"
    :lang="language"
  >
    <component :is="'style'">{{ styleCss }}</component>
    <div
      class="flex h-full w-full flex-col overflow-auto rounded-sm bg-white align-middle shadow-xl"
      part="dialog"
    >
      <div class="flex h-full flex-col overflow-auto">
        <MapHeader
          v-model:language="language"
          v-model:show-filter="showFilter"
          :selected-collection-count="list.selectedCollectionCount.value"
          :record-count="list.recordCount.value"
          :collection-count="list.collectionCount.value"
          :closable="closable"
          @close="emitEvent('close', {})"
        />
        <div
          class="flex h-full gap-4 overflow-x-hidden overflow-y-auto @3xl:px-6 @3xl:pb-6"
        >
          <CollectionFilter
            :class="
              showFilter
                ? 'basis-11/12 @3xl:basis-1/4'
                : 'hidden @3xl:flex @3xl:basis-1/4'
            "
            :items="list.items.value"
            :loading="list.loading.value"
            :language="language"
            @toggle-collection="list.toggleCollection"
            @toggle-dataset="list.toggleDataset"
            @expand="list.loadChildren"
          />
          <div
            class="relative h-full w-full @3xl:basis-3/4"
            :class="{ 'basis-1/12': showFilter }"
            @click="showFilter = false"
          >
            <opendatahub-map
              ref="inner"
              class="block h-full w-full"
              :catalogUrl="catalogUrl"
              :catalogSite="catalogSite"
              :collections="list.mapSelection.value.collections"
              :datasets="list.mapSelection.value.datasets"
              :language="language"
              :styleLight="styleLight"
              :center="center"
              :zoom="zoom"
              :record="record"
              :tools="tools"
              :detail="detail"
              :clusterRadius="clusterRadius"
              :clusterMaxZoom="clusterMaxZoom"
            ></opendatahub-map>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import {
  parseBoolean,
  parseLanguage,
  parseList,
  trimUrl,
} from '../lib/options';
import type { Language } from '../lib/types';
import { useCollectionList } from '../lib/useCollectionList';
import styleCss from '../style.css?inline';
import MapHeader from './MapHeader.vue';
import CollectionFilter from './rail/CollectionFilter.vue';

defineOptions({ inheritAttrs: false });

const props = defineProps({
  catalogUrl: { type: null, default: '' },
  catalogSite: { type: null, default: '' },
  collection: { type: null, default: '' },
  collections: { type: null, default: '' },
  datasetId: { type: null, default: '' },
  datasets: { type: null, default: '' },
  selected: { type: null, default: '' },
  language: { type: null, default: 'en' },
  styleLight: { type: null, default: '' },
  center: { type: null, default: '' },
  zoom: { type: null, default: '' },
  record: { type: null, default: '' },
  tools: { type: null, default: '' },
  detail: { type: null, default: 'panel' },
  clusterRadius: { type: null, default: '' },
  clusterMaxZoom: { type: null, default: '' },
  closable: { type: null, default: '' },
  overlay: { type: null, default: false },
});

interface InnerMap extends HTMLElement {
  select(datasetId: string, recordId: string): boolean;
  clearSelection(): void;
  fitTo(bbox: number[]): void;
}

const rootEl = ref<HTMLElement>();
const inner = ref<InnerMap>();
const showFilter = ref(false);
const language = ref<Language>(parseLanguage(props.language));

watch(
  () => props.language,
  (value) => (language.value = parseLanguage(value))
);

const overlay = computed(() => parseBoolean(props.overlay));
const closable = computed(() => parseBoolean(props.closable, true));

function emitEvent(name: string, detail: object) {
  rootEl.value?.dispatchEvent(
    new CustomEvent(`opendatahub-map:${name}`, {
      detail,
      bubbles: true,
      composed: true,
    })
  );
}

function reportList(id: string | undefined, message: string) {
  emitEvent('error', { datasetId: id, message });
}

const list = useCollectionList({
  catalogUrl: computed(() => trimUrl(props.catalogUrl)),
  language,
  collections: computed(() =>
    [props.collection, props.collections].flatMap((value) => parseList(value))
  ),
  datasets: computed(() =>
    [props.datasetId, props.datasets, props.selected].flatMap((value) =>
      parseList(value)
    )
  ),
  report: reportList,
});

defineExpose({
  select: (datasetId: string, recordId: string) =>
    inner.value?.select(datasetId, recordId) ?? false,
  clearSelection: () => inner.value?.clearSelection(),
  fitTo: (bbox: number[]) => inner.value?.fitTo(bbox),
});
</script>
