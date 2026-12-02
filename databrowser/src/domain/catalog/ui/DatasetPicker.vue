<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The dataset and distribution selector: a search box that drives a tree of
datasets and their distributions (the APG combobox with a tree popup; the
focus stays in the search). The current distribution is pinned on top, the
recent picks follow, and every dataset is a group that folds. A search keeps
only the datasets and distributions it found, every group open. The parts a
search found are marked, never filled -->
<template>
  <div class="flex min-h-0 flex-col gap-2" data-test="dataset-picker">
    <p v-if="isLoading" class="text-dialog">
      {{ t('catalog.picker.loading') }}
    </p>
    <p v-else-if="error != null" class="text-hint-error">
      {{ t('catalog.picker.error') }}
    </p>

    <template v-else>
      <label
        class="flex h-11 items-center gap-2 rounded-sm border border-green-500 px-3 focus-within:ring-2 focus-within:ring-green-500/30"
      >
        <IconSearch class="size-4 shrink-0 text-dialog" aria-hidden="true" />
        <span class="sr-only">{{ t('catalog.picker.search') }}</span>
        <input
          ref="search"
          v-model="searchTerm"
          type="search"
          role="combobox"
          aria-haspopup="tree"
          :aria-expanded="rows.length > 0"
          aria-autocomplete="list"
          :aria-controls="treeId"
          :aria-activedescendant="activeId ? domId(activeId) : undefined"
          class="min-w-0 flex-1 border-0 p-0 focus:ring-0"
          :placeholder="t('catalog.picker.placeholder')"
          autocomplete="off"
          data-test="dataset-picker-search"
          @keydown="onKey"
          @input="activeId = undefined"
          @click="activeId = undefined"
        />
      </label>

      <div
        class="flex items-center justify-between gap-2 px-3 text-xs text-dialog"
      >
        <span role="status" data-test="picker-count">{{ countText }}</span>
        <span class="flex gap-2">
          <button
            type="button"
            class="underline"
            data-test="picker-expand-all"
            @click="expandAll"
          >
            {{ t('catalog.picker.expandAll') }}
          </button>
          <button
            type="button"
            class="underline"
            data-test="picker-collapse-all"
            @click="collapseAll"
          >
            {{ t('catalog.picker.collapseAll') }}
          </button>
        </span>
      </div>

      <div
        ref="list"
        class="relative flex max-h-96 flex-col overflow-y-auto"
        data-test="dataset-picker-list"
      >
        <p
          v-if="current"
          :id="nowShowingId"
          class="px-3 pt-1 pb-0.5 text-xs font-semibold tracking-wide text-dialog uppercase"
          data-test="picker-now-showing"
        >
          {{ t('catalog.picker.nowShowing') }}
        </p>
        <div
          :id="treeId"
          role="tree"
          :aria-label="t('catalog.picker.datasets')"
        >
          <div v-if="current" data-test="picker-current">
            <DatasetPickerItem
              :option="current.option"
              :words="words"
              :dom-id="domId(treeRowId.item('current', current.option.id))"
              :active="
                activeId === treeRowId.item('current', current.option.id)
              "
              :context="current.dataset.title"
              :aria-describedby="nowShowingId"
              current
              @open="open(current.option.id)"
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
            @toggle="recentOpen = !recentOpen"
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
              @open="open(pick.option.id)"
            />
          </DatasetPickerGroup>

          <template v-for="match in visible" :key="match.dataset.id">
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
              @toggle="toggle(match.dataset.id)"
            >
              <DatasetPickerItem
                v-for="option in match.distributions"
                :key="option.id"
                :option="option"
                :words="words"
                :dom-id="domId(treeRowId.item('all', option.id))"
                :active="activeId === treeRowId.item('all', option.id)"
                :current="option.id === currentDistributionId"
                nested
                @open="open(option.id)"
              />
            </DatasetPickerGroup>
            <DatasetPickerItem
              v-else
              :option="onlyOf(match)"
              :words="words"
              :dom-id="domId(treeRowId.item('all', onlyOf(match).id))"
              :active="activeId === treeRowId.item('all', onlyOf(match).id)"
              :current="onlyOf(match).id === currentDistributionId"
              :context="categoryText(match.dataset)"
              :data-test="`dataset-option-${match.dataset.id}`"
              @open="open(onlyOf(match).id)"
            />
          </template>
        </div>

        <p v-if="visible.length === 0" class="px-3 py-2 text-dialog">
          {{ t('catalog.picker.noResults') }}
        </p>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, useId, useTemplateRef, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import IconSearch from '@/components/svg/IconSearch.vue';
import { searchWords } from '@/components/utils/searchTerm';
import {
  DatasetMatch,
  DatasetOption,
  searchDatasetOptions,
} from '../datasetOptions';
import {
  datasetOfGroup,
  isGroup,
  RECENT_GROUP,
  treeMove,
  treeRowId,
  treeRows,
} from '../datasetTree';
import { useDatasetOptions } from '../useDatasetOptions';
import { useDistributionPicks } from '../useDistributionPicks';
import DatasetPickerGroup from './DatasetPickerGroup.vue';
import DatasetPickerItem from './DatasetPickerItem.vue';
import { revealInList } from './revealInList';

