<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The stop times of a trip in sequence, times past 24:00 with the clock
time of their day, and the frequencies that repeat the trip -->
<template>
  <section
    class="flex flex-col gap-3"
    data-test="transit-stop-sequence"
    data-tour="transit-stop-sequence"
  >
    <p
      v-if="lens.isPending.value"
      role="status"
      class="animate-pulse text-sm text-gray-700"
    >
      {{ text('loading') }}
    </p>
    <TransitFailure
      v-else-if="lens.error.value"
      :failure="failureOfError(lens.error.value)"
      :message="lens.error.value.message"
      @retry="lens.refetch()"
    />
    <template v-else-if="lens.data.value">
      <p class="text-sm text-gray-700">
        {{ text('summary', { count: items.length }) }}
        <template v-if="first && last">
          · {{ first.departure?.slice(0, 5) }} {{ first.stopName }} →
          {{ last.arrival?.slice(0, 5) }} {{ last.stopName }}
        </template>
      </p>
      <ul
        v-if="lens.data.value.frequencies.length > 0"
        class="text-sm"
        data-test="transit-frequencies"
      >
        <li v-for="f in lens.data.value.frequencies" :key="f.start">
          {{
            text(f.exactTimes ? 'repeatsExactly' : 'repeats', {
              headway: headwayText(t, f.headwaySecs),
              start: f.start.slice(0, 5),
              end: f.end.slice(0, 5),
            })
          }}
        </li>
      </ul>
      <div class="overflow-x-auto">
        <TableContent :rows="rows" :cols="cols" :show-detail="false" />
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
import { useQuery } from '@tanstack/vue-query';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import TableContent from '../../../datasets/ui/tableView/TableContent.vue';
import { computeRecordRows } from '../../../datasets/ui/tableView/load/tableRows';
import { failureOfError, querifyApi } from '../api/querifyApi';
import type { StopSequenceItem } from '../api/types';
import { clockOf, headwayText, type CellValue } from '../present';
import TransitFailure from '../TransitFailure.vue';
import { useTransitLocations } from '../useTransitContext';
import { lensColumn } from './lensColumns';

const props = defineProps<{
  catalogDataset: string;
  type: string;
  id: string;
}>();

const { t } = useI18n();
const text = (key: string, named?: Record<string, string | number>) =>
  t(`viewers.transit.lenses.stopSequence.${key}`, named ?? {});

const lens = useQuery({
  queryKey: computed(() => [
    'querify',
    props.catalogDataset,
    'stop-sequence',
    props.type,
    props.id,
  ]),
  queryFn: () =>
    querifyApi.lens(
      props.catalogDataset,
      props.type,
      props.id,
      'stop-sequence'
    ),
  retry: false,
});

const { recordLocation } = useTransitLocations(
  computed(() => props.catalogDataset)
);

const items = computed(() => lens.data.value?.items ?? []);
const first = computed(() => items.value.at(0));
const last = computed(() => items.value.at(-1));

const time = (value?: string): CellValue => {
  if (value == null) return { text: '–' };
  const { clock, dayOffset } = clockOf(value);
  return {
    text: value.slice(0, 5),
    mono: true,
    hint:
      dayOffset > 0 ? text('nextDay', { clock, days: dayOffset }) : undefined,
  };
};

const boarding = (item: StopSequenceItem) =>
  [
    item.pickup == null ? undefined : text('pickup', { label: item.pickup }),
    item.dropOff == null ? undefined : text('dropOff', { label: item.dropOff }),
  ]
    .filter((note) => note != null)
    .join(', ') || '–';

const cols = computed(() => [
  lensColumn('sequence', text('sequence'), 56),
  lensColumn('stop', text('stop'), 288),
  lensColumn('arrival', text('arrival'), 128),
  lensColumn('departure', text('departure'), 128),
  lensColumn('boarding', text('boarding'), 192),
]);

const rows = computed(() =>
  computeRecordRows(
    cols.value,
    items.value.map((item) => ({
      key: String(item.sequence),
      cells: {
        sequence: { text: String(item.sequence) },
        stop: {
          text: item.stopName,
          hint: item.stopId,
          to: recordLocation(item.stopType, item.stopId),
        },
        arrival: time(item.arrival),
        departure: time(item.departure),
        boarding: { text: boarding(item) },
      },
    })),
    (row) => row.key
  )
);
</script>
