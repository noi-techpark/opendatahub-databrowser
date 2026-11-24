// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { computed, reactive, ref, shallowRef, watch, type Ref } from 'vue';
import { sharedClient } from './catalog';
import { datasetColor, datasetLetter } from './color';
import { localized, localizedTitle } from './i18n';
import type {
  DatasetDetail,
  DatasetSummary,
  DistributionDetail,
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
  datasets: Ref<string[]>;
  distributions: Ref<string[]>;
  report: (id: string | undefined, message: string) => void;
}

function sum(counts: (number | undefined)[]) {
  return counts.length && counts.every((count) => count !== undefined)
    ? counts.reduce<number>((total, count) => total + (count ?? 0), 0)
    : undefined;
}

// The selectable datasets with their distributions, and what the user has ticked.
export function useDatasetList(inputs: ListInputs) {
  const client = computed(() =>
    inputs.catalogUrl.value ? sharedClient(inputs.catalogUrl.value) : undefined
  );
  const summaries = shallowRef<DatasetSummary[]>([]);
  const loading = ref(false);
  const details = reactive(new Map<string, DatasetDetail>());
  const distributions = reactive(new Map<string, DistributionDetail>());
  const fetching = reactive(new Set<string>());
  const errors = reactive(new Map<string, string>());
  const pending = reactive(new Set<string>());
  const selectedIds = ref<string[]>([]);

  function fail(id: string | undefined, error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    if (id) errors.set(id, message);
    inputs.report(id, message);
  }

  async function loadDataset(id: string) {
    const api = client.value;
    if (!api || details.has(id)) return details.get(id);
    try {
      const detail = await api.dataset(id);
      details.set(id, detail);
      return detail;
    } catch (error) {
      fail(id, error);
    }
  }

  async function loadDistribution(id: string) {
    const api = client.value;
    if (!api || distributions.has(id)) return distributions.get(id);
    fetching.add(id);
    try {
      const detail = await api.distribution(id);
      await loadDataset(detail.datasetId);
      distributions.set(id, detail);
      return detail;
    } catch (error) {
      fail(id, error);
    } finally {
      fetching.delete(id);
    }
  }

  // Realtime distributions never have a preview, so they are not fetched.
  async function loadChildren(datasetId: string) {
    fetching.add(datasetId);
    try {
      const detail = await loadDataset(datasetId);
      if (!detail) return [];
      const loaded = await Promise.all(
        detail.distributions
          .filter((item) => item.nature !== 'realtime')
          .map((item) => loadDistribution(item.id))
      );
      return loaded.filter((item): item is DistributionDetail =>
        Boolean(item?.enhancement?.preview)
      );
    } finally {
      fetching.delete(datasetId);
    }
  }

  function previewable(datasetId: string) {
    return (details.get(datasetId)?.distributions ?? [])
      .map((item) => distributions.get(item.id))
      .filter((item): item is DistributionDetail =>
        Boolean(item?.enhancement?.preview)
      );
  }

  async function select(datasetId: string) {
    pending.add(datasetId);
    try {
      const ids = (await loadChildren(datasetId)).map((child) => child.id);
      selectedIds.value = [...new Set([...selectedIds.value, ...ids])];
    } finally {
      pending.delete(datasetId);
    }
  }

  function deselect(datasetId: string) {
    const ids = previewable(datasetId).map((child) => child.id);
    selectedIds.value = selectedIds.value.filter((id) => !ids.includes(id));
  }

  function toggleDataset(datasetId: string) {
    const item = items.value.find((entry) => entry.id === datasetId);
    if (item && (item.selected || item.partial) && !pending.has(datasetId))
      deselect(datasetId);
    else void select(datasetId);
  }

  function toggleDistribution(id: string) {
    selectedIds.value = selectedIds.value.includes(id)
      ? selectedIds.value.filter((item) => item !== id)
      : [...selectedIds.value, id];
  }

  function distributionTitle(detail: DistributionDetail) {
    const own = details
      .get(detail.datasetId)
      ?.distributions.find((item) => item.id === detail.id)?.title;
    return (
      localized(own, inputs.language.value) ??
      localizedTitle(detail.detail, inputs.language.value) ??
      detail.id
    );
  }

  function titleOf(summary: DatasetSummary) {
    return localizedTitle(summary.detail, inputs.language.value) ?? summary.id;
  }

  function childItem(detail: DistributionDetail): ListItem {
    const owner = details.get(detail.datasetId);
    const title = localizedTitle(owner?.detail, 'en') ?? detail.datasetId;
    return {
      id: detail.id,
      name: distributionTitle(detail),
      color: datasetColor(detail.datasetId),
      letter: datasetLetter(title),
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
        ? known.distributions.filter((item) => item.nature !== 'realtime')
        : [];
      return {
        id: summary.id,
        name: titleOf(summary),
        color: datasetColor(summary.id),
        letter: datasetLetter(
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
    distributions.clear();
    errors.clear();
    const api = client.value;
    if (!api) return;
    loading.value = true;
    try {
      const all = await api.datasets();
      summaries.value = all.filter((item) => item.preview);
    } catch (error) {
      fail(undefined, error);
    } finally {
      loading.value = false;
    }
    void prefetch();
    applyInitial();
  }

  // Which datasets have several distributions decides which rows show an arrow.
  async function prefetch() {
    const queue = summaries.value.map((summary) => summary.id);
    const worker = async () => {
      for (let id = queue.shift(); id; id = queue.shift())
        await loadDataset(id);
    };
    await Promise.all(Array.from({ length: 6 }, worker));
  }

  function applyInitial() {
    for (const id of inputs.datasets.value) void select(id);
    for (const id of inputs.distributions.value) {
      // The dataset's other distributions decide whether its row is ticked fully or partly.
      void loadDistribution(id).then(
        (detail) => detail && loadChildren(detail.datasetId)
      );
      if (!selectedIds.value.includes(id))
        selectedIds.value = [...selectedIds.value, id];
    }
  }

  watch(client, () => void init(), { immediate: true });
  watch([inputs.datasets, inputs.distributions], () => {
    if (summaries.value.length) applyInitial();
  });

  // The map draws a dataset's merged preview when all of its distributions are ticked.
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
      datasets: whole,
      distributions: selectedIds.value.filter((id) => !covered.has(id)),
    };
  });

  const selectedDatasetCount = computed(
    () => items.value.filter((item) => item.selected || item.partial).length
  );

  const recordCount = computed(() =>
    selectedIds.value.reduce(
      (total, id) =>
        total + (distributions.get(id)?.enhancement?.recordCount ?? 0),
      0
    )
  );

  return {
    items,
    loading,
    datasetCount: computed(() => summaries.value.length),
    selectedIds,
    selectedDatasetCount,
    recordCount,
    mapSelection,
    toggleDataset,
    toggleDistribution,
    loadChildren,
  };
}
