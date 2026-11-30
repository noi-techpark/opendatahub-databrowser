// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { useUrlState } from 'opendatahub-vue-design/url-state/vue';
import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useUserSettings } from '../user/userSettings';
import { useAllDatasetSummaries, useAllDistributionSummaries } from './catalog';
import { homeUrl } from './homeUrlState';
import { distributionLayers, enabledLayers } from './layers';
import { computeCatalogTableLocation } from '../catalog/catalogLocation';
import { keepOneFeed, mappableDistributions, type RailReveal } from './rail';
import { useHomeSelection } from './useHomeSelection';

/** Why a live feed the person asked for is not on the map. */
export type LiveNotice = { replaced: string } | { refused: true };

/**
 * The state of the home: every choice lives in the URL, written through the
 * router so the rest of the app sees each change.
 */
export function useHome() {
  const router = useRouter();
  const url = useUrlState(homeUrl, { router });
  const language = useUserSettings().getUserSettingRef(
    'preferredDatasetLanguage'
  );
  const datasets = useAllDatasetSummaries();
  const distributions = useAllDistributionSummaries();

  const available = computed(() =>
    distributionLayers(
      {
        datasets: datasets.data.value,
        distributions: distributions.data.value,
      },
      language.value
    )
  );
  const liveIds = computed(
    () => new Set(available.value.live.map((feed) => feed.layerId))
  );
  const enabled = computed(() => new Set(url.state.value.layers));
  const drawn = computed(() => enabledLayers(available.value, enabled.value));
  const selection = useHomeSelection(
    url,
    computed(() => {
      const layers = drawn.value.layers;
      return {
        drawn: new Set(
          layers.flatMap((layer) => [
            layer.id,
            ...(layer.children ?? []).map((child) => child.id),
          ])
        ),
        live: liveIds.value,
        merged: new Map(
          layers.flatMap((layer) =>
            (layer.children ?? []).map((child) => [child.id, layer.id])
          )
        ),
      };
    }),
    language
  );

  const liveNotice = ref<LiveNotice>();

  function setEnabled(next: ReadonlySet<string>) {
    const result = keepOneFeed(next, enabled.value, liveIds.value);
    liveNotice.value = result.replaced
      ? { replaced: result.replaced }
      : result.refused
        ? { refused: true }
        : undefined;
    url.set({ layers: [...result.enabled] });
  }

  // A link may name two feeds; the map shows the first, and so does the link
  watch(
    [enabled, liveIds],
    ([ids, live]) => {
      const kept = keepOneFeed(ids, ids, live).enabled;
      if (kept.size < ids.size)
        url.set({ layers: [...kept] }, { history: 'replace' });
    },
    { immediate: true }
  );

  const dismissNotice = () => (liveNotice.value = undefined);

  const openInRail = (datasetId: string) => {
    const open = url.state.value.open;
    if (!open.includes(datasetId)) url.set({ open: [...open, datasetId] });
  };

  /** Puts a distribution on the map and opens its dataset in the rail. */
  function showDistribution(id: string) {
    const datasetId = distributions.data.value?.find(
      (d) => d.id === id
    )?.datasetId;
    if (datasetId) openInRail(datasetId);
    setEnabled(new Set([...enabled.value, id]));
  }

  // Only a transient pointer: the rail scrolls to it and marks the row; the
  // dataset it opens is in the URL
  const revealed = ref<RailReveal>();

  const inRail = (datasetId: string) =>
    mappableDistributions(
      datasetId,
      distributions.data.value ?? [],
      datasets.data.value ?? []
    ).length > 0;

  /**
   * Shows a dataset, or one of its distributions, in the rail: its category,
   * the dataset opened, the row scrolled to and marked. A dataset with nothing
   * the map draws has no row, so its page is opened instead.
   */
  function reveal(datasetId: string, distributionId?: string) {
    if (!inRail(datasetId)) {
      const first =
        distributionId ??
        distributions.data.value?.find((d) => d.datasetId === datasetId)?.id;
      if (first) void router.push(computeCatalogTableLocation(first));
      return;
    }
    const dataset = datasets.data.value?.find((d) => d.id === datasetId);
    if (dataset && !dataset.categories.includes(url.state.value.category))
      url.set({ category: dataset.categories[0] ?? '' });
    openInRail(datasetId);
    revealed.value = { datasetId, distributionId };
  }

  const openDataset = (datasetId: string) => reveal(datasetId);

  function openDistribution(id: string) {
    const datasetId = distributions.data.value?.find(
      (d) => d.id === id
    )?.datasetId;
    if (datasetId) reveal(datasetId, id);
  }

  return {
    url,
    language,
    datasets,
    distributions,
    enabled,
    liveIds,
    drawn,
    selection,
    liveNotice,
    dismissNotice,
    setEnabled,
    showDistribution,
    openDataset,
    openDistribution,
    revealed,
    query: url.model('q'),
  };
}

export type Home = ReturnType<typeof useHome>;
