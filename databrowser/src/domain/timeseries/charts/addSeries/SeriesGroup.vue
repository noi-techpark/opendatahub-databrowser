<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The loaded stations of one station type for one data type: a tri-state
header that selects the group, and the rows, collapsible. The stale rows wait
behind a button, and rows are mounted a hundred at a time, so a group of
thousands stays quick to tick -->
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
    <div v-if="open" :id="listId">
      <ul>
        <GroupSeriesRow
          v-for="item in fresh.slice(0, freshLimit)"
          :key="item.key"
          :series="item"
          :checked="selected.has(item.key)"
          :shown="isShown(item)"
          @toggle="emit('select', [item], $event)"
        />
      </ul>
      <GroupMoreButton
        v-if="fresh.length > freshLimit"
        data-test="group-more-fresh"
        @click="freshLimit += ROW_STEP"
      >
        {{
          t('timeseries.charts.add.typeStations.showMore', {
            count: nextStep(fresh, freshLimit),
          })
        }}
      </GroupMoreButton>
      <GroupMoreButton
        v-if="stale.length > 0"
        :aria-expanded="staleOpen"
        :aria-controls="staleId"
        data-test="group-stale-toggle"
        @click="staleOpen = !staleOpen"
      >
        {{
          staleOpen
            ? t('timeseries.charts.add.typeStations.hideStale')
            : t('timeseries.charts.add.typeStations.showStale', {
                count: stale.length,
              })
        }}
      </GroupMoreButton>
      <template v-if="staleOpen">
        <ul :id="staleId">
          <GroupSeriesRow
            v-for="item in stale.slice(0, staleLimit)"
            :key="item.key"
            :series="item"
            :checked="selected.has(item.key)"
            :shown="isShown(item)"
            @toggle="emit('select', [item], $event)"
          />
        </ul>
        <GroupMoreButton
          v-if="stale.length > staleLimit"
          data-test="group-more-stale"
          @click="staleLimit += ROW_STEP"
        >
          {{
            t('timeseries.charts.add.typeStations.showMore', {
              count: nextStep(stale, staleLimit),
            })
          }}
        </GroupMoreButton>
      </template>
    </div>
  </fieldset>
</template>

<script setup lang="ts">
import { computed, ref, useId } from 'vue';
import { useI18n } from 'vue-i18n';
import ChevronRight from '@/components/svg/ChevronRight.vue';
import GroupCheckbox from './GroupCheckbox.vue';
import GroupMoreButton from './GroupMoreButton.vue';
import GroupSeriesRow from './GroupSeriesRow.vue';
import type { PickableSeries } from './pickableSeries';
import { groupCheck } from './selection';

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

const ROW_STEP = 100;

const listId = useId();
const staleId = useId();
const open = ref(true);
const staleOpen = ref(false);
const freshLimit = ref(ROW_STEP);
const staleLimit = ref(ROW_STEP);

const fresh = computed(() => props.series.filter((s) => !s.freshness.stale));
// The rows the next step mounts
const nextStep = (rows: readonly PickableSeries[], limit: number) =>
  Math.min(ROW_STEP, rows.length - limit);
const stale = computed(() => props.series.filter((s) => s.freshness.stale));

const check = computed(() =>
  groupCheck(
    props.selectable.map((s) => s.key),
    props.selected
  )
);

const summary = computed(() => {
  const staleCount = stale.value.length;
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
    staleCount > 0
      ? t('timeseries.charts.add.typeStations.groupStale', {
          count: staleCount,
        })
      : '',
  ]
    .filter((part) => part !== '')
    .join(' · ');
});
</script>
