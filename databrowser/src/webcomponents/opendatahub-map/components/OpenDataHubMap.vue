<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <div
    ref="rootEl"
    class="@container relative h-full w-full"
    part="root"
    :lang="language"
    :data-points="mapView.rendered.value.point"
    :data-clusters="mapView.rendered.value.cluster"
    :data-lines="mapView.rendered.value.line"
    :data-polygons="mapView.rendered.value.polygon"
    @keydown.esc="selection && close()"
  >
    <component :is="'style'">{{ styles }}</component>
    <div
      v-if="mapView.loading.value"
      class="absolute inset-0 z-10 flex items-center justify-center transition-all"
      role="status"
    >
      <MapIcon name="cycle" class="animate-spin text-dialog" />
      <span class="sr-only">{{ t('loading') }}</span>
    </div>
    <div
      ref="container"
      class="h-full w-full"
      role="region"
      :aria-label="t('map')"
    ></div>
    <div
      v-if="detailMode === 'panel' && view"
      class="absolute bottom-0 z-30 h-4/5 w-full max-w-160 overflow-x-hidden overflow-y-auto p-2 @xl:top-0 @xl:bottom-auto @xl:w-1/3 @xl:min-w-100"
    >
      <RecordDetail
        :view="view"
        :language="language"
        @close="close"
        @back="back"
        @zoom="zoomToSelection"
        @member="openMember"
        @action="navigate"
      />
    </div>
    <p
      v-if="tooFar"
      class="absolute bottom-8 left-1/2 z-20 -translate-x-1/2 rounded-sm bg-white px-3 py-1 text-sm shadow-lg"
      role="status"
    >
      {{ t('zoomInToSee') }}
    </p>
    <p
      v-if="notice"
      class="absolute top-2 left-1/2 z-20 -translate-x-1/2 rounded-sm bg-white px-3 py-1 text-sm shadow-lg"
      role="status"
    >
      {{ notice }}
    </p>
  </div>
</template>

<script setup lang="ts">
import maplibreCss from 'maplibre-gl/dist/maplibre-gl.css?inline';
import { computed, nextTick, ref, shallowRef, watch } from 'vue';
import { bboxParameter, clusterExtent } from '../lib/area';
import type { DetailAction, DetailView } from '../lib/detail';
import { formatCount, translate, type MessageKey } from '../lib/i18n';
import {
  defaultCenter,
  defaultZoom,
  formatRecord,
  parseCenter,
  parseLanguage,
  parseList,
  parseNumber,
  parseRecord,
  parseZoom,
  trimUrl,
} from '../lib/options';
import { clusterMembers, featureDetail, firstKey } from '../lib/properties';
import { areaActions, tableActions, toolActions } from '../lib/tools';
import { useMapView, type ActiveItem, type MapItem } from '../lib/useMapView';
import { oldClustering, useSources, type RawTiles } from '../lib/useSources';
import styleCss from '../style.css?inline';
import RecordDetail from './detail/RecordDetail.vue';
import MapIcon from './MapIcon.vue';

const defaultStyle = 'https://tiles.openfreemap.org/styles/positron';

defineOptions({ inheritAttrs: false });

const props = defineProps({
  catalogUrl: { type: null, default: '' },
  catalogSite: { type: null, default: '' },
  datasetId: { type: null, default: '' },
  datasets: { type: null, default: '' },
  distribution: { type: null, default: '' },
  distributions: { type: null, default: '' },
  selected: { type: null, default: '' },
  tiles: { type: null, default: '' },
  layers: { type: null, default: '' },
  minzoom: { type: null, default: '' },
  maxzoom: { type: null, default: '' },
  language: { type: null, default: 'en' },
  styleLight: { type: null, default: '' },
  center: { type: null, default: '' },
  zoom: { type: null, default: '' },
  record: { type: null, default: '' },
  tools: { type: null, default: '' },
  detail: { type: null, default: 'panel' },
  clusterRadius: { type: null, default: '' },
  clusterMaxZoom: { type: null, default: '' },
});

interface Selection {
  item: MapItem;
  cluster?: MapItem;
  at?: [number, number];
}

