// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { computed, reactive, ref, watch, type Ref } from 'vue';
import { sharedClient } from './catalog';
import { datasetColor, datasetLetter } from './color';
import { localized, localizedTitle } from './i18n';
import { firstKey } from './properties';
import type {
  DatasetDetail,
  DistributionDetail,
  DistributionMeta,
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
  distributionId?: string;
  datasetId?: string;
  preview: Preview;
}

export interface SourceInputs {
  catalogUrl: Ref<string>;
  datasets: Ref<string[]>;
  distributions: Ref<string[]>;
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
  const datasets = reactive(new Map<string, DatasetDetail>());
  const distributions = reactive(new Map<string, DistributionDetail>());
  const meta = reactive(new Map<string, DistributionMeta>());
  const errors = reactive(new Map<string, string>());
  const tiling = reactive(new Set<string>());
  const tools = ref<Tool[]>([]);

  function fail(id: string | undefined, error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    if (id) errors.set(id, message);
    inputs.report(id, message);
  }

  async function loadDataset(id: string) {
    const api = client.value;
    if (!api || datasets.has(id)) return datasets.get(id);
    try {
      const detail = await api.dataset(id);
      datasets.set(id, detail);
      for (const item of detail.distributions)
        if (!meta.has(item.id))
          meta.set(item.id, {
            id: item.id,
            datasetId: id,
            title: item.title,
            standard: item.standard,
            nature: item.nature,
          });
      return detail;
    } catch (error) {
      fail(id, error);
    }
  }

  async function loadDistribution(id: string) {
    const api = client.value;
    if (!api || distributions.has(id)) return distributions.get(id);
    try {
      const detail = await api.distribution(id);
      meta.set(id, {
        id,
        datasetId: detail.datasetId,
        title: { en: localizedTitle(detail.detail, 'en') ?? id },
        standard: detail.standard,
        nature: detail.nature,
      });
      await loadDataset(detail.datasetId);
      distributions.set(id, detail);
      return detail;
    } catch (error) {
      fail(id, error);
    }
  }

  watch(
    client,
    (api) => {
      datasets.clear();
      distributions.clear();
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
    [client, inputs.datasets, inputs.distributions],
    () => {
      inputs.datasets.value.forEach((id) => void loadDataset(id));
      inputs.distributions.value.forEach((id) => void loadDistribution(id));
    },
    { immediate: true }
  );

  const sources = computed<SourceSpec[]>(() => {
    const raw = inputs.raw.value;
    if (
      raw &&
      !inputs.datasets.value.length &&
      !inputs.distributions.value.length
    )
      return [{ id: 'tiles', preview: raw }];
    const wholeDatasets = new Set(inputs.datasets.value);
    const list: SourceSpec[] = [];
    for (const id of wholeDatasets) {
      const preview = datasets.get(id)?.preview;
      if (preview) list.push({ id: `dataset:${id}`, datasetId: id, preview });
    }
    for (const id of new Set(inputs.distributions.value)) {
      const detail = distributions.get(id);
      const preview = detail?.enhancement?.preview;
      if (detail && preview && !wholeDatasets.has(detail.datasetId))
        list.push({
          id,
          distributionId: id,
          datasetId: detail.datasetId,
          preview,
        });
    }
    return list;
  });

  function datasetTitle(datasetId: string | undefined) {
    if (!datasetId) return undefined;
    return localizedTitle(
      datasets.get(datasetId)?.detail,
      inputs.language.value
    );
  }

  function distributionTitle(id: string | undefined) {
    if (!id) return undefined;
    return localized(meta.get(id)?.title, inputs.language.value) ?? id;
  }

  function look(source: SourceSpec) {
    const owner = source.datasetId ?? source.id;
    return {
      datasetId: owner,
      color: datasetColor(owner),
      letter: source.datasetId
        ? datasetLetter(
            localizedTitle(datasets.get(source.datasetId)?.detail, 'en') ??
              source.datasetId
          )
        : '•',
    };
  }

  function distributionFor(source: SourceSpec, key: string | undefined) {
    const id = firstKey(key) ?? source.distributionId;
    return id ? meta.get(id) : undefined;
  }

  return {
    sources,
    tools,
    tiling,
    errors,
    meta,
    datasets,
    look,
    datasetTitle,
    distributionTitle,
    distributionFor,
    loadDataset,
    loadDistribution,
  };
}
