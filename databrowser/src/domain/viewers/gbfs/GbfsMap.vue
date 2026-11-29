<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The stations or free vehicles of a system, a table beside their map:
a row selects its pin and a pin its row -->
<template>
  <p
    v-if="url.state.value.tab === 'stations' && gbfs.stations.length === 0"
    class="px-4 py-6 text-sm text-gray-700"
    data-test="gbfs-no-stations"
  >
    {{ t('viewers.gbfs.noStations', { file: stationsFile }) }}
  </p>
  <FilterChips v-else :chips="rows.chips.value" @clear="rows.clearChip" />
  <div class="flex min-h-0 flex-1 overflow-y-auto">
    <div
      class="flex min-h-0 min-w-0 flex-1 flex-col md:flex-row"
      data-test="gbfs-split"
    >
      <div
        class="min-h-0 min-w-0 flex-col overflow-y-auto md:flex md:w-[52%] md:border-r md:border-gray-300"
        :class="url.state.value.mode === 'list' ? 'flex flex-1' : 'hidden'"
      >
        <TableContent
          :rows="
            stations ? rows.stationRecords.value : rows.vehicleRecords.value
          "
          :cols="stations ? rows.stationCols.value : rows.vehicleCols.value"
          :show-detail="false"
          :selected-record-id="selectedId ?? null"
          @select="select"
        >
          <!-- A system that lists no stations is said above the table -->
          <template #empty>
            <p
              v-if="stations && gbfs.stations.length > 0"
              class="py-4 text-sm text-gray-700"
              data-test="gbfs-no-match"
            >
              {{ t('viewers.gbfs.noMatch', { count: gbfs.stations.length }) }}
            </p>
            <p
              v-else-if="!stations"
              class="py-4 text-sm text-gray-700"
              data-test="gbfs-no-vehicles"
            >
              {{ t('viewers.gbfs.noVehicles') }}
            </p>
          </template>
        </TableContent>
      </div>
      <div
        class="relative min-h-[60vh] min-w-0 flex-1 md:block md:min-h-0"
        :class="url.state.value.mode === 'map' ? 'block' : 'hidden'"
      >
        <LiveMap :layers="rows.layers.value" :url="url" :area="area" />
      </div>
    </div>
    <ToolBox>
      <ToolBoxSection
        :sectionKey="ToolBoxSectionKey.FILTERS"
        :title="t('viewers.gbfs.filters.title')"
        :iconComponent="IconFilter"
      >
        <GbfsFilters :url="url" :regions="gbfs.regions" />
      </ToolBoxSection>
    </ToolBox>
  </div>
</template>

<script setup lang="ts">
import type { Bbox } from 'opendatahub-vue-design/map';
import { computed, toRef } from 'vue';
import { useI18n } from 'vue-i18n';
import IconFilter from '@/components/svg/IconFilter.vue';
import TableContent from '../../datasets/ui/tableView/TableContent.vue';
import ToolBox from '../../datasets/ui/toolBox/ToolBox.vue';
import ToolBoxSection from '../../datasets/ui/toolBox/ToolBoxSection.vue';
import { ToolBoxSectionKey } from '../../datasets/ui/toolBox/types';
import FilterChips from '../../datasets/ui/tableView/filter/FilterChips.vue';
import LiveMap from '../../live/ui/LiveMap.vue';
import { provideBodyHeader } from '@/domain/datasets/ui/header/bodyHeader';
import type { Gbfs } from './gbfs';
import GbfsFilters from './GbfsFilters.vue';
import type { GbfsUrl } from './urlState';
import { useGbfsRows } from './useGbfsRows';

// `area` frames the map while the system places nothing on it
const props = withDefaults(
  defineProps<{ gbfs: Gbfs; url: GbfsUrl; readAt?: number; area?: Bbox }>(),
  { readAt: undefined, area: undefined }
);

const { t } = useI18n();

const rows = useGbfsRows(
  toRef(props, 'gbfs'),
  props.url,
  toRef(props, 'readAt')
);

provideBodyHeader({ activeFilters: computed(() => rows.chips.value.length) });

const stations = computed(() => props.url.state.value.tab === 'stations');

const stationsFile = computed(() => {
  const file = props.gbfs.files.find(
    (candidate) => candidate.name === 'station_information'
  );
  return file == null
    ? t('viewers.gbfs.notListed', { name: 'station_information' })
    : `station_information: ${t(`viewers.gbfs.feeds.states.${file.state}`)}`;
});

const layer = computed(() => (stations.value ? 'stations' : 'vehicles'));

const selectedId = computed(() => {
  const selection = props.url.state.value.sel;
  return selection?.layer === layer.value ? selection.id : undefined;
});

const select = (id: string) =>
  props.url.set({
    sel: id === selectedId.value ? undefined : { layer: layer.value, id },
  });
</script>
