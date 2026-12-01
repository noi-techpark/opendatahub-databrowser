<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The dataset and distribution selector: a search box that drives a tree of
datasets and their distributions (the APG combobox with a tree popup). The
current distribution is pinned on top, the recent picks follow, and every
dataset is a group that folds, also while searching; a broad search opens
only the first groups. The parts a search found are marked, never filled -->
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
          aria-expanded="true"
          aria-autocomplete="list"
          :aria-controls="treeId"
          :aria-activedescendant="activeId ? domId(activeId) : undefined"
          class="min-w-0 flex-1 border-0 p-0 focus:ring-0"
          :placeholder="t('catalog.picker.placeholder')"
          autocomplete="off"
          data-test="dataset-picker-search"
          @keydown="onKey"
        />
      </label>

      <div
        :id="treeId"
        ref="list"
        role="tree"
        :aria-label="t('catalog.picker.datasets')"
        class="relative flex max-h-96 flex-col overflow-y-auto"
        data-test="dataset-picker-list"
      >
        <section v-if="current" data-test="picker-current">
          <p
            class="px-3 pt-1 pb-0.5 text-xs font-semibold tracking-wide text-dialog uppercase"
          >
            {{ t('catalog.picker.nowShowing') }}
          </p>
          <DatasetPickerItem
            :option="current.option"
            :words="words"
            :dom-id="domId(rowId('current', current.option.id))"
            :active="activeId === rowId('current', current.option.id)"
            :context="current.dataset.title"
            current
            @open="open(current.option.id)"
          />
        </section>

        <section v-if="recents.length > 0" data-test="picker-recent">
          <DatasetPickerGroup
            :dom-id="domId(RECENT_GROUP)"
            :title="t('catalog.picker.recent')"
            :count="String(recents.length)"
            :expanded="recentOpen"
            :active="activeId === RECENT_GROUP"
            :words="[]"
            recent
            @toggle="recentOpen = !recentOpen"
          />
          <div v-if="recentOpen" role="group">
            <DatasetPickerItem
              v-for="pick in recents"
              :key="pick.option.id"
              :option="pick.option"
              :words="[]"
              :dom-id="domId(rowId('recent', pick.option.id))"
              :active="activeId === rowId('recent', pick.option.id)"
              :context="pick.dataset.title"
              nested
              @open="open(pick.option.id)"
            />
          </div>
        </section>

        <div
          class="flex items-center justify-between gap-2 px-3 pt-2 pb-1 text-xs text-dialog"
        >
          <span data-test="picker-count">{{ countText }}</span>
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

        <section
          v-for="match in visible"
          :key="match.dataset.id"
          :data-test="`dataset-item-${match.dataset.id}`"
        >
          <template v-if="isGroup(match)">
            <DatasetPickerGroup
              :dom-id="domId(rowId('group', match.dataset.id))"
              :title="match.dataset.title"
              :subtitle="categoryText(match.dataset)"
              :count="groupCount(match)"
              :expanded="expanded.has(match.dataset.id)"
              :active="activeId === rowId('group', match.dataset.id)"
              :words="words"
              :data-test="`dataset-option-${match.dataset.id}`"
              @toggle="toggle(match.dataset.id)"
            />
            <div
              v-if="expanded.has(match.dataset.id)"
              role="group"
              :aria-label="
                t('catalog.picker.distributionsOf', {
                  dataset: match.dataset.title,
                })
              "
            >
              <DatasetPickerItem
                v-for="option in match.distributions"
                :key="option.id"
                :option="option"
                :words="words"
                :dom-id="domId(rowId('all', option.id))"
                :active="activeId === rowId('all', option.id)"
                :current="option.id === currentDistributionId"
                nested
                @open="open(option.id)"
              />
            </div>
          </template>
          <DatasetPickerItem
            v-else
            :option="onlyOf(match)"
            :words="words"
            :dom-id="domId(rowId('all', onlyOf(match).id))"
            :active="activeId === rowId('all', onlyOf(match).id)"
            :current="onlyOf(match).id === currentDistributionId"
            :context="categoryText(match.dataset)"
            :data-test="`dataset-option-${match.dataset.id}`"
            @open="open(onlyOf(match).id)"
          />
        </section>

        <p v-if="visible.length === 0" class="px-3 py-2 text-dialog">
          {{ t('catalog.picker.noResults') }}
        </p>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { useQueryClient } from '@tanstack/vue-query';
import { computed, nextTick, ref, useId, useTemplateRef, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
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
  openWhileSearching,
  RECENT_GROUP,
  treeMove,
  treeRows,
} from '../datasetTree';
import { openDistribution } from '../openDistribution';
import { RECENT_COUNT, useRecentDistributions } from '../recentDistributions';
import { useDatasetOptions } from '../useDatasetOptions';
import DatasetPickerGroup from './DatasetPickerGroup.vue';
import DatasetPickerItem from './DatasetPickerItem.vue';
import { revealInList } from './revealInList';

const props = defineProps<{
  currentDatasetId?: string;
  currentDistributionId?: string;
  // Puts the focus in the search once the datasets are listed
  autofocus?: boolean;
}>();

const emit = defineEmits<{ (event: 'opened', distributionId: string): void }>();

const { t } = useI18n();
const router = useRouter();
const queryClient = useQueryClient();
const recent = useRecentDistributions();

const { options, isLoading, error } = useDatasetOptions();

const searchTerm = ref('');
const words = computed(() => searchWords(searchTerm.value));
const list = useTemplateRef<HTMLElement>('list');
const search = useTemplateRef<HTMLInputElement>('search');
const treeId = useId();

watch(
  search,
  (input) => {
    if (props.autofocus) input?.focus();
  },
  { immediate: true }
);

const visible = computed(() =>
  searchDatasetOptions(options.value, searchTerm.value)
);

// Every distribution of the list by its id, with its dataset
const byId = computed(
  () =>
    new Map(
      options.value.flatMap((dataset) =>
        dataset.distributions.map((option) => [option.id, { dataset, option }])
      )
    )
);

const current = computed(() =>
  props.currentDistributionId == null
    ? undefined
    : byId.value.get(props.currentDistributionId)
);

// Shown before a search, never the current one again
const recents = computed(() =>
  words.value.length > 0
    ? []
    : recent.ids.value
        .filter((id) => id !== props.currentDistributionId)
        .flatMap((id) => {
          const found = byId.value.get(id);
          return found == null || found.option.unavailable != null
            ? []
            : [found];
        })
        .slice(0, RECENT_COUNT)
);
const recentOpen = ref(true);

// Without a search the dataset of the page is open; a search opens the
// groups that fit, and either way every group folds by hand
const expanded = ref(new Set<string>());
watch(
  [words, () => props.currentDatasetId, options],
  () => {
    expanded.value =
      words.value.length > 0
        ? openWhileSearching(visible.value)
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

// The ids of the rows, as treeRows writes them
const rowId = (kind: 'current' | 'recent' | 'all' | 'group', id: string) =>
  `${kind}:${id}`;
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
  recent.remember(distributionId);
  openDistribution(queryClient, router, distributionId);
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

// The current distribution is in view when the selector opens
watch(
  list,
  (element) => {
    const pinned = element?.querySelector<HTMLElement>('[aria-current="true"]');
    if (element != null && pinned != null) {
      revealInList(element, pinned, 'nearest');
    }
  },
  { flush: 'post' }
);
</script>
