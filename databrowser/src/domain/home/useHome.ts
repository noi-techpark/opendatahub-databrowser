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
import { keepOneFeed } from './rail';
import { useHomeSelection } from './useHomeSelection';

/** Why a live feed the person asked for is not on the map. */
export type LiveNotice = { replaced: string } | { refused: true };

/**
 * The state of the home: every choice lives in the URL, written through the
 * router so the rest of the app sees each change.
 */
export function useHome() {
  const url = useUrlState(homeUrl, { router: useRouter() });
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

  /** Shows a dataset in the rail: its category, and its distributions. */
  function openDataset(datasetId: string) {
    const dataset = datasets.data.value?.find((d) => d.id === datasetId);
    if (dataset && !dataset.categories.includes(url.state.value.category))
      url.set({ category: dataset.categories[0] ?? '' });
    openInRail(datasetId);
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
    query: url.model('q'),
  };
}

export type Home = ReturnType<typeof useHome>;
