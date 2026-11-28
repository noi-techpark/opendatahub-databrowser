<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The trips of a realtime feed, GTFS-RT trip updates or SIRI estimated
timetables: one row each, a trip opens as a record -->
<template>
  <RealtimeListFrame
    :page="page"
    :chips="rows.chips.value"
    @clear="rows.clearChip"
  >
    <div class="flex min-w-0 flex-1 flex-col overflow-y-auto">
      <TableContent
        :rows="records"
        :cols="cols"
        :show-detail="true"
        :record-location="recordLocation"
        compact-links
      />
      <p
        v-if="records.length === 0"
        class="px-4 py-6 text-sm text-gray-700"
        data-test="no-match"
      >
        {{ t('viewers.realtime.noMatch', { noun, count }) }}
      </p>
    </div>
    <template #filters>
      <TripFilters
        :url="url"
        :route-term="routeTerm"
        :routes="rows.routes.value"
      />
    </template>
  </RealtimeListFrame>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import TableContent from '../../datasets/ui/tableView/TableContent.vue';
import { computeRecordRows } from '../../datasets/ui/tableView/load/tableRows';
import { provideBodyHeader } from '@/domain/datasets/ui/header/bodyHeader';
import TripFilters from './TripFilters.vue';
import { tripColumns } from './columns';
import type { RealtimeBodyProps } from './format';
import RealtimeListFrame from './RealtimeListFrame.vue';
import { useRealtimeListPage } from './useRealtimeListPage';
import { useTripRows } from './useTripRows';

const props = defineProps<RealtimeBodyProps>();

const { t } = useI18n();

const page = useRealtimeListPage('trips', props.format);
const { url, feed, format, live, noun, count, routeTerm, recordLocation } =
  page;

const rows = useTripRows(feed, url, live.updatedAt);

provideBodyHeader({ activeFilters: computed(() => rows.chips.value.length) });

const cols = computed(() => tripColumns(t, format.value.terms));

const records = computed(() =>
  computeRecordRows(cols.value, rows.rows.value, (row) => row.id)
);
</script>
