<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <section
    class="flex flex-1 flex-col justify-start overflow-y-auto"
    data-test="series-list"
  >
    <FilterChips :chips="chips" @clear="update(clearOf($event))" />

    <div class="flex flex-1 overflow-y-auto">
      <div v-if="error != null" class="grow">
        <LoadingError>{{
          t(`timeseries.errors.${errorReason(error)}`)
        }}</LoadingError>
      </div>
      <div
        v-else
        class="flex flex-1 flex-col overflow-y-auto"
        :class="{ 'opacity-60': isFetching && !isPending }"
      >
        <SeriesTable
          :selected="state.selected"
          :expanded="state.expanded"
          :series="rows"
          :loading="isPending"
          :record-location="recordLocation"
          @update:selected="update({ selected: $event })"
          @update:expanded="update({ expanded: $event })"
        />
      </div>

      <ToolBox>
        <ToolBoxSection
          :sectionKey="ToolBoxSectionKey.FILTERS"
          :title="t('viewers.timeseries.filters.title')"
          :iconComponent="IconFilter"
        >
          <SeriesFilters :state="state" :scope="scope" @update="update" />
        </ToolBoxSection>
        <ToolBoxSection
          :sectionKey="ToolBoxSectionKey.EXPORTS"
          :title="t('datasets.toolBox.exportDatasets.panelName')"
          :iconComponent="IconDownload"
        >
          <ExportDatasetsToolBoxPanel :url="requestUrl" />
        </ToolBoxSection>
      </ToolBox>
    </div>

    <TableFooter :pagination="pagination" :navigation="navigation" />
  </section>
</template>

<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';
import LoadingError from '@/components/loading/LoadingError.vue';
import IconDownload from '@/components/svg/IconDownload.vue';
import IconFilter from '@/components/svg/IconFilter.vue';
import { useCatalogContextStore } from '../../../catalog/catalogContextStore';
import { computeCatalogRecordLocation } from '../../../catalog/catalogLocation';
import FilterChips from '../../../datasets/ui/tableView/filter/FilterChips.vue';
import TableFooter from '../../../datasets/ui/tableView/TableFooter.vue';
import { useTableViewRouteQueryStore } from '../../../datasets/ui/tableView/tableViewRouteQueryStore';
import ExportDatasetsToolBoxPanel from '../../../datasets/ui/toolBox/export/ExportDatasetsToolBoxPanel.vue';
import ToolBox from '../../../datasets/ui/toolBox/ToolBox.vue';
import ToolBoxSection from '../../../datasets/ui/toolBox/ToolBoxSection.vue';
import { ToolBoxSectionKey } from '../../../datasets/ui/toolBox/types';
import { errorReason } from '../../../timeseries/timeseriesErrors';
import { provideBodyHeader } from '@/domain/datasets/ui/header/bodyHeader';
import SeriesFilters from './SeriesFilters.vue';
import SeriesTable from './SeriesTable.vue';
import { useSeriesFilterChips } from './useSeriesFilterChips';
import { useSeriesList } from './useSeriesList';

const { t } = useI18n();

const {
  state,
  update,
  scope,
  rows,
  error,
  isFetching,
  isPending,
  pagination,
  navigation,
  requestUrl,
  exportUrl,
  activeFilters,
} = useSeriesList();

provideBodyHeader({ activeFilters, exportUrl });

const { chips, clearOf } = useSeriesFilterChips(state);

const { distributionId } = storeToRefs(useCatalogContextStore());
const recordLocation = computed(() => {
  const id = distributionId.value;
  return id == null
    ? undefined
    : (key: string) => computeCatalogRecordLocation(id, key);
});

// The page of a series leads back to the list as it was
const route = useRoute();
const { setRouteQuery } = useTableViewRouteQueryStore();
watch(() => route.query, setRouteQuery, { immediate: true });
</script>