const styles = `${maplibreCss}\n${styleCss}`;

const rootEl = ref<HTMLElement>();
const container = ref<HTMLElement>();
const notice = ref('');
const selection = shallowRef<Selection>();

const language = computed(() => parseLanguage(props.language));
const t = (key: MessageKey, values: Record<string, string | number> = {}) =>
  translate(language.value, key, values);
const detailMode = computed(() =>
  String(props.detail ?? '').trim() === 'none' ? 'none' : 'panel'
);

const wholeDatasets = computed(() =>
  [props.datasetId, props.datasets].flatMap((value) => parseList(value))
);
const pickedDistributions = computed(() =>
  [props.distribution, props.distributions, props.selected].flatMap((value) =>
    parseList(value)
  )
);

const raw = computed<RawTiles | undefined>(() => {
  const tiles = String(props.tiles ?? '').trim();
  if (!tiles) return undefined;
  const layers = parseList(props.layers);
  return {
    tiles,
    layers: layers.length ? layers : ['points', 'tracks', 'areas'],
    minzoom: parseNumber(props.minzoom) ?? 0,
    maxzoom: parseNumber(props.maxzoom) ?? 16,
  };
});

function emitEvent(name: string, detail: object, cancelable = false) {
  const event = new CustomEvent(`opendatahub-map:${name}`, {
    detail,
    bubbles: true,
    composed: true,
    cancelable,
  });
  rootEl.value?.dispatchEvent(event);
  return !event.defaultPrevented;
}

function report(id: string | undefined, message: string) {
  emitEvent('error', { distributionId: id, message });
  notice.value = t('catalogError', { message });
}

const catalog = useSources({
  catalogUrl: computed(() => trimUrl(props.catalogUrl)),
  datasets: wholeDatasets,
  distributions: pickedDistributions,
  raw,
  language,
  report,
});

const allowedTools = computed(() => parseList(props.tools));

const clustering = computed(() => ({
  radius: parseNumber(props.clusterRadius) ?? oldClustering.radius,
  maxZoom: parseNumber(props.clusterMaxZoom) ?? oldClustering.maxZoom,
}));

const distributionIdOf = (item: MapItem) =>
  firstKey(item.detail.key) ?? item.source.distributionId;

const active = computed<ActiveItem | undefined>(() => {
  const current = selection.value;
  if (!current) return undefined;
  const base = current.cluster ?? current.item;
  return {
    sourceId: base.source.id,
    datasetId: base.datasetId,
    kind: base.kind,
    tileId: base.tileId,
  };
});

const mapView = useMapView({
  container,
  sources: catalog.sources,
  look: catalog.look,
  language,
  style: computed(() => String(props.styleLight || defaultStyle)),
  center: computed(() => parseCenter(props.center) ?? defaultCenter),
  zoom: computed(() => parseZoom(props.zoom) ?? defaultZoom),
  clustering,
  active,
  onPick: (item, at) => pick(item, at),
  onCluster: (item) => openCluster(item),
  onTileState: (sourceId, state, message) => {
    if (state === 'loading') catalog.tiling.add(sourceId);
    else catalog.tiling.delete(sourceId);
    if (state === 'error' && message) {
      catalog.errors.set(sourceId, message);
      emitEvent('error', { distributionId: sourceId, message });
      notice.value = t('tileError');
    }
    if (state === 'idle') catalog.errors.delete(sourceId);
  },
  onMoved: () => emitState(),
  onFailure: (message) => {
    emitEvent('error', { message });
    notice.value = mapView.failed.value ? t('webgl') : t('tileError');
  },
});

const tooFar = computed(
  () =>
    catalog.sources.value.length > 0 &&
    mapView.zoom.value <
      Math.min(...catalog.sources.value.map((source) => source.preview.minzoom))
);

const currentRecord = computed(() => {
  const current = selection.value;
  if (!current || current.item.kind === 'cluster') return undefined;
  const distributionId = distributionIdOf(current.item);
  return distributionId && current.item.detail.id
    ? { distributionId, recordId: current.item.detail.id }
    : undefined;
});

