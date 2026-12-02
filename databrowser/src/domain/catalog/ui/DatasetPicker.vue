<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The dataset and distribution selector: a search box that drives a tree of
datasets and their distributions (the APG combobox with a tree popup; the
focus stays in the search). The current distribution is pinned on top, the
recent picks follow, and every dataset is a group that folds. A search keeps
only the datasets and distributions it found, every group open. The same
selector is the popover of the table header and the page that chooses data,
which hands it the datasets its facets keep and keeps the search in the
address. Its list takes the height its container leaves it -->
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
        class="flex h-11 shrink-0 items-center gap-2 rounded-sm border border-green-500 px-3 focus-within:ring-2 focus-within:ring-green-500/30"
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
        class="flex shrink-0 items-center justify-between gap-2 px-3 text-xs text-dialog"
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
        class="scroll-panel flex min-h-0 flex-auto flex-col"
        data-test="dataset-picker-list"
      >
        <DatasetTree
          :matches="visible"
          :words="words"
          :current="current"
          :recents="recents"
          :recent-open="recentOpen"
          :expanded="expanded"
          :active-id="activeId"
          :tree-id="treeId"
          :now-showing-id="nowShowingId"
          :dom-id="domId"
          @toggle="toggle"
          @toggle-recent="recentOpen = !recentOpen"
          @open="open"
        />
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, useId, useTemplateRef, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import IconSearch from '@/components/svg/IconSearch.vue';
import { searchWords } from '@/components/utils/searchTerm';
import { DatasetOption, searchDatasetOptions } from '../datasetOptions';
import {
  datasetOfGroup,
  RECENT_GROUP,
  treeMove,
  treeRowId,
  treeRows,
} from '../datasetTree';
import { useDatasetOptions } from '../useDatasetOptions';
import { useDistributionPicks } from '../useDistributionPicks';
import DatasetTree from './DatasetTree.vue';
import { revealInList } from './revealInList';

const props = defineProps<{
  currentDatasetId?: string;
  currentDistributionId?: string;
  // The datasets to list, all of the catalog's when absent
  datasets?: readonly DatasetOption[];
}>();

const searchTerm = defineModel<string>('search', { default: '' });

const emit = defineEmits<{ (event: 'opened', distributionId: string): void }>();

const { t } = useI18n();

const { options, isLoading, error } = useDatasetOptions();
const picks = useDistributionPicks(options, () => props.currentDistributionId);

const listed = computed(() => props.datasets ?? options.value);

const words = computed(() => searchWords(searchTerm.value));
const list = useTemplateRef<HTMLElement>('list');
const searchInput = useTemplateRef<HTMLInputElement>('search');
const treeId = useId();
const nowShowingId = useId();

const visible = computed(() =>
  searchDatasetOptions(listed.value, searchTerm.value)
);

const current = computed(() =>
  props.currentDistributionId == null
    ? undefined
    : picks.byId.value.get(props.currentDistributionId)
);

// Shown before a search only, and only those the listed datasets hold
const listedIds = computed(
  () =>
    new Set(
      listed.value.flatMap(({ distributions }) =>
        distributions.map(({ id }) => id)
      )
    )
);
const recents = computed(() =>
  words.value.length > 0
    ? []
    : picks.recents.value.filter(({ option }) => listedIds.value.has(option.id))
);
const recentOpen = ref(true);

// Without a search the dataset of the page is open; a search opens every
// group it kept, and either way every group folds by hand. A refetch of the
// lists keeps what was folded, and so does a search whose groups stay
const searchedGroups = computed(() =>
  words.value.length > 0
    ? `found:${visible.value.map(({ dataset }) => dataset.id).join(' ')}`
    : ''
);
const expanded = ref(new Set<string>());
watch(
  [searchedGroups, () => props.currentDatasetId],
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

const activeId = ref<string>();
// A new search, or new datasets to list, start from the first result
watch([words, listed], () => {
  activeId.value = undefined;
  if (list.value != null) list.value.scrollTop = 0;
});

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
