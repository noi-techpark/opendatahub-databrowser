<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The timetabled passing times of a NeTEx service journey in order, each
at the quay its stop point is assigned to, with the day offsets the document
gives, as the stop sequence of a GTFS trip -->
<template>
  <section class="flex flex-col gap-3" data-test="transit-passing-times">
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
      <p class="text-sm text-gray-700" data-test="transit-passing-summary">
        {{ text('summary', { count: lens.data.value.items.length }) }}
        <template v-if="lens.data.value.departureTime">
          ·
          {{
            text('departs', { time: lens.data.value.departureTime.slice(0, 5) })
          }}
        </template>
        <template v-for="fact in facts" :key="fact.label">
          · {{ fact.label }}
          <InternalLink :to="fact.to" class="font-mono break-all">{{
            fact.id
          }}</InternalLink>
        </template>
      </p>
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
import InternalLink from '@/components/link/InternalLink.vue';
import TableContent from '../../../datasets/ui/tableView/TableContent.vue';
import { computeRecordRows } from '../../../datasets/ui/tableView/load/tableRows';
import { failureOfError, transitGraphApi } from '../api/transitGraphApi';
import type { PassingTime } from '../api/types';
import type { CellValue } from '../present';
import TransitFailure from '../TransitFailure.vue';
import { useTransitLocations } from '../useTransitGraph';
import { lensColumn } from './lensColumns';

const props = defineProps<{ distribution: string; type: string; id: string }>();

const { t } = useI18n();
const text = (key: string, named?: Record<string, string | number>) =>
  t(`viewers.transit.lenses.passingTimes.${key}`, named ?? {});

const lens = useQuery({
  queryKey: computed(() => [
    'transit-graph',
    props.distribution,
    'passing-times',
    props.type,
    props.id,
  ]),
  queryFn: () =>
    transitGraphApi.lens(
      props.distribution,
      props.type,
      props.id,
      'passing-times'
    ),
  retry: false,
});

const { recordLocation } = useTransitLocations(
  computed(() => props.distribution)
);

// A time with the days after the journey's day it falls on
const time = (value: string | undefined, dayOffset: number): CellValue =>
  value == null
    ? { text: '–' }
    : {
        text: value.slice(0, 5),
        mono: true,
        hint:
          dayOffset > 0 ? text('dayOffset', { days: dayOffset }) : undefined,
      };

// The journey pattern and day type of the journey, where the lens names them
const facts = computed(() => {
  const data = lens.data.value;
  return [
    {
      label: text('journeyPattern'),
      type: 'service_journey_pattern',
      id: data?.journeyPattern,
    },
    { label: text('dayType'), type: 'day_type', id: data?.dayType },
  ].flatMap(({ label, type, id }) =>
    id == null ? [] : [{ label, id, to: recordLocation(type, id) }]
  );
});

// The quay the passenger stop assignment gives, named by the scheduled stop
// point with the quay's own name beside it when it differs; else the
// scheduled stop point
const stop = (item: PassingTime): CellValue => {
  if (item.quayId != null) {
    const name = item.stopName ?? item.quayName ?? item.quayId;
    return {
      text: name,
      hint: item.quayName === name ? undefined : item.quayName,
      to: recordLocation('quay', item.quayId),
    };
  }
  return item.scheduledStopPointId == null
    ? { text: '–' }
    : {
        text: item.stopName ?? item.scheduledStopPointId,
        to: recordLocation('scheduled_stop_point', item.scheduledStopPointId),
      };
};

const stopPlace = (item: PassingTime): CellValue =>
  item.stopPlaceId == null
    ? { text: '–' }
    : {
        text: item.stopPlaceName ?? item.stopPlaceId,
        to: recordLocation('stop_place', item.stopPlaceId),
      };

const boarding = (item: PassingTime) =>
  [
    item.forBoarding === false ? text('noBoarding') : undefined,
    item.forAlighting === false ? text('noAlighting') : undefined,
    item.requestStop === true ? text('onRequest') : undefined,
  ]
    .filter((note) => note != null)
    .join(', ') || '–';

const cols = computed(() => [
  lensColumn('order', text('order'), 56),
  lensColumn('stop', text('stop'), 288),
  lensColumn('stopPlace', text('stopPlace'), 224),
  lensColumn('arrival', text('arrival'), 144),
  lensColumn('departure', text('departure'), 144),
  lensColumn('boarding', text('boarding'), 192),
  lensColumn('destination', text('destination'), 224),
]);

const rows = computed(() =>
  computeRecordRows(
    cols.value,
    (lens.data.value?.items ?? []).map((item) => ({
      key: item.passingTimeId,
      cells: {
        order: { text: item.order == null ? '–' : String(item.order) },
        stop: stop(item),
        stopPlace: stopPlace(item),
        arrival: time(item.arrival, item.arrivalDayOffset),
        departure: time(item.departure, item.departureDayOffset),
        boarding: { text: boarding(item) },
        destination: { text: item.destination ?? '–' },
      },
    })),
    (row) => row.key
  )
);
</script>
