<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The tree of the selector: the current distribution pinned on top, the
recent picks, then every dataset found, a group of its distributions when it
has several. It draws the rows its selector holds; which are open and which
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
  <div :id="treeId" role="tree" :aria-label="t('catalog.picker.datasets')">
    <div v-if="current" data-test="picker-current">
      <DatasetPickerItem
        :option="current.option"
        :words="words"
        :dom-id="domId(treeRowId.item('current', current.option.id))"
        :active="activeId === treeRowId.item('current', current.option.id)"
        :context="current.dataset.title"
        :aria-describedby="nowShowingId"
        current
        @open="emit('open', current.option.id)"
      />
    </div>

    <DatasetPickerGroup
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
      <DatasetPickerItem
        v-for="pick in recents"
        :key="pick.option.id"
        :option="pick.option"
        :words="[]"
        :dom-id="domId(treeRowId.item('recent', pick.option.id))"
        :active="activeId === treeRowId.item('recent', pick.option.id)"
        :context="pick.dataset.title"
        nested
        @open="emit('open', pick.option.id)"
      />
    </DatasetPickerGroup>

    <template v-for="match in matches" :key="match.dataset.id">
      <DatasetPickerGroup
        v-if="isGroup(match)"
        :dom-id="domId(treeRowId.group(match.dataset.id))"
        :title="match.dataset.title"
        :subtitle="categoryText(match.dataset)"
        :count="groupCount(match)"
        :expanded="expanded.has(match.dataset.id)"
        :active="activeId === treeRowId.group(match.dataset.id)"
        :words="words"
        :data-test="`dataset-option-${match.dataset.id}`"
        @toggle="emit('toggle', match.dataset.id)"
      >
        <DatasetPickerItem
          v-for="option in match.distributions"
          :key="option.id"
          :option="option"
          :words="words"
          :dom-id="domId(treeRowId.item('all', option.id))"
          :active="activeId === treeRowId.item('all', option.id)"
          :current="option.id === current?.option.id"
          nested
          @open="emit('open', option.id)"
        />
      </DatasetPickerGroup>
      <DatasetPickerItem
        v-else
        :option="onlyOf(match)"
        :words="words"
        :dom-id="domId(treeRowId.item('all', onlyOf(match).id))"
        :active="activeId === treeRowId.item('all', onlyOf(match).id)"
        :current="onlyOf(match).id === current?.option.id"
        :context="categoryText(match.dataset)"
        :data-test="`dataset-option-${match.dataset.id}`"
        @open="emit('open', onlyOf(match).id)"
      />
    </template>
  </div>

  <p v-if="matches.length === 0" class="px-3 py-2 text-dialog">
    {{ t('catalog.picker.noResults') }}
  </p>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import type { DatasetMatch, DatasetOption } from '../datasetOptions';
import { isGroup, RECENT_GROUP, treeRowId } from '../datasetTree';
import type { DistributionPick } from '../useDistributionPicks';
import DatasetPickerGroup from './DatasetPickerGroup.vue';
import DatasetPickerItem from './DatasetPickerItem.vue';

const props = defineProps<{
  matches: readonly DatasetMatch[];
  words: readonly string[];
  current?: DistributionPick;
  recents: readonly DistributionPick[];
  recentOpen: boolean;
  expanded: ReadonlySet<string>;
  activeId?: string;
  treeId: string;
  nowShowingId: string;
  domId: (rowId: string) => string;
}>();

const emit = defineEmits<{
  toggle: [datasetId: string];
  toggleRecent: [];
  open: [distributionId: string];
}>();

const { t } = useI18n();

const onlyOf = (match: DatasetMatch) => match.dataset.distributions[0];

const categoryText = (dataset: DatasetOption) =>
  dataset.categories.map((c) => t(`home.categories.${c}`)).join(' · ');

const groupCount = (match: DatasetMatch) =>
  props.words.length > 0
    ? t('catalog.picker.countOf', {
        count: match.matched.size,
        total: match.dataset.distributions.length,
      })
    : String(match.dataset.distributions.length);
</script>
