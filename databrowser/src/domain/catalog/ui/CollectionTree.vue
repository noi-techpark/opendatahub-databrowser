<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The tree of the selector: the current dataset pinned on top, the
recent picks, then every collection found as a group of its datasets, even
of one. It draws the rows its selector holds; which are open and which
is active, and the keys, belong to the selector, whose search owns the focus -->
<template>
  <p
    v-if="current"
    :id="nowShowingId"
    class="px-3 pt-1 pb-0.5 text-xs font-semibold tracking-wide text-dialog uppercase"
    data-test="picker-now-showing"
  >
    {{ t('catalog.picker.nowShowing') }}
  </p>
  <div :id="treeId" role="tree" :aria-label="t('catalog.picker.collections')">
    <div v-if="current" data-test="picker-current">
      <CollectionPickerItem
        :option="current.option"
        :words="words"
        :dom-id="domId(treeRowId.item('current', current.option.id))"
        :active="activeId === treeRowId.item('current', current.option.id)"
        :context="current.collection.title"
        :aria-describedby="nowShowingId"
        current
        @open="emit('open', current.option.id)"
      />
    </div>

    <CollectionPickerGroup
      v-if="recents.length > 0"
      :dom-id="domId(RECENT_GROUP)"
      :title="t('catalog.picker.recent')"
      :count="String(recents.length)"
      :expanded="recentOpen"
      :active="activeId === RECENT_GROUP"
      :words="[]"
      recent
      data-test="picker-recent"
      @toggle="emit('toggleRecent')"
    >
      <CollectionPickerItem
        v-for="pick in recents"
        :key="pick.option.id"
        :option="pick.option"
        :words="[]"
        :dom-id="domId(treeRowId.item('recent', pick.option.id))"
        :active="activeId === treeRowId.item('recent', pick.option.id)"
        :context="pick.collection.title"
        nested
        @open="emit('open', pick.option.id)"
      />
    </CollectionPickerGroup>

    <CollectionPickerGroup
      v-for="match in matches"
      :key="match.collection.id"
      :dom-id="domId(treeRowId.group(match.collection.id))"
      :title="match.collection.title"
      :subtitle="categoryText(match.collection)"
      :count="groupCount(match)"
      :expanded="expanded.has(match.collection.id)"
      :active="activeId === treeRowId.group(match.collection.id)"
      :words="words"
      :data-test="`collection-option-${match.collection.id}`"
      @toggle="emit('toggle', match.collection.id)"
    >
      <CollectionPickerItem
        v-for="option in match.catalogDatasets"
        :key="option.id"
        :option="option"
        :words="words"
        :dom-id="domId(treeRowId.item('all', option.id))"
        :active="activeId === treeRowId.item('all', option.id)"
        :current="option.id === current?.option.id"
        nested
        @open="emit('open', option.id)"
      />
    </CollectionPickerGroup>
  </div>

  <p v-if="matches.length === 0" class="px-3 py-2 text-dialog">
    {{ t('catalog.picker.noResults') }}
  </p>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import type { CollectionMatch, CollectionOption } from '../collectionOptions';
import { RECENT_GROUP, treeRowId } from '../collectionTree';
import type { CatalogDatasetPick } from '../useCatalogDatasetPicks';
import CollectionPickerGroup from './CollectionPickerGroup.vue';
import CollectionPickerItem from './CollectionPickerItem.vue';

const props = defineProps<{
  matches: readonly CollectionMatch[];
  words: readonly string[];
  current?: CatalogDatasetPick;
  recents: readonly CatalogDatasetPick[];
  recentOpen: boolean;
  expanded: ReadonlySet<string>;
  activeId?: string;
  treeId: string;
  nowShowingId: string;
  domId: (rowId: string) => string;
}>();

const emit = defineEmits<{
  toggle: [collectionId: string];
  toggleRecent: [];
  open: [catalogDatasetId: string];
}>();

const { t } = useI18n();

const categoryText = (collection: CollectionOption) =>
  collection.categories.map((c) => t(`home.categories.${c}`)).join(' · ');

const groupCount = (match: CollectionMatch) =>
  props.words.length > 0
    ? t('catalog.picker.countOf', {
        count: match.matched.size,
        total: match.collection.catalogDatasets.length,
      })
    : String(match.collection.catalogDatasets.length);
</script>
