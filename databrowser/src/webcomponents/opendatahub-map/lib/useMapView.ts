// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import {
  AttributionControl,
  Map as MapLibre,
  type MapGeoJSONFeature,
  type MapMouseEvent,
} from 'maplibre-gl';
import { onBeforeUnmount, ref, shallowRef, watch, type Ref } from 'vue';
import {
  activeFilter,
  geometryLayers,
  layerIdsOf,
  nothingActive,
  type SourceLayerIds,
} from './layers';
import {
  createPinImage,
  parsePinImageId,
  pinImageId,
  pinOffset,
  pinState,
} from './pins';
import { featureDetail, geometryKind } from './properties';
import { translate } from './i18n';
import type { FeatureDetail, GeometryKind, Language } from './types';
import {
  withClustering,
  type ClusterOptions,
  type SourceSpec,
} from './useSources';

export interface MapItem {
  key: string;
  source: SourceSpec;
  sourceLayer: string;
  kind: GeometryKind;
  tileId: string;
  lngLat?: [number, number];
  count: number;
  properties: Record<string, unknown>;
  detail: FeatureDetail;
  color: string;
  letter: string;
  collectionId: string;
}

export interface ActiveItem {
  sourceId: string;
  collectionId: string;
  kind: GeometryKind;
  tileId: string;
}

interface AddedSource {
  spec: SourceSpec;
  ids: SourceLayerIds;
  color: string;
  letter: string;
  collectionId: string;
}

export interface MapViewOptions {
  container: Ref<HTMLElement | undefined>;
  sources: Ref<SourceSpec[]>;
  look: (source: SourceSpec) => {
    collectionId: string;
    color: string;
    letter: string;
  };
  language: Ref<Language>;
  style: Ref<string>;
  center: Ref<[number, number]>;
  zoom: Ref<number>;
  clustering: Ref<ClusterOptions>;
  active: Ref<ActiveItem | undefined>;
  onPick: (item: MapItem, at?: [number, number]) => void;
  onCluster: (item: MapItem) => void;
  onTileState: (
    sourceId: string,
    state: 'loading' | 'idle' | 'error',
    message?: string
  ) => void;
  onMoved: () => void;
  onFailure: (message: string) => void;
}

type Box = [[number, number], [number, number]];

const clickBox = 5;
const minZoom = 3;
const maxZoom = 18;
const attribution = '<a href="https://www.opendatahub.com">OpenDataHub.com</a>';

type Properties = Record<string, unknown>;

function propertiesOf(feature: MapGeoJSONFeature): Properties {
  return (feature.properties ?? {}) as Properties;
}

