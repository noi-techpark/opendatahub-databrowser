// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { computed, reactive, ref, watch, type Ref } from 'vue';
import { sharedClient } from './catalog';
import { collectionColor, collectionLetter } from './color';
import { localized, localizedTitle } from './i18n';
import { firstKey } from './properties';
import type {
  CollectionDetail,
  DatasetDetail,
  DatasetMeta,
  Language,
  Preview,
  Tool,
} from './types';

export interface RawTiles {
  tiles: string;
  layers: string[];
  minzoom: number;
  maxzoom: number;
}

export interface SourceSpec {
  id: string;
  datasetId?: string;
  collectionId?: string;
  preview: Preview;
}

export interface SourceInputs {
  catalogUrl: Ref<string>;
  collections: Ref<string[]>;
  datasets: Ref<string[]>;
  raw: Ref<RawTiles | undefined>;
  language: Ref<Language>;
  report: (id: string | undefined, message: string) => void;
}

export interface ClusterOptions {
  radius: number;
  maxZoom: number;
}

// The old map clusters with supercluster's radius 50 and maxZoom 16 (mapView/consts.ts).
export const oldClustering: ClusterOptions = { radius: 50, maxZoom: 16 };

// geo-api takes the clustering as query parameters; a template that already sets them wins.
export function withClustering(tiles: string, options: ClusterOptions) {
  const extra: string[] = [];
  if (!/[?&]clusterradius=/i.test(tiles))
    extra.push(`clusterradius=${options.radius}`);
  if (!/[?&]clustermaxzoom=/i.test(tiles))
    extra.push(`clustermaxzoom=${options.maxZoom}`);
  if (!extra.length) return tiles;
  return `${tiles}${tiles.includes('?') ? '&' : '?'}${extra.join('&')}`;
}

// What a map needs from the catalog to draw its sources and to describe what it draws.
export function useSources(inputs: SourceInputs) {
  const client = computed(() =>
    inputs.catalogUrl.value ? sharedClient(inputs.catalogUrl.value) : undefined
  );
  const collections = reactive(new Map<string, CollectionDetail>());
  const datasets = reactive(new Map<string, DatasetDetail>());
  const meta = reactive(new Map<string, DatasetMeta>());
  const errors = reactive(new Map<string, string>());
  const tiling = reactive(new Set<string>());
  const tools = ref<Tool[]>([]);

  function fail(id: string | undefined, error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    if (id) errors.set(id, message);
    inputs.report(id, message);
  }

  async function loadCollection(id: string) {
    const api = client.value;
    if (!api || collections.has(id)) return collections.get(id);
    try {
      const detail = await api.collection(id);
      collections.set(id, detail);
      for (const item of detail.datasets)
        if (!meta.has(item.id))
          meta.set(item.id, {
            id: item.id,
            collectionId: id,
            title: item.title,
            standard: item.standard,
            nature: item.nature,
          });
      return detail;
    } catch (error) {
      fail(id, error);
    }
  }

  async function loadDataset(id: string) {
    const api = client.value;
    if (!api || datasets.has(id)) return datasets.get(id);
    try {
      const detail = await api.dataset(id);
      meta.set(id, {
        id,
        collectionId: detail.collectionId,
        title: { en: localizedTitle(detail.detail, 'en') ?? id },
        standard: detail.standard,
        nature: detail.nature,
      });
      await loadCollection(detail.collectionId);
      datasets.set(id, detail);
      return detail;
    } catch (error) {
      fail(id, error);
    }
  }

  watch(
    client,
    (api) => {
      collections.clear();
      datasets.clear();
      meta.clear();
      errors.clear();
      tools.value = [];
      api?.tools().then(
        (items) => (tools.value = items),
        (error) => fail(undefined, error)
      );
    },
    { immediate: true }
  );

  watch(
    [client, inputs.collections, inputs.datasets],
    () => {
      inputs.collections.value.forEach((id) => void loadCollection(id));
      inputs.datasets.value.forEach((id) => void loadDataset(id));
    },
    { immediate: true }
  );

  const sources = computed<SourceSpec[]>(() => {
    const raw = inputs.raw.value;
    if (
      raw &&
      !inputs.collections.value.length &&
      !inputs.datasets.value.length
    )
      return [{ id: 'tiles', preview: raw }];
    const wholeCollections = new Set(inputs.collections.value);
    const list: SourceSpec[] = [];
    for (const id of wholeCollections) {
      const preview = collections.get(id)?.preview;
      if (preview)
        list.push({ id: `collection:${id}`, collectionId: id, preview });
    }
    for (const id of new Set(inputs.datasets.value)) {
      const detail = datasets.get(id);
      const preview = detail?.enhancement?.preview;
      if (detail && preview && !wholeCollections.has(detail.collectionId))
        list.push({
          id,
          datasetId: id,
          collectionId: detail.collectionId,
          preview,
        });
    }
    return list;
  });

  function collectionTitle(collectionId: string | undefined) {
    if (!collectionId) return undefined;
    return localizedTitle(
      collections.get(collectionId)?.detail,
      inputs.language.value
    );
  }

  function datasetTitle(id: string | undefined) {
    if (!id) return undefined;
    return localized(meta.get(id)?.title, inputs.language.value) ?? id;
  }

  function look(source: SourceSpec) {
    const owner = source.collectionId ?? source.id;
    return {
      collectionId: owner,
      color: collectionColor(owner),
      letter: source.collectionId
        ? collectionLetter(
            localizedTitle(
              collections.get(source.collectionId)?.detail,
              'en'
            ) ?? source.collectionId
          )
        : '•',
    };
  }

  function datasetFor(source: SourceSpec, key: string | undefined) {
    const id = firstKey(key) ?? source.datasetId;
    return id ? meta.get(id) : undefined;
  }

  return {
    sources,
    tools,
    tiling,
    errors,
    meta,
    collections,
    look,
    collectionTitle,
    datasetTitle,
    datasetFor,
    loadCollection,
    loadDataset,
  };
}
