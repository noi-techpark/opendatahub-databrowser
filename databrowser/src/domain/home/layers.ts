// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { LayerFilter, MapLayerSpec } from 'opendatahub-vue-design/map';
import { pickLocalized } from '../catalog/localized';
import { tileSource } from '../catalog/previewLayer';
import type {
  CatalogPreview,
  DatasetSummary,
  DistributionSummary,
} from '../catalog/types';
import { liveFeed } from '../viewers/distributionLiveFeed';
import type { LiveFeedSpec } from '../live/liveFeed';

const colorCount = 8;

export function previewKeys(tiles: string): string[] {
  try {
    return (
      new URL(tiles).searchParams.get('keys')?.split(',').filter(Boolean) ?? []
    );
  } catch {
    return [];
  }
}

export function singleTileUrl(tiles: string, key: string): string | undefined {
  const match = /^(.*\/tiles\/)layers\/(\{z\}\/\{x\}\/\{y\}\.pbf)(\?.*)?$/.exec(
    tiles
  );
  if (!match) return undefined;
  const params = new URLSearchParams((match[3] ?? '').replace(/^\?/, ''));
  if (!previewKeys(tiles).includes(key)) return undefined;
  params.delete('keys');
  const query = params.toString();
  return `${match[1]}layer/${encodeURIComponent(key)}/${match[2]}${query ? `?${query}` : ''}`;
}

const distributionTitle = (d: DistributionSummary, lang: string) =>
  pickLocalized(d.title, lang) ?? d.id;

const distributionMeta = (d: DistributionSummary) => ({
  datasetId: d.datasetId,
  distributionId: d.id,
});

function previewDistributions(
  dataset: DatasetSummary,
  preview: CatalogPreview,
  byId: Map<string, DistributionSummary>
): DistributionSummary[] {
  return previewKeys(preview.tiles)
    .map((key) => byId.get(key))
    .filter(
      (d): d is DistributionSummary =>
        d != null && d.datasetId === dataset.id && d.nature !== 'realtime'
    );
}

function mergedTiles(tiles: string, ids: string[]): string {
  const url = new URL(tiles);
  url.searchParams.set('keys', ids.join(','));
  // URL escapes the braces of the tile template, which MapLibre then no
  // longer fills in, and the commas between keys, which the catalog writes
  // plain
  return url.href
    .replaceAll('%7B', '{')
    .replaceAll('%7D', '}')
    .replaceAll('%2C', ',');
}

function datasetLayer(
  dataset: DatasetSummary,
  preview: CatalogPreview,
  members: DistributionSummary[],
  lang: string
): MapLayerSpec {
  return {
    id: dataset.id,
    title: pickLocalized(dataset.detail, lang)?.title ?? dataset.id,
    kind: dataset.id,
    children: members.map((d) => ({
      id: d.id,
      title: distributionTitle(d, lang),
      kind: d.id,
      meta: distributionMeta(d),
    })),
    source: tileSource(
      preview,
      mergedTiles(
        preview.tiles,
        members.map((d) => d.id)
      )
    ),
    meta: { datasetId: dataset.id },
  };
}

// A single layer takes the dataset's union `layers` list: the summary carries
// no list per distribution, and MapLibre ignores a source-layer a tile lacks
function singleLayers(
  preview: CatalogPreview,
  members: DistributionSummary[],
  lang: string
): MapLayerSpec[] {
  return members.flatMap((d) => {
    const url = singleTileUrl(preview.tiles, d.id);
    return url
      ? [
          {
            id: d.id,
            title: distributionTitle(d, lang),
            kind: d.id,
            source: tileSource(preview, url),
            meta: distributionMeta(d),
          },
        ]
      : [];
  });
}

function liveLayers(
  distributions: DistributionSummary[],
  lang: string
): { layers: MapLayerSpec[]; live: LiveFeedSpec[] } {
  const layers: MapLayerSpec[] = [];
  const live: LiveFeedSpec[] = [];
  for (const d of distributions) {
    const feed = liveFeed(d);
    if (!feed) continue;
    layers.push({
      id: d.id,
      title: distributionTitle(d, lang),
      kind: d.id,
      source: { type: 'live', marker: 'callout', features: [] },
      meta: distributionMeta(d),
    });
    live.push({ layerId: d.id, ...feed });
  }
  return { layers, live };
}

export function distributionLayers(
  input: { datasets?: DatasetSummary[]; distributions?: DistributionSummary[] },
  lang: string
): {
  layers: MapLayerSpec[];
  datasetLayers: MapLayerSpec[];
  live: LiveFeedSpec[];
} {
  const distributions = input.distributions ?? [];
  const byId = new Map(distributions.map((d) => [d.id, d]));
  const layers: MapLayerSpec[] = [];
  const datasetLayers: MapLayerSpec[] = [];
  for (const dataset of input.datasets ?? []) {
    const preview = dataset.preview;
    if (!preview) continue;
    const members = previewDistributions(dataset, preview, byId);
    if (!members.length) continue;
    datasetLayers.push(datasetLayer(dataset, preview, members, lang));
    layers.push(...singleLayers(preview, members, lang));
  }
  const realtime = liveLayers(distributions, lang);
  layers.push(...realtime.layers);
  return { layers, datasetLayers, live: realtime.live };
}

const initialOf = (title: string) =>
  /[\p{L}\p{N}]/u.exec(title)?.[0].toUpperCase();

export function paintLayers(layers: MapLayerSpec[]): MapLayerSpec[] {
  let next = 0;
  const paint = (layer: MapLayerSpec): MapLayerSpec => ({
    ...layer,
    color: `map-kind-${(next++ % colorCount) + 1}`,
    initial: initialOf(layer.title),
  });
  return layers.map((layer) => {
    if (!layer.children?.length) return paint(layer);
    const children = layer.children.map(paint);
    return {
      ...layer,
      color: children[0].color,
      initial: initialOf(layer.title),
      children,
    };
  });
}

/**
 * The layers of the enabled distributions, painted in their order: a
 * dataset's merged layer when all its tiled distributions are on, single
 * layers otherwise, and the first enabled live feed.
 */
export function enabledLayers(
  all: ReturnType<typeof distributionLayers>,
  enabled: ReadonlySet<string>
): { layers: MapLayerSpec[]; live?: LiveFeedSpec } {
  const byId = new Map(all.layers.map((layer) => [layer.id, layer]));
  const picked: MapLayerSpec[] = [];
  for (const dataset of all.datasetLayers) {
    const ids = dataset.children!.map((child) => child.id);
    if (ids.every((id) => enabled.has(id))) picked.push(dataset);
    else
      picked.push(
        ...ids.filter((id) => enabled.has(id)).map((id) => byId.get(id)!)
      );
  }
  const live = all.live.find((feed) => enabled.has(feed.layerId));
  if (live) picked.push(byId.get(live.layerId)!);
  return { layers: paintLayers(picked), live };
}

/**
 * The layers with the filter each takes. While anything is chosen, a tiles
 * layer whose filters are not known yet is held back rather than drawn
 * unfiltered.
 */
export function filteredLayers(
  layers: MapLayerSpec[],
  chosen: LayerFilter,
  applied: Record<string, LayerFilter>,
  pending: readonly string[]
): MapLayerSpec[] {
  const filtering = Object.keys(chosen).length > 0;
  return layers.flatMap((layer) => {
    if (layer.source?.type !== 'tiles') return [layer];
    const filter = applied[layer.id];
    if (pending.includes(layer.id) || (filtering && !filter)) return [];
    return [filter ? { ...layer, source: { ...layer.source, filter } } : layer];
  });
}