const props = defineProps<{
  currentDatasetId?: string;
  currentDistributionId?: string;
}>();

const emit = defineEmits<{ (event: 'opened', distributionId: string): void }>();

const { t } = useI18n();

const { options, isLoading, error } = useDatasetOptions();
const picks = useDistributionPicks(options, () => props.currentDistributionId);

const searchTerm = ref('');
const words = computed(() => searchWords(searchTerm.value));
const list = useTemplateRef<HTMLElement>('list');
const searchInput = useTemplateRef<HTMLInputElement>('search');
const treeId = useId();
const nowShowingId = useId();

const visible = computed(() =>
  searchDatasetOptions(options.value, searchTerm.value)
);

const current = computed(() =>
  props.currentDistributionId == null
    ? undefined
    : picks.byId.value.get(props.currentDistributionId)
);

// Shown before a search only
const recents = computed(() =>
  words.value.length > 0 ? [] : picks.recents.value
);
const recentOpen = ref(true);

// Without a search the dataset of the page is open; a search opens every
// group it kept, and either way every group folds by hand. A refetch of the
// lists keeps what was folded
const expanded = ref(new Set<string>());
watch(
  [words, () => props.currentDatasetId],
  () => {
    expanded.value =
      words.value.length > 0
        ? new Set(visible.value.map(({ dataset }) => dataset.id))
        : new Set(props.currentDatasetId ? [props.currentDatasetId] : []);
  },
  { immediate: true }
);

const setExpanded = (id: string, open: boolean) => {
  const next = new Set(expanded.value);
  if (open) next.add(id);
  else next.delete(id);
  expanded.value = next;
};
const toggle = (id: string) => setExpanded(id, !expanded.value.has(id));
const expandAll = () => {
  expanded.value = new Set(visible.value.map((m) => m.dataset.id));
};
const collapseAll = () => {
  expanded.value = new Set();
};

const rows = computed(() =>
  treeRows({
    matches: visible.value,
    expanded: expanded.value,
    current: current.value,
    recents: recents.value,
    recentOpen: recentOpen.value,
  })
);

const domId = (id: string) => `${treeId}-${id.replace(/[^\w-]/g, '_')}`;

const onlyOf = (match: DatasetMatch) => match.dataset.distributions[0];

const activeId = ref<string>();
// A new search starts from its first result
watch(words, () => {
  activeId.value = undefined;
  if (list.value != null) list.value.scrollTop = 0;
});

const categoryText = (dataset: DatasetOption) =>
  dataset.categories.map((c) => t(`home.categories.${c}`)).join(' · ');

const groupCount = (match: DatasetMatch) =>
  words.value.length > 0
    ? t('catalog.picker.countOf', {
        count: match.matched.size,
        total: match.dataset.distributions.length,
      })
    : String(match.dataset.distributions.length);

const countText = computed(() =>
  t('catalog.picker.datasetCount', visible.value.length)
);

const open = (distributionId: string) => {
  void picks.open(distributionId);
  emit('opened', distributionId);
};

const setGroup = (id: string, open: boolean) => {
  if (id === RECENT_GROUP) {
    recentOpen.value = open;
    return;
  }
  const dataset = datasetOfGroup(id);
  if (dataset != null) setExpanded(dataset, open);
};

const reveal = async () => {
  await nextTick();
  const id = activeId.value;
  const element = id == null ? null : document.getElementById(domId(id));
  if (list.value != null && element != null) {
    revealInList(list.value, element, 'nearest');
  }
};

const onKey = (event: KeyboardEvent) => {
  // Escape empties a search first; from an empty one it closes the selector
  if (event.key === 'Escape' && searchTerm.value !== '') {
    event.stopPropagation();
    searchTerm.value = '';
    return;
  }
  const move = treeMove(rows.value, activeId.value, event.key);
  if (move.kind === 'none') return;
  event.preventDefault();
  if (move.kind === 'focus') activeId.value = move.id;
  else if (move.kind === 'expand') setGroup(move.id, true);
  else if (move.kind === 'collapse') setGroup(move.id, false);
  else open(move.option.id);
  void reveal();
};

// The selector opens on the current distribution where its dataset lists
// it: the group open at the top of the list, the row active and in view, and
// the focus in the search, which owns the active row
const showCurrent = (element: HTMLElement) => {
  searchInput.value?.focus({ preventScroll: true });
  const id = props.currentDistributionId;
  if (id == null || current.value == null) return;
  const rowId = treeRowId.item('all', id);
  const row = document.getElementById(domId(rowId));
  if (row == null) return;
  activeId.value = rowId;
  const group = document.getElementById(
    domId(treeRowId.group(current.value.dataset.id))
  );
  revealInList(element, group ?? row, 'start');
  revealInList(element, row, 'nearest');
};
watch(list, (element) => element != null && showCurrent(element), {
  flush: 'post',
});
</script>
