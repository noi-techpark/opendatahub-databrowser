<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- One tab per entity type, each the standard table: a list configuration
generated from the descriptor, its header sorting and filtering through the
body's own URL keys, keyset pages with the exact count of matches -->
<template>
  <section
    class="flex min-h-0 flex-1 flex-col justify-start overflow-y-auto"
    data-test="transit-list"
  >
    <TransitVersionBar :version="version" />
    <TransitTypeTabs
      :types="present"
      :active="type?.name"
      :search="state.q === '' ? undefined : search.data.value"
      :tab-location="tabLocation"
    />
    <FilterChips :chips="chips" @clear="clearChip" />

    <ContentAlignmentX
      v-if="type == null"
      class="py-6 text-sm"
      data-test="transit-no-types"
    >
      {{ t('viewers.transit.state.noTypes') }}
    </ContentAlignmentX>

    <div v-else class="flex min-h-0 flex-1 overflow-y-auto">
      <ContentAlignmentX
        v-if="searchBlocked != null"
        class="grow py-6 text-sm"
        :data-test="`transit-search-${searchBlocked}`"
      >
        {{
          t(`viewers.transit.state.search.${searchBlocked}`, {
            type: type.title,
            q: state.q,
            count: minSearchLength,
          })
        }}
      </ContentAlignmentX>
      <ContentAlignmentX v-else-if="list.error.value" class="grow py-6">
        <TransitFailure
          :failure="failureOfError(list.error.value)"
          :message="list.error.value.message"
          @retry="list.refetch()"
        />
      </ContentAlignmentX>
      <ContentAlignmentX
        v-else-if="page?.items.length === 0"
        class="grow py-6 text-sm"
        data-test="transit-empty"
      >
        {{
          activeFilters > 0 || state.q !== ''
            ? t('viewers.transit.state.noMatch', { type: type.title })
            : t('viewers.transit.state.empty', { source: type.source })
        }}
      </ContentAlignmentX>
      <div
        v-else
        class="flex min-w-0 flex-1 flex-col overflow-y-auto"
        :class="{ 'opacity-60': list.isPlaceholderData.value }"
        :aria-busy="list.isFetching.value"
      >
        <TableContent
          :rows="records"
          :cols="cols"
          :show-detail="true"
          :record-location="rowLocation"
          compact-links
        />
      </div>

      <ToolBox>
        <ToolBoxSection
          :sectionKey="ToolBoxSectionKey.FILTERS"
          :title="t('viewers.transit.filters.title')"
          :icon-component="IconFilter"
        >
          <TransitFilters
            :filters="filters"
            :type="type"
            :matched="page?.matched"
            :estimated="page?.estimated === true"
            v-model:draft="draft"
            @update="update({ f: $event })"
          />
        </ToolBoxSection>
      </ToolBox>
    </div>

    <TableFooter
      v-if="page != null && page.items.length > 0 && searchBlocked == null"
      :pagination="pagination"
      :navigation="navigation"
      :rows-on-page="page.items.length"
      :total-estimated="page.estimated"
      group-digits
    />
  </section>
</template>

<script setup lang="ts">
import { computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';
import ContentAlignmentX from '@/components/content/ContentAlignmentX.vue';
import IconFilter from '@/components/svg/IconFilter.vue';
import TableContent from '../../datasets/ui/tableView/TableContent.vue';
import TableFooter from '../../datasets/ui/tableView/TableFooter.vue';
import { computeTableCols } from '../../datasets/ui/tableView/load/tableCols';
import { computeRecordRows } from '../../datasets/ui/tableView/load/tableRows';
import { provideTableQueryBinding } from '../../datasets/ui/tableView/tableQueryBinding';
import { useTableViewRouteQueryStore } from '../../datasets/ui/tableView/tableViewRouteQueryStore';
import ToolBox from '../../datasets/ui/toolBox/ToolBox.vue';
import ToolBoxSection from '../../datasets/ui/toolBox/ToolBoxSection.vue';
import { ToolBoxSectionKey } from '../../datasets/ui/toolBox/types';
import FilterChips from '../../datasets/ui/tableView/filter/FilterChips.vue';
import { provideBodyHeader } from '@/domain/datasets/ui/header/bodyHeader';
import { failureOfError, minSearchLength } from './api/transitGraphApi';
import type { GraphVersion } from './api/types';
import { rowModel, tableConfig } from './listConfig';
import TransitFailure from './TransitFailure.vue';
import TransitFilters from './TransitFilters.vue';
import TransitTypeTabs from './TransitTypeTabs.vue';
import TransitVersionBar from './TransitVersionBar.vue';
import { useDistributionId, useTransitLocations } from './useTransitGraph';
import { useReferenceTargets } from './useReferenceTargets';
import { useTransitList } from './useTransitList';

const props = defineProps<{ version: GraphVersion }>();

const { t } = useI18n();

const {
  state,
  present,
  type,
  list,
  page,
  search,
  searchBlocked,
  filters,
  draft,
  update,
  pagination,
  navigation,
  headerSearch,
  binding,
  chips,
  clearChip,
  activeFilters,
} = useTransitList(t);

provideBodyHeader({ search: headerSearch, activeFilters });
provideTableQueryBinding(binding);

const distribution = useDistributionId();
const { recordLocation, listLocation } = useTransitLocations(distribution);

const tabLocation = (tab: string) =>
  listLocation({ tab, q: state.value.q, size: state.value.size });

const loading = computed(() => page.value == null);

const cols = computed(() =>
  computeTableCols(
    loading.value,
    type.value == null ? undefined : tableConfig(type.value),
    false
  )
);

// Loading rows while the first page of a tab loads
const loadingRows = Array.from({ length: 8 }, (_, i) => ({ _id: `${i}` }));

const { targetLocation } = useReferenceTargets(
  distribution,
  computed(() => props.version.types),
  present,
  type,
  page
);

const records = computed(() => {
  const current = type.value;
  const rows: { _id: string }[] =
    page.value == null || current == null
      ? loadingRows
      : page.value.items.map((row) =>
          rowModel(t, current, row, targetLocation.value)
        );
  return computeRecordRows(cols.value, rows, (row) => row._id);
});

const rowLocation = computed(() => {
  const name = type.value?.name;
  return name == null ? undefined : (id: string) => recordLocation(name, id);
});

// The record page leads back to the list as it was
const route = useRoute();
const { setRouteQuery } = useTableViewRouteQueryStore();
watch(() => route.query, setRouteQuery, { immediate: true });
</script>
