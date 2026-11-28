<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <aside
    ref="panel"
    role="dialog"
    :aria-labelledby="titleId"
    tabindex="-1"
    class="fixed inset-0 z-30 flex flex-col bg-white outline-none md:sticky md:top-0 md:z-auto md:max-h-screen md:w-96 md:shrink-0 md:self-start md:border-l md:border-gray-300"
    data-test="charts-picker"
    @keydown.esc="emit('close')"
  >
    <header class="flex items-center gap-2 bg-gray-50 px-4 py-3">
      <h2 :id="titleId" class="font-semibold">
        {{ t('timeseries.charts.picker.title') }}
      </h2>
      <button
        type="button"
        class="ml-auto rounded-sm p-1 hover:bg-gray-100"
        :aria-label="t('timeseries.charts.picker.close')"
        data-test="charts-picker-close"
        @click="emit('close')"
      >
        <IconClose class="size-5" />
      </button>
    </header>

    <div class="flex flex-col gap-3 border-b border-gray-300 p-4 text-sm">
      <label class="flex flex-col gap-1">
        <span class="font-semibold">{{
          t('timeseries.charts.picker.distribution')
        }}</span>
        <select
          class="rounded-sm border-gray-400 text-sm"
          :value="distribution?.id"
          data-test="charts-picker-distribution"
          @change="
            update({
              distribution: ($event.target as HTMLSelectElement).value,
            })
          "
        >
          <option v-for="d in distributions" :key="d.id" :value="d.id">
            {{ d.title }}
          </option>
        </select>
      </label>
      <label class="flex flex-col gap-1">
        <span class="font-semibold">{{
          t('timeseries.charts.picker.addTo')
        }}</span>
        <select
          class="rounded-sm border-gray-400 text-sm"
          :value="targetValue"
          data-test="charts-picker-target"
          @change="setTarget(($event.target as HTMLSelectElement).value)"
        >
          <option value="auto">
            {{ t('timeseries.charts.picker.toUnit') }}
          </option>
          <option v-for="(p, i) in panels" :key="p.id" :value="p.id">
            {{ t('timeseries.charts.chartN', { n: i + 1 }) }}
          </option>
          <option value="new">{{ t('timeseries.charts.picker.toNew') }}</option>
        </select>
      </label>
      <form class="flex gap-2" role="search" @submit.prevent="search">
        <input
          v-model="text"
          type="search"
          class="min-w-0 flex-1 rounded-sm border-gray-400 text-sm"
          :placeholder="t('timeseries.charts.picker.search')"
          :aria-label="t('timeseries.charts.picker.search')"
          data-test="charts-picker-search"
        />
        <ButtonCustom :size="Size.xs" class="px-3" type="submit">
          {{ t('timeseries.charts.picker.searchButton') }}
        </ButtonCustom>
      </form>
      <CheckboxCustom
        :model-value="picker.activeOnly"
        :label="t('timeseries.charts.picker.activeOnly')"
        @update:model-value="update({ activeOnly: $event })"
      />
    </div>

    <div class="flex-1 overflow-y-auto" :aria-busy="isFetching">
      <p
        v-if="error != null"
        role="alert"
        class="m-4 bg-hint-error-secondary px-3 py-2 text-sm text-hint-error"
      >
        {{ t(`timeseries.errors.${errorReason(error)}`) }}
      </p>
      <p
        v-else-if="items.length === 0"
        class="p-4 text-sm text-gray-700"
        data-test="charts-picker-empty"
      >
        {{
          isFetching
            ? t('timeseries.charts.picker.loading')
            : t('timeseries.charts.picker.none')
        }}
      </p>
      <ul v-else class="divide-y divide-gray-200">
        <li
          v-for="item in items"
          :key="item.info.key"
          class="flex items-start gap-3 py-2 pr-4"
          :class="item.info.ref.leaf ? 'pl-10' : 'pl-4'"
          data-test="charts-picker-item"
        >
          <CheckboxCustom
            v-if="item.placed != null"
            :model-value="item.shown || ticked.has(item.info.key)"
            :disabled="item.shown"
            :aria-label="
              t('timeseries.charts.picker.select', {
                series: item.info.label,
                station: item.info.stationName ?? item.info.ref.scode,
              })
            "
            class="mt-0.5"
            @update:model-value="tick(item.info.key, $event)"
          />
          <span v-else class="w-5 shrink-0"></span>
          <div class="min-w-0 flex-1 text-sm leading-snug">
            <p class="flex flex-wrap items-center gap-2">
              <span class="font-semibold">{{
                item.info.ref.leaf ?? item.info.dataType
              }}</span>
              <TagCustom
                v-if="item.shown"
                :text="t('timeseries.charts.picker.shown')"
                type="green"
                size="xs"
              />
              <TagCustom
                v-if="item.info.forecast"
                :text="t('timeseries.charts.forecast')"
                type="blue"
                size="xs"
              />
            </p>
            <p v-if="!item.info.ref.leaf" class="truncate">
              {{ item.info.stationName ?? item.info.ref.scode }}
            </p>
            <p class="text-xs text-gray-700">
              <template v-if="!item.info.ref.leaf"
                >{{ item.info.ref.scode }} ·
              </template>
              {{
                t('timeseries.charts.every', {
                  period: periodText(item.info.ref.mperiod),
                })
              }}
            </p>
          </div>
          <SeriesValue
            :value="item.info.value"
            :kind="item.info.kind"
            :unit="item.info.unit"
            with-unit
            class="shrink-0 text-right text-sm"
          />
        </li>
      </ul>
      <div v-if="hasMore || offset > 0" class="flex justify-end gap-2 p-3">
        <ButtonCustom
          :variant="Variant.ghost"
          :size="Size.xs"
          :disabled="offset === 0"
          @click="update({ offset: Math.max(0, offset - PAGE) })"
        >
          {{ t('datasets.listView.previousPage') }}
        </ButtonCustom>
        <ButtonCustom
          :variant="Variant.ghost"
          :size="Size.xs"
          :disabled="!hasMore"
          data-test="charts-picker-next"
          @click="update({ offset: offset + PAGE })"
        >
          {{ t('datasets.listView.nextPage') }}
        </ButtonCustom>
      </div>
    </div>

    <footer
      class="flex items-center gap-3 border-t border-gray-300 bg-white px-4 py-3"
    >
      <span class="text-sm">{{
        t('timeseries.charts.picker.selected', { count: ticked.size })
      }}</span>
      <ButtonCustom
        class="ml-auto px-4"
        :size="Size.xs"
        :disabled="ticked.size === 0"
        data-test="charts-picker-add"
        @click="add"
      >
        {{ t('timeseries.charts.picker.add') }}
      </ButtonCustom>
    </footer>
  </aside>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, useId, useTemplateRef, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { usePeriodText } from '../ui/usePeriodText';
