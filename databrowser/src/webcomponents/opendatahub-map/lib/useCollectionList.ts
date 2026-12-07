// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { computed, reactive, ref, shallowRef, watch, type Ref } from 'vue';
import { sharedClient } from './catalog';
import { collectionColor, collectionLetter } from './color';
import { localized, localizedTitle } from './i18n';
import type {
  CollectionDetail,
  CollectionSummary,
  DatasetDetail,
  Language,
} from './types';

export interface ListItem {
  id: string;
  name: string;
  color: string;
  letter: string;
  selected: boolean;
  partial: boolean;
  count?: number;
  fetching: boolean;
  error?: string;
  expandable: boolean;
  children: ListItem[];
}

export interface ListInputs {
  catalogUrl: Ref<string>;
  language: Ref<Language>;
  collections: Ref<string[]>;
  datasets: Ref<string[]>;
  report: (id: string | undefined, message: string) => void;
}

function sum(counts: (number | undefined)[]) {
  return counts.length && counts.every((count) => count !== undefined)
    ? counts.reduce<number>((total, count) => total + (count ?? 0), 0)
    : undefined;
}

// The selectable collections with their datasets, and what the user has ticked.
export function useCollectionList(inputs: ListInputs) {
  const client = computed(() =>
    inputs.catalogUrl.value ? sharedClient(inputs.catalogUrl.value) : undefined
  );
  const summaries = shallowRef<CollectionSummary[]>([]);
  const loading = ref(false);
  const details = reactive(new Map<string, CollectionDetail>());
  const datasets = reactive(new Map<string, DatasetDetail>());
  const fetching = reactive(new Set<string>());
  const errors = reactive(new Map<string, string>());
  const pending = reactive(new Set<string>());
  const selectedIds = ref<string[]>([]);

  function fail(id: string | undefined, error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    if (id) errors.set(id, message);
    inputs.report(id, message);
  }

  async function loadCollection(id: string) {
    const api = client.value;
    if (!api || details.has(id)) return details.get(id);
    try {
      const detail = await api.collection(id);
      details.set(id, detail);
      return detail;
    } catch (error) {
      fail(id, error);
    }
  }

  async function loadDataset(id: string) {
    const api = client.value;
    if (!api || datasets.has(id)) return datasets.get(id);
    fetching.add(id);
    try {
      const detail = await api.dataset(id);
      await loadCollection(detail.collectionId);
      datasets.set(id, detail);
      return detail;
    } catch (error) {
      fail(id, error);
    } finally {
      fetching.delete(id);
    }
  }

  // Realtime datasets never have a preview, so they are not fetched.
  async function loadChildren(collectionId: string) {
    fetching.add(collectionId);
    try {
      const detail = await loadCollection(collectionId);
      if (!detail) return [];
      const loaded = await Promise.all(
        detail.datasets
          .filter((item) => item.nature !== 'realtime')
          .map((item) => loadDataset(item.id))
      );
      return loaded.filter((item): item is DatasetDetail =>
        Boolean(item?.enhancement?.preview)
      );
    } finally {
      fetching.delete(collectionId);
    }
  }

  function previewable(collectionId: string) {
    return (details.get(collectionId)?.datasets ?? [])
      .map((item) => datasets.get(item.id))
      .filter((item): item is DatasetDetail =>
        Boolean(item?.enhancement?.preview)
      );
  }

  async function select(collectionId: string) {
    pending.add(collectionId);
    try {
      const ids = (await loadChildren(collectionId)).map((child) => child.id);
      selectedIds.value = [...new Set([...selectedIds.value, ...ids])];
    } finally {
      pending.delete(collectionId);
    }
  }

  function deselect(collectionId: string) {
    const ids = previewable(collectionId).map((child) => child.id);
    selectedIds.value = selectedIds.value.filter((id) => !ids.includes(id));
  }

  function toggleCollection(collectionId: string) {
    const item = items.value.find((entry) => entry.id === collectionId);
    if (item && (item.selected || item.partial) && !pending.has(collectionId))
      deselect(collectionId);
    else void select(collectionId);
  }

  function toggleDataset(id: string) {
    selectedIds.value = selectedIds.value.includes(id)
      ? selectedIds.value.filter((item) => item !== id)
      : [...selectedIds.value, id];
  }

  function datasetTitle(detail: DatasetDetail) {
    const own = details
      .get(detail.collectionId)
      ?.datasets.find((item) => item.id === detail.id)?.title;
    return (
      localized(own, inputs.language.value) ??
      localizedTitle(detail.detail, inputs.language.value) ??
      detail.id
    );
  }

  function titleOf(summary: CollectionSummary) {
    return localizedTitle(summary.detail, inputs.language.value) ?? summary.id;
  }

  function childItem(detail: DatasetDetail): ListItem {
    const owner = details.get(detail.collectionId);
    const title = localizedTitle(owner?.detail, 'en') ?? detail.collectionId;
    return {
      id: detail.id,
      name: datasetTitle(detail),
      color: collectionColor(detail.collectionId),
      letter: collectionLetter(title),
      selected: selectedIds.value.includes(detail.id),
      partial: false,
      count: detail.enhancement?.recordCount,
      fetching: fetching.has(detail.id),
      error: errors.get(detail.id),
      expandable: false,
      children: [],
    };
  }

  const items = computed<ListItem[]>(() =>
    summaries.value.map((summary) => {
      const children = previewable(summary.id).map(childItem);
      const picked = children.filter((child) => child.selected).length;
      const full = children.length > 0 && picked === children.length;
      const known = details.get(summary.id);
      const candidates = known
        ? known.datasets.filter((item) => item.nature !== 'realtime')
        : [];
      return {
        id: summary.id,
        name: titleOf(summary),
        color: collectionColor(summary.id),
        letter: collectionLetter(
          localizedTitle(summary.detail, 'en') ?? summary.id
        ),
        selected: full || pending.has(summary.id),
        partial: !full && picked > 0,
        count: sum(children.map((child) => child.count)),
        fetching:
          fetching.has(summary.id) || children.some((child) => child.fetching),
        error: errors.get(summary.id),
        expandable: candidates.length > 1,
        children,
      };
    })
  );

  async function init() {
    summaries.value = [];
    selectedIds.value = [];
    details.clear();
    datasets.clear();
    errors.clear();
    const api = client.value;
    if (!api) return;
    loading.value = true;
    try {
      const all = await api.collections();
      summaries.value = all.filter((item) => item.preview);
    } catch (error) {
      fail(undefined, error);
    } finally {
      loading.value = false;
    }
    void prefetch();
    applyInitial();
  }

  // Which collections have several datasets decides which rows show an arrow.
  async function prefetch() {
    const queue = summaries.value.map((summary) => summary.id);
    const worker = async () => {
      for (let id = queue.shift(); id; id = queue.shift())
        await loadCollection(id);
    };
    await Promise.all(Array.from({ length: 6 }, worker));
  }

  function applyInitial() {
    for (const id of inputs.collections.value) void select(id);
    for (const id of inputs.datasets.value) {
      // The collection's other datasets decide whether its row is ticked fully or partly.
      void loadDataset(id).then(
        (detail) => detail && loadChildren(detail.collectionId)
      );
      if (!selectedIds.value.includes(id))
        selectedIds.value = [...selectedIds.value, id];
    }
  }

  watch(client, () => void init(), { immediate: true });
  watch([inputs.collections, inputs.datasets], () => {
    if (summaries.value.length) applyInitial();
  });

  // The map draws a collection's merged preview when all of its datasets are ticked.
  const mapSelection = computed(() => {
    const whole: string[] = [];
    const covered = new Set<string>();
    for (const item of items.value) {
      const detail = details.get(item.id);
      if (item.selected && !pending.has(item.id) && detail?.preview) {
        whole.push(item.id);
        for (const child of item.children) covered.add(child.id);
      }
    }
    return {
      collections: whole,
      datasets: selectedIds.value.filter((id) => !covered.has(id)),
    };
  });

  const selectedCollectionCount = computed(
    () => items.value.filter((item) => item.selected || item.partial).length
  );

  const recordCount = computed(() =>
    selectedIds.value.reduce(
      (total, id) => total + (datasets.get(id)?.enhancement?.recordCount ?? 0),
      0
    )
  );

  return {
    items,
    loading,
    collectionCount: computed(() => summaries.value.length),
    selectedIds,
    selectedCollectionCount,
    recordCount,
    mapSelection,
    toggleCollection,
    toggleDataset,
    loadChildren,
  };
}
