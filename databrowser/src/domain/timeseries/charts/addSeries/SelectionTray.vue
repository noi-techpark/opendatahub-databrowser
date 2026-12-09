<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The selection, whatever tab or level shows: how many, split by unit and
where each unit goes, a list to review and remove from, the chart to add to
and Add -->
<template>
  <section
    class="shrink-0 border-t border-gray-300 bg-white shadow-[0_-2px_8px_rgba(0,0,0,0.06)]"
    :aria-label="t('timeseries.charts.add.tray.label')"
    data-test="selection-tray"
    data-tour="selection-tray"
  >
    <div
      v-if="reviewing && series.length > 0"
      :id="reviewId"
      class="scroll-panel max-h-40 border-b border-gray-250 bg-gray-50"
      data-test="tray-review"
    >
      <section v-for="share in plan" :key="share.id">
        <h4
          class="flex justify-between gap-2 border-b border-gray-250 bg-gray-100 px-4 py-1.5 text-xs font-semibold"
        >
          {{ share.unitText }} · {{ share.series.length }}
          <span class="font-normal text-gray-700">{{ share.goesTo }}</span>
        </h4>
        <ul>
          <li
            v-for="item in share.series"
            :key="item.key"
            class="flex items-center gap-2 border-b border-gray-250 py-1 pr-2 pl-4 text-sm"
            data-test="tray-item"
          >
            <span class="min-w-0 flex-1 break-words"
              ><span class="font-semibold">{{ item.info.label }}</span> ·
              {{ item.stationName }} ({{ item.info.ref.scode }})<template
                v-if="item.source"
              >
                · {{ item.source.provider }}</template
              ></span
            >
            <button
              type="button"
              class="flex size-8 shrink-0 items-center justify-center rounded-sm hover:bg-white"
              :aria-label="
                t('timeseries.charts.add.tray.remove', {
                  series: `${item.info.label}, ${item.stationName}`,
                })
              "
              data-test="tray-remove"
              @click="emit('remove', item.key)"
            >
              <IconClose class="size-5" aria-hidden="true" />
            </button>
          </li>
        </ul>
      </section>
    </div>

    <div class="flex items-center gap-2.5 px-4 pt-2">
      <template v-if="series.length > 0">
        <button
          type="button"
          class="flex items-center gap-1.5 py-0.5 font-semibold"
          :aria-expanded="reviewing"
          :aria-controls="reviewId"
          data-test="tray-toggle"
          @click="reviewing = !reviewing"
        >
          {{
            t('timeseries.charts.add.tray.selected', { count: series.length })
          }}
          <span class="sr-only"
            >, {{ t('timeseries.charts.add.tray.review') }}</span
          >
          <ChevronRight
            class="size-2.5 transition-transform"
            :class="reviewing ? 'rotate-90' : '-rotate-90'"
            aria-hidden="true"
          />
        </button>
        <span class="min-w-0 flex-1 text-xs text-gray-700"
          ><span data-test="tray-units">{{ unitsText }}</span
          ><span v-if="shownCount > 0" class="block" data-test="tray-shown">{{
            t('timeseries.charts.add.tray.alreadyShown', shownCount)
          }}</span></span
        >
        <button
          type="button"
          class="text-sm text-green-500 underline"
          data-test="tray-clear"
          @click="emit('clear')"
        >
          {{ t('timeseries.charts.add.clear') }}
        </button>
      </template>
      <p v-else class="text-xs text-gray-700" data-test="tray-empty">
        {{ t('timeseries.charts.add.tray.empty') }}
      </p>
    </div>

    <div class="flex items-stretch gap-2 px-4 pt-2 pb-3">
      <label class="sr-only" :for="targetId">{{
        t('timeseries.charts.add.tray.addTo')
      }}</label>
      <SelectCustom
        :id="targetId"
        class="min-w-0 flex-1"
        :model-value="targetValue"
        :options="targetOptions"
        :show-search-when-at-least-count-options="Infinity"
        data-test="tray-target"
        data-tour="tray-target"
        @update:model-value="setTarget(String($event))"
      />
      <ButtonCustom
        class="h-10 shrink-0 px-4"
        :size="Size.xs"
        :disabled="series.length === 0"
        data-test="tray-add"
        data-tour="tray-add"
        @click="emit('add')"
      >
        {{ t('timeseries.charts.add.tray.add', series.length) }}
      </ButtonCustom>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, useId } from 'vue';
