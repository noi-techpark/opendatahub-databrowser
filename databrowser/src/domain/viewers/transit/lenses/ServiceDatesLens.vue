<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The dates a service runs, calendar and calendar dates applied, as month
grids with the added and removed days marked -->
<template>
  <section class="flex flex-col gap-3" data-test="transit-service-dates">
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
      <p class="text-sm text-gray-700" data-test="transit-service-summary">
        <b class="font-semibold text-gray-950">{{
          text('count', { count: lens.data.value.dates.length })
        }}</b>
        <template v-if="lens.data.value.range">
          ·
          {{
            text('range', {
              weekdays: lens.data.value.range.weekdays
                .map((day) => t(`viewers.transit.weekdays.${day}`))
                .join(' '),
              start: lens.data.value.range.start,
              end: lens.data.value.range.end,
            })
          }}
        </template>
        ·
        {{
          text('exceptions', {
            removed: lens.data.value.removed.length,
            added: lens.data.value.added.length,
          })
        }}
      </p>
      <div class="flex flex-wrap gap-4">
        <div
          v-for="month in months"
          :key="month.key"
          class="w-64 max-w-full"
          data-test="transit-service-month"
        >
          <h4 class="mb-1 text-sm font-semibold">
            {{ monthTitle.format(month.start) }}
          </h4>
          <div
            class="grid grid-cols-7 gap-0.5 text-center text-xs"
            aria-hidden="true"
          >
            <span
              v-for="day in weekdayInitials"
              :key="day"
              class="text-gray-700"
              >{{ day }}</span
            >
          </div>
          <ol class="grid grid-cols-7 gap-0.5 text-center text-xs">
            <li
              v-for="n in month.offset"
              :key="`pad${n}`"
              aria-hidden="true"
            ></li>
            <li
              v-for="day in month.days"
              :key="day.iso"
              class="rounded-sm py-1"
              :class="{
                'bg-green-500 text-white': day.runs,
                'ring-2 ring-gray-950': day.added,
                'text-gray-500 line-through': day.removed,
                'text-gray-500': !day.runs && !day.removed,
              }"
              :data-state="stateOf(day)"
            >
              <span aria-hidden="true">{{ day.day }}</span>
              <span class="sr-only">{{
                text(`day.${stateOf(day)}`, { date: day.iso })
              }}</span>
            </li>
          </ol>
        </div>
      </div>
      <p class="flex flex-wrap gap-3 text-xs text-gray-700" aria-hidden="true">
        <span
          ><span
            class="mr-1 inline-block size-3 rounded-sm bg-green-500 align-middle"
          ></span
          >{{ text('legend.runs') }}</span
        >
        <span
          ><span
            class="mr-1 inline-block size-3 rounded-sm bg-green-500 align-middle ring-2 ring-gray-950"
          ></span
          >{{ text('legend.added') }}</span
        >
        <span
          ><span class="mr-1 line-through">12</span
          >{{ text('legend.removed') }}</span
        >
      </p>
    </template>
  </section>
</template>

<script setup lang="ts">
import { useQuery } from '@tanstack/vue-query';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { failureOfError, transitGraphApi } from '../api/transitGraphApi';
import TransitFailure from '../TransitFailure.vue';
import { serviceMonths, type ServiceDay } from './serviceMonths';

const props = defineProps<{ distribution: string; type: string; id: string }>();

const { t, locale } = useI18n();

const monthTitle = computed(
  () =>
    new Intl.DateTimeFormat(locale.value, { month: 'long', year: 'numeric' })
);
const text = (key: string, named?: Record<string, string | number>) =>
  t(`viewers.transit.lenses.dates.${key}`, named ?? {});

const lens = useQuery({
  queryKey: computed(() => [
    'transit-graph',
    props.distribution,
    'dates',
    props.type,
    props.id,
  ]),
  queryFn: () =>
    transitGraphApi.lens(props.distribution, props.type, props.id, 'dates'),
  retry: false,
});

const months = computed(() =>
  lens.data.value == null ? [] : serviceMonths(lens.data.value)
);

const weekdayInitials = computed(() =>
  [
    'monday',
    'tuesday',
    'wednesday',
    'thursday',
    'friday',
    'saturday',
    'sunday',
  ].map((day) => t(`viewers.transit.weekdays.${day}`).charAt(0))
);

const stateOf = (day: ServiceDay) => {
  if (day.added) return 'added';
  if (day.runs) return 'runs';
  return day.removed ? 'removed' : 'off';
};
</script>
