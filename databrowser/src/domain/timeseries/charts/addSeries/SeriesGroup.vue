<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The loaded stations of one station type for one data type: a tri-state
header that selects the group, and the rows, collapsible -->
<template>
  <fieldset data-test="series-group">
    <legend class="sr-only">
      {{
        t('timeseries.charts.add.typeStations.legend', {
          stype,
          type: typeLabel,
        })
      }}
    </legend>
    <div
      class="sticky top-0 z-10 flex min-h-12 items-center gap-2.5 border-b border-gray-250 bg-gray-100 px-4"
    >
      <GroupCheckbox
        :state="check"
        :disabled="selectable.length === 0"
        :label="
          t('timeseries.charts.add.typeStations.selectGroup', {
            count: selectable.length,
            stype,
          })
        "
        @change="emit('select', selectable, $event)"
      />
      <button
        type="button"
        class="flex min-w-0 flex-1 items-center gap-1.5 py-2 text-left"
        :aria-expanded="open"
        :aria-controls="listId"
        :aria-label="
          t('timeseries.charts.add.typeStations.toggleGroup', { stype })
        "
        @click="open = !open"
      >
        <ChevronRight
          class="size-2.5 shrink-0 transition-transform"
          :class="{ 'rotate-90': open }"
          aria-hidden="true"
        />
        <span class="font-semibold" aria-hidden="true">{{ stype }}</span>
      </button>
      <span class="text-right text-xs text-gray-700" data-test="group-count">{{
        summary
      }}</span>
    </div>
    <ul v-show="open" :id="listId">
      <SeriesRow
        v-for="item in series"
        :key="item.key"
        :series="item"
        :checked="selected.has(item.key)"
        :shown="isShown(item)"
        @toggle="emit('select', [item], $event)"
      >
        <span class="font-semibold break-words">{{ item.stationName }}</span>
        <span class="text-gray-700"> ({{ item.info.ref.scode }})</span>
        <span v-if="item.info.ref.leaf" class="block text-xs">{{
          item.info.label
        }}</span>
        <span class="mt-0.5 flex flex-wrap items-center gap-1.5">
          <span v-if="item.source != null" :title="item.source.title"
            >{{ item.source.provider
            }}<span class="sr-only">, {{ item.source.title }}</span></span
          >
          <StatusMarker v-else kind="uncataloged" />
          <span class="text-xs text-gray-700">{{
            t('timeseries.charts.every', {
              period: periodText(item.info.ref.mperiod),
            })
          }}</span>
        </span>
      </SeriesRow>
    </ul>
  </fieldset>
</template>

<script setup lang="ts">
import { computed, ref, useId } from 'vue';
import { useI18n } from 'vue-i18n';
import ChevronRight from '@/components/svg/ChevronRight.vue';
import { usePeriodText } from '../../ui/usePeriodText';
import GroupCheckbox from './GroupCheckbox.vue';
import type { PickableSeries } from './pickableSeries';
import { groupCheck } from './selection';
import SeriesRow from './SeriesRow.vue';
import StatusMarker from './StatusMarker.vue';

const props = defineProps<{
  stype: string;
  typeLabel: string;
  series: readonly PickableSeries[];
  // The series of the group a tick can take
  selectable: readonly PickableSeries[];
  selected: ReadonlySet<string>;
  // Whether every page is loaded, so the counts are the group's own
  complete: boolean;
  isShown: (series: PickableSeries) => boolean;
}>();

const emit = defineEmits<{
  select: [series: readonly PickableSeries[], on: boolean];
}>();

const { t } = useI18n();
const periodText = usePeriodText();

const listId = useId();
const open = ref(true);

const check = computed(() =>
  groupCheck(
    props.selectable.map((s) => s.key),
    props.selected
  )
);

const summary = computed(() => {
  const stale = props.series.filter((s) => s.freshness.stale).length;
  const selected = props.series.filter((s) => props.selected.has(s.key)).length;
  return [
    props.complete
      ? t('timeseries.charts.add.station.series', props.series.length)
      : t('timeseries.charts.add.typeStations.groupCount', {
          count: props.series.length,
        }),
    selected > 0
      ? t('timeseries.charts.add.typeStations.groupSelected', {
          count: selected,
        })
      : '',
    stale > 0
      ? t('timeseries.charts.add.typeStations.groupStale', { count: stale })
      : '',
  ]
    .filter((part) => part !== '')
    .join(' · ');
});
</script>
