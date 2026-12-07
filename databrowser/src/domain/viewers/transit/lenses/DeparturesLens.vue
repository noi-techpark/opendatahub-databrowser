<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The departures at a stop on a service day, with the stop times that did
not count and why, so a missing departure can be explained -->
<template>
  <section class="flex flex-col gap-3" data-test="transit-departures">
    <div class="flex flex-wrap items-end gap-3">
      <div class="flex flex-col gap-1">
        <span class="font-semibold" aria-hidden="true">{{ text('day') }}</span>
        <DatePicker
          v-bind="calendarLabels"
          :model-value="localDay"
          :locale="intlLocale"
          :label="text('day')"
          :placeholder="text('chooseDay')"
          :dialog-label="text('chooseDay')"
          data-test="transit-departures-date"
          @apply="setDate(serviceDayOf($event))"
        />
      </div>
      <p v-if="lens.data.value" class="pb-2 text-sm text-gray-700">
        {{
          text('summary', {
            count: lens.data.value.departures.length,
            timezone: lens.data.value.timezone,
          })
        }}
        <template v-if="lens.data.value.stops.length > 1">
          · {{ text('station', { count: lens.data.value.stops.length - 1 }) }}
        </template>
      </p>
    </div>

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
      <p
        v-if="lens.data.value.departures.length === 0"
        class="text-sm"
        data-test="transit-departures-none"
      >
        {{ text('none', { date }) }}
      </p>
      <div v-else class="overflow-x-auto">
        <TableContent :rows="rows" :cols="cols" :show-detail="false" />
      </div>
      <p class="text-xs text-gray-700" data-test="transit-departures-rules">
        {{ text('rules', { ...lens.data.value.skipped }) }}
      </p>
    </template>
  </section>
</template>

<script setup lang="ts">
import { useQueries, useQuery } from '@tanstack/vue-query';
import { computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { DatePicker } from 'opendatahub-vue-design';
import { useDesignLabels } from '@/designSystem/designLabels';
import { useIntlLocale } from '@/designSystem/intlLocale';
import TableContent from '../../../datasets/ui/tableView/TableContent.vue';
import { computeRecordRows } from '../../../datasets/ui/tableView/load/tableRows';
import { failureOfError, querifyApi } from '../api/querifyApi';
import type { Departure } from '../api/types';
import { clockOf } from '../present';
import TransitFailure from '../TransitFailure.vue';
import { useTransitLocations } from '../useTransitContext';
import { useTransitRecordUrl } from '../urlState';
import { lensColumn } from './lensColumns';
import { dayIn, useAgencyTimezone } from './serviceDay';

const props = defineProps<{
  catalogDataset: string;
  type: string;
  id: string;
}>();

const { t } = useI18n();
const intlLocale = useIntlLocale();
const calendarLabels = useDesignLabels('designSystem.calendar');
const text = (key: string, named?: Record<string, string | number>) =>
  t(`viewers.transit.lenses.departures.${key}`, named ?? {});

const url = useTransitRecordUrl();
const date = computed(() => url.state.value.date);

const setDate = (value: string) => url.set({ date: value });

// The picker works in the browser's days; the service day is the same date
// in the agency's timezone, so only the calendar date crosses over
const localDay = computed(() => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date.value);
  return match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : undefined;
});
const serviceDayOf = (day: Date) =>
  [
    day.getFullYear(),
    String(day.getMonth() + 1).padStart(2, '0'),
    String(day.getDate()).padStart(2, '0'),
  ].join('-');

// Today in the agency's timezone until a day is chosen, written into the
// address so a shared link shows the same day
const agency = useAgencyTimezone(computed(() => props.catalogDataset));
watch(
  () => agency.settled.value && date.value === '',
  (unset) => {
    if (unset) {
      url.set(
        { date: dayIn(agency.timezone.value, new Date()) },
        { history: 'replace' }
      );
    }
  },
  { immediate: true }
);

const lens = useQuery({
  queryKey: computed(() => [
    'querify',
    props.catalogDataset,
    'departures',
    props.type,
    props.id,
    date.value,
  ]),
  queryFn: () =>
    querifyApi.lens(props.catalogDataset, props.type, props.id, 'departures', {
      date: date.value,
    }),
  enabled: computed(() => date.value !== ''),
  retry: false,
});

// Look up the station and the distinct platforms used by departures. The
// lens provides IDs and names, while platform codes belong to stop records.
const stopQueries = useQueries({
  queries: computed(() => {
    const data = lens.data.value;
    if (data == null || data.stops.length <= 1) return [];
    return [
      ...new Set([data.stop, ...data.departures.map((d) => d.stopId)]),
    ].map((id) => ({
      queryKey: ['querify', props.catalogDataset, 'entity', 'stops', id],
      queryFn: () => querifyApi.entity(props.catalogDataset, 'stops', id),
      retry: false,
    }));
  }),
});

const platformText = (d: Departure) => {
  const entities = stopQueries.value.flatMap((q) => (q.data ? [q.data] : []));
  const station = entities.find((e) => e.id === lens.data.value?.stop);
  const platform = entities.find((e) => e.id === d.stopId);
  const code = platform?.row.platform_code;
  const name = platform?.row.stop_name ?? d.stopName;
  const stationName = station?.row.stop_name ?? station?.name;
  return (
    code || (stationName && name && name !== stationName ? name : d.stopId)
  );
};

const { recordLocation } = useTransitLocations(
  computed(() => props.catalogDataset)
);

// A Platform column only when the stop is a station with platforms
const cols = computed(() => [
  lensColumn('time', text('time'), 128),
  lensColumn('route', text('route'), 112),
  lensColumn('headsign', text('headsign'), 224),
  ...((lens.data.value?.stops.length ?? 0) > 1
    ? [lensColumn('stop', text('platform'), 256)]
    : []),
  lensColumn('trip', text('trip'), 288),
]);

const timeCell = (d: Departure) => {
  const { clock, dayOffset } = clockOf(d.time);
  return {
    text: clock,
    mono: true,
    hint:
      dayOffset > 0
        ? text('nextDay', { days: dayOffset, time: d.time.slice(0, 5) })
        : undefined,
  };
};

const rows = computed(() =>
  computeRecordRows(
    cols.value,
    (lens.data.value?.departures ?? []).map((d, i) => ({
      key: String(i),
      cells: {
        time: timeCell(d),
        route: { text: d.routeName, to: recordLocation('routes', d.routeId) },
        headsign: { text: d.headsign || '–' },
        stop: { text: platformText(d), to: recordLocation('stops', d.stopId) },
        trip: {
          text: d.tripId,
          mono: true,
          to: recordLocation('trips', d.tripId),
          hint:
            d.tripStart == null
              ? undefined
              : text('run', { start: d.tripStart.slice(0, 5) }),
        },
      },
    })),
    (row) => row.key
  )
);
</script>