export function useMapView(options: MapViewOptions) {
  const map = shallowRef<MapLibre>();
  const loading = ref(true);
  const failed = ref(false);
  const zoom = ref(options.zoom.value);
  const rendered = shallowRef({ point: 0, cluster: 0, line: 0, polygon: 0 });
  const added = new Map<string, AddedSource>();
  const errored = new Set<string>();
  let styleReady = false;
  let highlighted:
    { source: string; sourceLayer: string; id: string } | undefined;

  function itemFor(
    feature: MapGeoJSONFeature,
    source: AddedSource
  ): MapItem | undefined {
    const properties = propertiesOf(feature);
    const kind = geometryKind(feature.geometry.type, properties);
    const untitled = translate(options.language.value, 'untitled');
    const detail = featureDetail(properties, options.language.value, untitled);
    const tileId = String(properties.id ?? '');
    const lngLat =
      feature.geometry.type === 'Point'
        ? ((feature.geometry as GeoJSON.Point).coordinates as [number, number])
        : undefined;
    const position = lngLat?.map((value) => value.toFixed(5)).join(',') ?? '';
    const count = Number(properties.count);
    return {
      key: `${source.spec.id}:${kind}:${tileId}:${position}`,
      source: source.spec,
      sourceLayer: feature.sourceLayer ?? '',
      kind,
      tileId,
      lngLat,
      count: Number.isFinite(count) && count > 0 ? count : 1,
      properties,
      detail,
      color: source.color,
      letter: source.letter,
      collectionId: source.collectionId,
    };
  }

  function layersOf(pick: (ids: SourceLayerIds) => string[]) {
    return [...added.values()].flatMap((entry) => pick(entry.ids));
  }

  const pinLayers = () => layersOf((ids) => [...ids.actives, ...ids.points]);
  const shapeLayers = () => layersOf((ids) => ids.shapes);

  function query(layers: string[], box?: Box) {
    const target = map.value;
    if (!target || !layers.length) return [];
    return box
      ? target.queryRenderedFeatures(box, { layers })
      : target.queryRenderedFeatures({ layers });
  }

  function itemsOf(features: MapGeoJSONFeature[]) {
    const items: MapItem[] = [];
    for (const feature of features) {
      const source = added.get(feature.source);
      const item = source && itemFor(feature, source);
      if (item) items.push(item);
    }
    return items;
  }

  // Pins of the other collections turn grey, the active collection goes on top, the active pin above all.
  function refreshLooks() {
    const target = map.value;
    if (!target || !styleReady) return;
    const active = options.active.value;
    for (const entry of added.values()) {
      const state = pinState(active?.collectionId, entry.collectionId);
      for (const id of entry.ids.points)
        target.setLayoutProperty(
          id,
          'icon-image',
          pinImageId({ color: entry.color, letter: entry.letter, state })
        );
      const isPin = active?.kind === 'point' || active?.kind === 'cluster';
      const wanted =
        active && isPin && active.sourceId === entry.spec.id
          ? active.tileId
          : nothingActive;
      for (const id of entry.ids.actives)
        target.setFilter(id, activeFilter(wanted));
    }
    if (active)
      for (const entry of added.values())
        if (entry.collectionId === active.collectionId)
          for (const id of entry.ids.points) target.moveLayer(id);
    for (const entry of added.values())
      for (const id of entry.ids.actives) target.moveLayer(id);
  }

  function paint() {
    const target = map.value;
    if (!target) return;
    zoom.value = target.getZoom();
    const counts = { point: 0, cluster: 0, line: 0, polygon: 0 };
    const seen = new Set<string>();
    for (const item of itemsOf(query(pinLayers()))) {
      if (!item.lngLat || seen.has(item.key)) continue;
      seen.add(item.key);
      counts[item.kind] += 1;
    }
    const shapes = new Set<string>();
    for (const item of itemsOf(query(shapeLayers()))) {
      const key = `${item.source.id}:${item.tileId}`;
      if (shapes.has(key)) continue;
      shapes.add(key);
      counts[item.kind] += 1;
    }
    rendered.value = counts;
  }

  function addSource(target: MapLibre, spec: SourceSpec) {
    const { preview } = spec;
    target.addSource(spec.id, {
      type: 'vector',
      tiles: [withClustering(preview.tiles, options.clustering.value)],
      minzoom: preview.minzoom,
      maxzoom: preview.maxzoom,
      promoteId: 'id',
    });
    const ids: SourceLayerIds = { points: [], actives: [], shapes: [] };
    const look = options.look(spec);
    for (const name of preview.layers) {
      const layers = geometryLayers(spec.id, name, look.color, look.letter);
      for (const layer of layers) target.addLayer(layer);
      layerIdsOf(layers, ids);
    }
    added.set(spec.id, { spec, ids, ...look });
  }

  function removeSource(target: MapLibre, id: string) {
    const entry = added.get(id);
    if (!entry) return;
    for (const layer of [
      ...entry.ids.points,
      ...entry.ids.actives,
      ...entry.ids.shapes,
    ])
      if (target.getLayer(layer)) target.removeLayer(layer);
    if (target.getSource(id)) target.removeSource(id);
    added.delete(id);
    errored.delete(id);
    options.onTileState(id, 'idle');
  }

  function sync() {
    const target = map.value;
    if (!target || !styleReady) return;
    const wanted = new Map(options.sources.value.map((s) => [s.id, s]));
    for (const [id, entry] of added)
      if (
        wanted.get(id)?.preview !== entry.spec.preview ||
        wanted.get(id)?.collectionId !== entry.spec.collectionId
      )
        removeSource(target, id);
    for (const spec of wanted.values())
      if (!added.has(spec.id)) addSource(target, spec);
    refreshLooks();
  }

  function pinsAt(event: MapMouseEvent) {
    const { x, y } = event.point;
    return itemsOf(
      query(pinLayers(), [
        [x, y],
        [x, y],
      ])
    );
  }

  function shapesAt(event: MapMouseEvent) {
    const { x, y } = event.point;
    return itemsOf(
      query(shapeLayers(), [
        [x - clickBox, y - clickBox],
        [x + clickBox, y + clickBox],
      ])
    );
  }

  function click(event: MapMouseEvent) {
    const target = map.value;
    if (!target || event.originalEvent.target !== target.getCanvas()) return;
    const pin = pinsAt(event)[0];
    if (pin) {
      if (pin.kind === 'cluster') options.onCluster(pin);
      else options.onPick(pin, pin.lngLat);
      return;
    }
    const shape = shapesAt(event)[0];
    if (shape) options.onPick(shape, [event.lngLat.lng, event.lngLat.lat]);
  }

  function hover(event: MapMouseEvent) {
    const target = map.value;
    if (!target) return;
    const over = pinsAt(event).length || shapesAt(event).length;
    target.getCanvas().style.cursor = over ? 'pointer' : '';
  }

  function tileEvent(event: object, state: 'loading' | 'idle') {
    const { sourceId } = event as { sourceId?: string };
    if (sourceId && added.has(sourceId)) options.onTileState(sourceId, state);
  }

  function create(container: HTMLElement) {
    try {
      const target = new MapLibre({
        container,
        style: options.style.value,
        center: options.center.value,
        zoom: options.zoom.value,
        minZoom,
        maxZoom,
        attributionControl: false,
      });
      target.addControl(
        new AttributionControl({ customAttribution: attribution }),
        'bottom-right'
      );
      target.setMissingStyleImageResolver((id) => {
        const spec = parsePinImageId(id);
        const image = spec && createPinImage(spec);
        if (image && !target.hasImage(id))
          target.addImage(id, image, { pixelRatio: 2 });
      });
      target.on('style.load', () => {
        styleReady = true;
        added.clear();
        loading.value = false;
        sync();
      });
      target.on('idle', paint);
      target.on('zoomend', () => (zoom.value = target.getZoom()));
      target.on('moveend', () => options.onMoved());
      target.on('click', click);
      target.on('mousemove', hover);
      target.on('dataloading', (event) => tileEvent(event, 'loading'));
      target.on('sourcedata', (event) => {
        if ('isSourceLoaded' in event && event.isSourceLoaded)
          tileEvent(event, 'idle');
      });
      target.on('error', (event) => {
        loading.value = false;
        const sourceId = (event as { sourceId?: string }).sourceId;
        const message = event.error?.message ?? 'map error';
        if (sourceId && added.has(sourceId)) {
          if (errored.has(sourceId)) return;
          errored.add(sourceId);
          options.onTileState(sourceId, 'error', message);
        } else if (!sourceId) {
          options.onFailure(message);
        }
      });
      map.value = target;
    } catch (error) {
      loading.value = false;
      failed.value = true;
      options.onFailure(error instanceof Error ? error.message : String(error));
    }
  }

  watch(
    options.container,
    (container) => {
      if (container && !map.value) create(container);
    },
    { immediate: true, flush: 'post' }
  );

  watch(options.sources, sync);
  watch(options.clustering, () => {
    const target = map.value;
    if (!target) return;
    for (const id of [...added.keys()]) removeSource(target, id);
    sync();
  });
  watch(options.style, (style) => {
    styleReady = false;
    map.value?.setStyle(style, { diff: false });
  });
  watch(options.active, refreshLooks);

  function setHighlight(item: MapItem | undefined) {
    const target = map.value;
    if (!target) return;
    if (highlighted) {
      try {
        target.setFeatureState(highlighted, { selected: false });
      } catch {
        // The source may be gone with a style reload.
      }
      highlighted = undefined;
    }
    if (!item || (item.kind !== 'line' && item.kind !== 'polygon')) return;
    highlighted = {
      source: item.source.id,
      sourceLayer: item.sourceLayer,
      id: item.tileId,
    };
    target.setFeatureState(highlighted, { selected: true });
  }

  function find(match: (item: MapItem) => boolean) {
    return itemsOf(query([...pinLayers(), ...shapeLayers()])).find(match);
  }

  // Screen positions of the rendered pins, for hosts that test or script the map.
  function pinsInView() {
    const target = map.value;
    if (!target) return [];
    const seen = new Set<string>();
    return itemsOf(query(pinLayers())).flatMap((item) => {
      if (!item.lngLat || seen.has(item.key)) return [];
      seen.add(item.key);
      const point = target.project(item.lngLat);
      return [
        {
          kind: item.kind,
          count: item.count,
          title: item.detail.title,
          x: Math.round(point.x),
          y: Math.round(point.y + pinOffset[1]),
        },
      ];
    });
  }

  function easeTo(lngLat: [number, number], by = 2) {
    const target = map.value;
    if (!target) return;
    target.easeTo({
      center: lngLat,
      zoom: Math.min(target.getZoom() + by, maxZoom),
    });
  }

  function fitBounds(bbox: number[], maxZoomOnFit = 15) {
    const [west, south, east, north] = bbox as [number, number, number, number];
    map.value?.fitBounds(
      [
        [west, south],
        [east, north],
      ],
      { padding: 32, maxZoom: maxZoomOnFit, duration: 0 }
    );
  }

  function setView(center: [number, number], zoomLevel: number) {
    map.value?.jumpTo({ center, zoom: zoomLevel });
  }

  function viewState() {
    const target = map.value;
    if (!target) return undefined;
    const center = target.getCenter();
    return {
      center: [
        Number(center.lng.toFixed(5)),
        Number(center.lat.toFixed(5)),
      ] as [number, number],
      zoom: Number(target.getZoom().toFixed(2)),
    };
  }

  onBeforeUnmount(() => {
    map.value?.remove();
    map.value = undefined;
  });

  return {
    map,
    loading,
    failed,
    zoom,
    rendered,
    setHighlight,
    find,
    pinsInView,
    easeTo,
    fitBounds,
    viewState,
    setView,
    focusCanvas: () => map.value?.getCanvas().focus(),
    refreshLooks,
    paint,
  };
}