import ButtonCustom from '@/components/button/ButtonCustom.vue';
import { Size, Variant } from '@/components/button/types';
import CheckboxCustom from '@/components/checkbox/CheckboxCustom.vue';
import IconClose from '@/components/svg/IconClose.vue';
import TagCustom from '@/components/tag/TagCustom.vue';
import { ChartPanel } from '../chartsUrlState';
import { PlacedSeries, PlacementTarget } from '../placement';
import { seriesInfo, SeriesInfo, toPlaced } from '../seriesInfo';
import { pickLocalized } from '../../catalog/localized';
import { chartKey, parseChartKey } from '../chartKey';
import { errorReason } from '../timeseriesErrors';
import { useLatestRows } from '../useTimeseries';
import { listLeaves } from '../valueKinds';
import SeriesValue from '../ui/SeriesValue.vue';
import { PickerState } from './pickerUrlState';
import { useSeriesDistributions } from './useSeriesDistributions';

const props = defineProps<{
  picker: PickerState;
  panels: ChartPanel[];
  // Keys on the charts already
  shown: string[];
}>();

const emit = defineEmits<{
  update: [PickerState];
  add: [series: PlacedSeries[], target: PlacementTarget];
  close: [];
}>();

const { t, locale } = useI18n();
const periodText = usePeriodText();

const PAGE = 50;

const seriesDistributions = useSeriesDistributions();
const distributions = computed(() =>
  seriesDistributions.value
    .map((d) => ({ ...d, title: pickLocalized(d.title, locale.value) ?? d.id }))
    .sort((a, b) => a.title.localeCompare(b.title))
);

// The distribution of the first series shown that names one, until one is
// chosen
const distribution = computed(() => {
  const all = distributions.value;
  const shown = props.shown
    .map((key) => parseChartKey(key)?.distribution)
    .find((id) => id != null);
  return (
    all.find((d) => d.id === props.picker.distribution) ??
    all.find((d) => d.id === shown) ??
    all[0]
  );
});

// A new distribution, search or filter starts at the first page
const update = (patch: Partial<PickerState>) =>
  emit('update', {
    ...props.picker,
    ...('offset' in patch ? {} : { offset: 0 }),
    ...patch,
  });

const targetValue = computed(() => {
  const target = props.picker.target;
  return typeof target === 'string' ? target : target.panel;
});

const setTarget = (value: string) =>
  update({
    target: value === 'auto' || value === 'new' ? value : { panel: value },
  });

const text = ref(props.picker.q ?? '');
watch(
  () => props.picker.q,
  (q) => {
    text.value = q ?? '';
  }
);
const search = () => update({ q: text.value.trim() || undefined });

const offset = computed(() => props.picker.offset);

// On a phone the picker covers the page: the focus moves into it
const titleId = useId();
const panel = useTemplateRef<HTMLElement>('panel');
onMounted(() => panel.value?.focus());

const query = computed(() =>
  distribution.value == null
    ? undefined
    : {
        scope: distribution.value.scope,
        filters: {
          q: props.picker.q,
          active: props.picker.activeOnly ? true : undefined,
        },
        offset: offset.value,
        limit: PAGE,
      }
);

const { data, error, isFetching } = useLatestRows(query);

const hasMore = computed(() => data.value?.hasMore ?? false);

interface Item {
  info: SeriesInfo;
  placed?: PlacedSeries;
  shown: boolean;
}

// A JSON series is listed with its leaves, the only parts that are drawn
const items = computed<Item[]>(() => {
  const shown = new Set(props.shown);
  const id = distribution.value?.id ?? '';
  const item = (info: SeriesInfo): Item => ({
    info,
    placed: toPlaced(info, id),
    shown: shown.has(chartKey(id, info.ref)),
  });
  return (data.value?.rows ?? []).flatMap((summary) => {
    const info = seriesInfo(summary.ref, summary);
    if (info.kind !== 'json') return [item(info)];
    const leaves = listLeaves([summary.value]).leaves.map((leaf) =>
      item(seriesInfo({ ...summary.ref, leaf: leaf.path }, summary))
    );
    return [item(info), ...leaves];
  });
});

const ticked = ref(new Map<string, PlacedSeries>());

const tick = (key: string, on: boolean) => {
  const next = new Map(ticked.value);
  const placed = items.value.find((i) => i.info.key === key)?.placed;
  if (on && placed != null) next.set(key, placed);
  else next.delete(key);
  ticked.value = next;
};

const add = () => {
  emit('add', [...ticked.value.values()], props.picker.target);
  ticked.value = new Map();
};
</script>