function selectedDistributions() {
  return catalog.sources.value.flatMap((source) => {
    if (source.distributionId) return [source.distributionId];
    const detail = source.datasetId
      ? catalog.datasets.get(source.datasetId)
      : undefined;
    return (detail?.distributions ?? [])
      .filter((item) => item.nature !== 'realtime')
      .map((item) => item.id);
  });
}

function emitState() {
  const view = mapView.viewState();
  if (!view) return;
  emitEvent('state', {
    ...view,
    selected: selectedDistributions(),
    record: formatRecord(currentRecord.value),
  });
}

function pick(item: MapItem, at?: [number, number]) {
  selection.value = { item, at: item.lngLat ?? at };
  emitFeature(item);
  emitState();
}

function memberItems(item: MapItem) {
  return clusterMembers(item.properties, language.value, t('untitled'));
}

function openCluster(item: MapItem) {
  selection.value = { item, at: item.lngLat };
  emitEvent('cluster', {
    distributionId: distributionIdOf(item),
    count: item.count,
    members: memberItems(item).map((member) => ({
      id: member.id,
      title: member.title,
    })),
  });
  emitState();
}

function emitFeature(item: MapItem) {
  emitEvent('feature', {
    datasetId:
      catalog.distributionFor(item.source, item.detail.key)?.datasetId ??
      item.source.datasetId,
    distributionId: distributionIdOf(item),
    recordId: item.detail.id,
    title: item.detail.title,
    href: item.detail.href,
  });
}

function openMember(index: number) {
  const current = selection.value;
  const member = current && memberItems(current.item)[index];
  if (!current || !member) return;
  const item: MapItem = {
    ...current.item,
    key: `${current.item.key}:${member.id}`,
    kind: 'point',
    tileId: member.id,
    count: 1,
    detail: member.detail,
    properties: member.properties,
    lngLat: undefined,
  };
  selection.value = { item, cluster: current.item, at: current.at };
  emitFeature(item);
  emitState();
}

function back() {
  const current = selection.value;
  if (!current?.cluster) return;
  selection.value = { item: current.cluster, at: current.at };
  emitState();
}

function close() {
  selection.value = undefined;
  emitState();
  mapView.focusCanvas();
}

function zoomToSelection() {
  const at = selection.value?.at;
  if (at) mapView.easeTo(at, 2);
}

function navigate(action: DetailAction) {
  const proceed = emitEvent(
    'navigate',
    {
      kind: action.kind,
      toolId: action.toolId,
      url: action.url,
      bbox: action.bbox,
    },
    true
  );
  if (proceed) window.open(action.url, '_blank', 'noopener');
}

function datasetActionsOf(
  meta: NonNullable<ReturnType<typeof catalog.distributionFor>>
) {
  const actions: DetailAction[] = [];
  const site = trimUrl(props.catalogSite);
  if (site)
    actions.push({
      kind: 'catalog',
      label: t('toDatasetDetail'),
      url: `${site}/datasets/${encodeURIComponent(meta.datasetId)}`,
    });
  const tables = tableActions(
    catalog.tools.value,
    allowedTools.value,
    meta,
    language.value,
    (tool) => tool
  );
  for (const action of tables)
    actions.push({
      ...action,
      kind: 'table',
      label:
        tables.length > 1
          ? t('toTableViewIn', { tool: action.label })
          : t('toTableView'),
    });
  return actions;
}

function featureView(current: Selection): DetailView {
  const { item } = current;
  const meta = catalog.distributionFor(item.source, item.detail.key);
  const detail = featureDetail(item.properties, language.value, t('untitled'));
  const recordActions: DetailAction[] = [];
  if (meta)
    for (const action of toolActions(
      catalog.tools.value,
      allowedTools.value,
      meta,
      detail.id,
      language.value,
      (tool) => tool
    ))
      recordActions.push({ ...action, kind: 'tool' });
  if (detail.href)
    recordActions.push({
      kind: 'api',
      label: t('openApi'),
      url: detail.href,
    });
  return {
    mode: 'feature',
    dataset: { title: '', color: item.color, letter: item.letter },
    title: detail.title,
    titleLang: detail.titleLang,
    id: detail.id,
    count: 1,
    rows: detail.rows,
    members: [],
    canGoBack: Boolean(current.cluster),
    canZoom: Boolean(current.at),
    recordActions,
    datasetActions: meta ? datasetActionsOf(meta) : [],
    areaActions: [],
  };
}

