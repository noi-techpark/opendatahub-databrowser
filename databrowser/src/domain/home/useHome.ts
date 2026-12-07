// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { useUrlState } from 'opendatahub-vue-design/url-state/vue';
import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useUserSettings } from '../user/userSettings';
import {
  useAllCollectionSummaries,
  useAllCatalogDatasetSummaries,
} from './catalog';
import { homeUrl } from './homeUrlState';
import { catalogDatasetLayers, enabledLayers } from './layers';
import { computeCatalogTableLocation } from '../catalog/catalogLocation';
import { keepOneFeed, mappableCatalogDatasets, type RailReveal } from './rail';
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
  const collections = useAllCollectionSummaries();
  const catalogDatasets = useAllCatalogDatasetSummaries();

  const available = computed(() =>
    catalogDatasetLayers(
      {
        collections: collections.data.value,
        catalogDatasets: catalogDatasets.data.value,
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

  const openInRail = (collectionId: string) => {
    const open = url.state.value.open;
    if (!open.includes(collectionId))
      url.set({ open: [...open, collectionId] });
  };

  /** Puts a dataset on the map and opens its collection in the rail. */
  function showCatalogDataset(id: string) {
    const collectionId = catalogDatasets.data.value?.find(
      (d) => d.id === id
    )?.collectionId;
    if (collectionId) openInRail(collectionId);
    setEnabled(new Set([...enabled.value, id]));
  }

  // Only a transient pointer: the rail scrolls to it and marks the row; the
  // collection it opens is in the URL
  const revealed = ref<RailReveal>();

  const inRail = (collectionId: string) =>
    mappableCatalogDatasets(
      collectionId,
      catalogDatasets.data.value ?? [],
      collections.data.value ?? []
    ).length > 0;

  /**
   * Shows a collection, or one of its datasets, in the rail: its category,
   * the collection opened, the row scrolled to and marked. A collection with nothing
   * the map draws has no row, so its page is opened instead.
   */
  function reveal(collectionId: string, catalogDatasetId?: string) {
    if (!inRail(collectionId)) {
      const first =
        catalogDatasetId ??
        catalogDatasets.data.value?.find((d) => d.collectionId === collectionId)
          ?.id;
      if (first) void router.push(computeCatalogTableLocation(first));
      return;
    }
    const collection = collections.data.value?.find(
      (d) => d.id === collectionId
    );
    if (collection && !collection.categories.includes(url.state.value.category))
      url.set({ category: collection.categories[0] ?? '' });
    openInRail(collectionId);
    revealed.value = { collectionId, catalogDatasetId };
  }

  const openCollection = (collectionId: string) => reveal(collectionId);

  function openCatalogDataset(id: string) {
    const collectionId = catalogDatasets.data.value?.find(
      (d) => d.id === id
    )?.collectionId;
    if (collectionId) reveal(collectionId, id);
  }

  return {
    url,
    language,
    collections,
    catalogDatasets,
    enabled,
    liveIds,
    drawn,
    selection,
    liveNotice,
    dismissNotice,
    setEnabled,
    showCatalogDataset,
    openCollection,
    openCatalogDataset,
    revealed,
    query: url.model('q'),
  };
}

export type Home = ReturnType<typeof useHome>;
