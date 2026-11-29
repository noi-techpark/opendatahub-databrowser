<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <div
    class="relative flex min-w-0 flex-1 flex-col text-black"
    data-test="series-table"
  >
    <LoadingError v-if="error != null">{{
      t(`timeseries.errors.${errorReason(error)}`)
    }}</LoadingError>
    <p
      v-else-if="loading && rows.length === 0"
      role="status"
      class="animate-pulse px-4 py-6 text-sm text-gray-700"
    >
      {{ t('viewers.timeseries.series.loading') }}
    </p>
    <TableContent
      v-else
      :rows="records"
      :cols="cols"
      layout="content"
      :show-detail="true"
      :record-location="recordLocation"
      :row-actions="rowActions"
    >
      <template #row-start="{ row }">
        <CheckboxCustom
          v-if="(row.data as SeriesRow).drawable"
          :model-value="selected.includes(row.recordId!)"
          :aria-label="selectLabel(row.data as SeriesRow)"
          data-test="series-select"
          @click.stop
          @update:model-value="select(row.recordId!, $event)"
        />
      </template>
    </TableContent>

    <div
      v-if="selected.length > 0 && error == null"
      class="sticky bottom-0 z-10 flex flex-wrap items-center gap-3 border-t border-gray-300 bg-white px-4 py-2"
      data-test="series-selection-bar"
    >
      <span class="text-sm font-semibold">{{
        t('viewers.timeseries.series.selected', { count: selected.length })
      }}</span>
      <span
        v-if="selected.length > MAX_SERIES"
        class="text-xs text-gray-700"
        data-test="series-selection-cap"
        >{{
          t('viewers.timeseries.series.firstOf', {
            max: MAX_SERIES,
            count: selected.length,
          })
        }}</span
      >
      <ButtonCustom
        :variant="Variant.ghost"
        :size="Size.xs"
        class="px-3 py-1.5"
        data-test="series-selection-clear"
        @click="selected = []"
      >
        {{ t('viewers.timeseries.series.clear') }}
      </ButtonCustom>
      <ButtonCustom
        :size="Size.xs"
        class="ml-auto px-4 py-1.5"
        :disabled="adding"
        data-test="series-add-to-chart"
        @click="addToChart"
      >
        {{ t('viewers.timeseries.series.addToChart') }}
      </ButtonCustom>
      <p v-if="addError" role="alert" class="w-full text-xs text-hint-error">
        {{ addError }}
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import ButtonCustom from '@/components/button/ButtonCustom.vue';
import { Size, Variant } from '@/components/button/types';
import CheckboxCustom from '@/components/checkbox/CheckboxCustom.vue';
import LoadingError from '@/components/loading/LoadingError.vue';
import TableContent from '../../../datasets/ui/tableView/TableContent.vue';
import { computeRecordRows } from '../../../datasets/ui/tableView/load/tableRows';
import { RecordLocation } from '../../../datasets/ui/tableView/types';
import { chartsLocation } from '../../../timeseries/chartsRoute';
import { MAX_SERIES } from '../../../timeseries/chartsUrlState';
import { SeriesSummary } from '../../../timeseries/rows';
import { placedSeriesOf } from '../../../timeseries/seriesInfo';
import { parseSeriesKey } from '../../../timeseries/seriesKey';
import { fetchStationLatest } from '../../../timeseries/timeseriesApi';
import { errorReason } from '../../../timeseries/timeseriesErrors';
import { showSeriesInCharts } from '../rowActions';
import { useSeriesSource } from '../useSeriesSource';
import { usePeriodText } from '../../../timeseries/ui/usePeriodText';
import { leafColumns, seriesColumns } from './columns';
import { provideSeriesTable } from './seriesTableContext';
import { leafRows, SeriesRow, seriesRows } from './seriesRows';

// The one table of series, on the series list, in a station detail and, for
// the leaves of a JSON series, on its page; a failed load takes its place
const props = withDefaults(
  defineProps<{
    series: readonly SeriesSummary[];
    // 'leaves' lists the leaves of the one JSON series in `series`
    mode?: 'series' | 'leaves';
    recordLocation?: RecordLocation;
    loading?: boolean;
    error?: unknown;
  }>(),
  {
    mode: 'series',
    recordLocation: undefined,
    loading: false,
    error: undefined,
  }
);

const selected = defineModel<string[]>('selected', { default: () => [] });
const expanded = defineModel<string[]>('expanded', { default: () => [] });

const { t } = useI18n();
const router = useRouter();

provideSeriesTable({
  toggleLeaves: (key) => {
    expanded.value = expanded.value.includes(key)
      ? expanded.value.filter((k) => k !== key)
      : [...expanded.value, key];
  },
});

const title = (key: string) => t(`viewers.timeseries.columns.${key}`);
const cols = computed(() =>
  props.mode === 'leaves' ? leafColumns(title) : seriesColumns(title)
);

const kindText = (row: SeriesRow) =>
  row.kind == null ? '' : t(`viewers.timeseries.kinds.${row.kind}`);

const periodText = usePeriodText();

const rows = computed<SeriesRow[]>(() =>
  (props.mode === 'leaves'
    ? props.series.flatMap(leafRows)
    : seriesRows(props.series, new Set(expanded.value))
  ).map((row) => ({
    ...row,
    kindText: kindText(row),
    period: periodText(row.mperiod),
  }))
);

const records = computed(() =>
  computeRecordRows(cols.value, rows.value, (row) => row.key)
);

// Its series are read within the page's scope and charted as series of the
// distribution that holds their station
const { scope, holder } = useSeriesSource();

const rowActions = [showSeriesInCharts(holder)];

const selectLabel = (row: SeriesRow) =>
  t('viewers.timeseries.series.select', {
    series: row.leaf ? `${row.dataType} › ${row.leaf}` : row.dataType,
    station: row.stationName ?? row.stationCode,
  });

const select = (key: string, on: boolean) => {
  selected.value = on
    ? [...selected.value, key]
    : selected.value.filter((k) => k !== key);
};

// Selected keys may sit on other pages: their stations are read again
const adding = ref(false);
const addError = ref<string>();
const addToChart = async () => {
  adding.value = true;
  addError.value = undefined;
  try {
    const known = new Map(props.series.map((s) => [s.key, s]));
    const stations = [
      ...new Set(
        selected.value.flatMap((key) => parseSeriesKey(key)?.scode ?? [])
      ),
    ];
    const holders = new Map(
      await Promise.all(
        stations.map(async (scode) => [scode, await holder(scode)] as const)
      )
    );
    const within = scope.value;
    const placed =
      within == null
        ? []
        : await placedSeriesOf(
            selected.value,
            known,
            (scode) => fetchStationLatest(within, scode),
            (scode) => holders.get(scode)
          );
    await router.push(chartsLocation(placed));
  } catch (err) {
    addError.value = t(`timeseries.errors.${errorReason(err)}`);
  } finally {
    adding.value = false;
  }
};
</script>