function clusterView(current: Selection): DetailView {
  const { item } = current;
  const meta = catalog.distributionFor(item.source, item.detail.key);
  const name =
    catalog.datasetTitle(meta?.datasetId ?? item.source.datasetId) ?? '';
  const area: DetailAction[] = [];
  if (meta && item.lngLat) {
    const bbox = bboxParameter(
      clusterExtent(
        item.lngLat,
        mapView.zoom.value,
        item.source.preview,
        clustering.value
      )
    );
    const tools = areaActions(
      catalog.tools.value,
      allowedTools.value,
      meta,
      bbox,
      language.value,
      (tool) => tool
    );
    for (const action of tools)
      area.push({
        ...action,
        kind: 'area',
        bbox,
        label:
          tools.length > 1
            ? t('clusterToTableIn', { tool: action.label })
            : t('clusterToTable'),
      });
  }
  return {
    mode: 'cluster',
    dataset: { title: name, color: item.color, letter: item.letter },
    title: t('clusterHeader', {
      name,
      count: formatCount(language.value, item.count),
    }),
    count: item.count,
    rows: [],
    members: memberItems(item).map((member) => ({
      title: member.title,
      titleLang: member.titleLang,
    })),
    canGoBack: false,
    canZoom: Boolean(current.at),
    recordActions: [],
    datasetActions: [],
    areaActions: area,
  };
}

const view = computed<DetailView | undefined>(() => {
  const current = selection.value;
  if (!current) return undefined;
  return current.item.kind === 'cluster'
    ? clusterView(current)
    : featureView(current);
});

watch(selection, (current) => {
  const shape = current?.cluster ? undefined : current?.item;
  mapView.setHighlight(shape);
});

// Restoring: select the record once it is rendered in view; otherwise report it.
let restored: string | undefined;
function restore() {
  const wanted = parseRecord(props.record);
  if (!wanted) return;
  const key = formatRecord(wanted);
  if (restored === key || !catalog.sources.value.length) return;
  if (catalog.tiling.size > 0) return;
  restored = key;
  const item = mapView.find(
    (candidate) =>
      candidate.kind !== 'cluster' &&
      candidate.detail.id === wanted.recordId &&
      distributionIdOf(candidate) === wanted.distributionId
  );
  if (item) pick(item);
  else
    emitEvent('error', {
      distributionId: wanted.distributionId,
      message: t('recordNotInView', { record: wanted.recordId }),
    });
}
watch(mapView.rendered, () => nextTick(restore));
watch(
  () => props.record,
  () => {
    restored = undefined;
    restore();
  }
);

watch(
  () => catalog.sources.value.map((source) => source.id).join(),
  () => emitState()
);

watch([() => props.center, () => props.zoom], () => {
  const current = mapView.viewState();
  const center = parseCenter(props.center) ?? current?.center;
  const zoom = parseZoom(props.zoom) ?? current?.zoom;
  if (!center || zoom === undefined) return;
  const differs =
    !current ||
    Math.abs(current.center[0] - center[0]) > 1e-4 ||
    Math.abs(current.center[1] - center[1]) > 1e-4 ||
    Math.abs(current.zoom - zoom) > 1e-2;
  if (differs) mapView.setView(center, zoom);
});

function select(distributionId: string, recordId: string) {
  const item = mapView.find(
    (candidate) =>
      candidate.kind !== 'cluster' &&
      candidate.detail.id === recordId &&
      distributionIdOf(candidate) === distributionId
  );
  if (item) pick(item);
  return Boolean(item);
}

defineExpose({
  select,
  clearSelection: () => selection.value && close(),
  fitTo: (bbox: number[]) => mapView.fitBounds(bbox),
  pinsInView: mapView.pinsInView,
});
</script>