import { useI18n } from 'vue-i18n';
import ButtonCustom from '@/components/button/ButtonCustom.vue';
import { Size } from '@/components/button/types';
import SelectCustom from '@/components/select/SelectCustom.vue';
import ChevronRight from '@/components/svg/ChevronRight.vue';
import IconClose from '@/components/svg/IconClose.vue';
import type { ChartPanel } from '../../chartsUrlState';
import type { PlacementTarget, UnitOf } from '../../placement';
import type { PickableSeries } from './pickableSeries';
import { destinationsOf, unitShares, type Destination } from './selection';

const props = defineProps<{
  series: readonly PickableSeries[];
  panels: readonly ChartPanel[];
  unitOf: UnitOf;
  target: PlacementTarget;
}>();

const emit = defineEmits<{
  remove: [key: string];
  clear: [];
  target: [PlacementTarget];
  add: [];
}>();

const { t } = useI18n();

const reviewId = useId();
const targetId = useId();
const reviewing = ref(false);

const destinations = computed(() =>
  destinationsOf(
    props.panels,
    props.series.flatMap((s) => (s.placed == null ? [] : [s.placed])),
    props.unitOf,
    props.target
  )
);

const destinationText = (d: Destination) => {
  if (d.kind === 'shown') return t('timeseries.charts.add.tray.shown');
  return d.opened
    ? t('timeseries.charts.add.tray.toNewChart', { n: d.index + 1 })
    : t('timeseries.charts.add.tray.toChart', { n: d.index + 1 });
};

const plan = computed(() =>
  unitShares(props.series).map((share) => {
    const unitText =
      share.kind === 'string'
        ? t('timeseries.charts.add.text')
        : share.unit || t('timeseries.charts.add.noUnit');
    const goesTo = [
      ...new Set(
        share.series.map((s) => {
          const d = destinations.value.get(s.key);
          return d == null ? '' : destinationText(d);
        })
      ),
    ].join(', ');
    return {
      id: share.id,
      unitText,
      goesTo,
      series: share.series,
    };
  })
);

// Series on a chart already are not added again
const shownCount = computed(
  () =>
    [...destinations.value.values()].filter((d) => d.kind === 'shown').length
);

const unitsText = computed(() => {
  const charts = [
    ...new Map(
      [...destinations.value.values()].flatMap((d) =>
        d.kind === 'chart' ? [[d.index, d] as const] : []
      )
    ).values(),
  ];
  const adding = destinations.value.size - shownCount.value;
  // Into one chart, all of them: that chart, not the units
  if (charts.length === 1 && props.target !== 'auto') {
    const [only] = charts;
    return t(
      only.opened
        ? 'timeseries.charts.add.tray.allToNewChart'
        : 'timeseries.charts.add.tray.allToChart',
      { n: only.index + 1, count: adding },
      adding
    );
  }
  const units = plan.value
    .map((p) => `${p.unitText} ${p.series.length}`)
    .join(' · ');
  return `${units} ${t('timeseries.charts.add.tray.toCharts', charts.length)}`;
});

const targetOptions = computed(() => [
  { value: 'auto', label: t('timeseries.charts.add.tray.toUnit') },
  ...props.panels.map((panel, i) => ({
    value: panel.id,
    label: t('timeseries.charts.chartN', { n: i + 1 }),
  })),
  { value: 'new', label: t('timeseries.charts.add.tray.toNew') },
]);

const targetValue = computed(() =>
  typeof props.target === 'string' ? props.target : props.target.panel
);

const setTarget = (value: string) =>
  emit(
    'target',
    value === 'auto' || value === 'new' ? value : { panel: value }
  );
</script>
