<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The loaded stations of one station type for one data type: a tri-state
header that selects the group, and the rows, collapsible. The stale rows wait
behind a button, and rows are mounted in steps. A new query mounts the group
anew, so its steps start over -->
<template>
  <fieldset class="min-w-0" data-test="series-group">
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
      <ul :ref="freshRows.list">
        <GroupSeriesRow
          v-for="item in freshRows.shown.value"
          :key="item.key"
          :series="item"
          :checked="selected.has(item.key)"
          :shown="isShown(item)"
          @toggle="emit('select', [item], $event)"
          @parts="emit('parts', item, $event)"
        />
      </ul>
      <MoreRowsButton
        v-if="freshRows.next.value > 0"
        data-test="group-more-fresh"
        @click="freshRows.showMore"
      >
        {{
          t('timeseries.charts.add.showMore', { count: freshRows.next.value })
        }}
      </MoreRowsButton>
      <MoreRowsButton
        v-if="stale.length > 0"
        :aria-expanded="staleOpen"
        :aria-controls="staleId"
        data-test="group-stale-toggle"
        @click="staleOpen = !staleOpen"
      >
        {{ staleToggleText }}
      </MoreRowsButton>
      <template v-if="staleOpen">
        <ul :id="staleId" :ref="staleRows.list">
          <GroupSeriesRow
            v-for="item in staleRows.shown.value"
            :key="item.key"
            :series="item"
            :checked="selected.has(item.key)"
            :shown="isShown(item)"
            @toggle="emit('select', [item], $event)"
            @parts="emit('parts', item, $event)"
          />
        </ul>
        <MoreRowsButton
          v-if="staleRows.next.value > 0"
          data-test="group-more-stale"
          @click="staleRows.showMore"
        >
          {{
            t('timeseries.charts.add.showMore', { count: staleRows.next.value })
          }}
        </MoreRowsButton>
      </template>
    </div>
  </fieldset>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, useId } from 'vue';
import { useI18n } from 'vue-i18n';
import ChevronRight from '@/components/svg/ChevronRight.vue';
import GroupCheckbox from './GroupCheckbox.vue';
import GroupSeriesRow from './GroupSeriesRow.vue';
import MoreRowsButton from './MoreRowsButton.vue';
import type { PickableSeries } from './pickableSeries';
import { groupCheck } from './selection';
import { useRowSteps } from './useRowSteps';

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
  parts: [series: PickableSeries, button: HTMLElement];
}>();

const { t } = useI18n();

const listId = useId();
const staleId = useId();
const open = ref(true);
const staleOpen = ref(false);

const fresh = computed(() => props.series.filter((s) => !s.freshness.stale));
const stale = computed(() => props.series.filter((s) => s.freshness.stale));
const freshRows = useRowSteps(fresh);
const staleRows = useRowSteps(stale);

defineExpose({
  /**
   * Mounts a series of the group, its stale part opened if it is stale, and
   * focuses it. Says whether the group holds it.
   */
  reveal: async (key: string, options?: FocusOptions): Promise<boolean> => {
    const freshAt = fresh.value.findIndex((s) => s.key === key);
    if (freshAt >= 0) {
      open.value = true;
      await nextTick();
      await freshRows.reveal(freshAt, options);
      return true;
    }
    const staleAt = stale.value.findIndex((s) => s.key === key);
    if (staleAt < 0) return false;
    open.value = true;
    staleOpen.value = true;
    await nextTick();
    await staleRows.reveal(staleAt, options);
    return true;
  },
});

const staleToggleText = computed(() =>
  staleOpen.value
    ? t('timeseries.charts.add.typeStations.hideStale')
    : t('timeseries.charts.add.typeStations.showStale', {
        count: stale.value.length,
      })
);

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
