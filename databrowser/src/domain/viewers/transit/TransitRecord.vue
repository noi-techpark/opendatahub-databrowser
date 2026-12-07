<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- One entity of the graph: its sub-bar, the states before the entity is
read, then its detail or its raw answer -->
<template>
  <ContentDivider />
  <RecordSubBar
    :back="{
      to: back,
      label: record.type.value?.title ?? t('datasets.navigation.tableView'),
    }"
    :tabs="tabs"
    role="navigation"
    :aria-label="t('viewers.transit.record.navigation')"
    data-test="transit-record-navigation"
  />
  <ContentDivider />

  <QuerifyState
    v-if="graph.data.value == null"
    :error="graph.error.value"
    :loading="graph.isPending.value"
    @retry="graph.refetch()"
  />
  <template v-else>
    <TransitVersionBar :version="graph.data.value" />
    <ContentDivider />
    <ContentAlignmentX
      v-if="record.type.value == null && record.resolving.value"
      role="status"
      class="animate-pulse py-6 text-sm text-gray-700"
    >
      {{ t('viewers.transit.record.resolving') }}
    </ContentAlignmentX>
    <TransitRecordMissing
      v-else-if="record.type.value == null || record.notFound.value"
      :type="record.type.value"
      :record-id="record.recordId.value ?? ''"
      :entity-id="record.entityRef.value?.id ?? ''"
      :version="graph.data.value.version"
    />
    <ContentAlignmentX v-else-if="record.entity.error.value" class="py-6">
      <TransitFailure
        :failure="failureOfError(record.entity.error.value)"
        :message="record.entity.error.value.message"
        @retry="record.entity.refetch()"
      />
    </ContentAlignmentX>
    <TransitRecordRaw
      v-else-if="raw"
      :request="record.request.value"
      :entity="record.entity.data.value"
    />
    <TransitRecordDetail
      v-else
      :record="record"
      :type="record.type.value"
      :catalog-dataset="catalogDataset"
      :types="graph.data.value.types"
      :title-of="titleOf"
      :locations="locations"
    />
  </template>
</template>

<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';
import ContentAlignmentX from '@/components/content/ContentAlignmentX.vue';
import ContentDivider from '@/components/content/ContentDivider.vue';
import { computeCatalogTableLocation } from '../../catalog/catalogLocation';
import RecordSubBar from '../../datasets/ui/header/RecordSubBar.vue';
import { useTableViewRouteQueryStore } from '../../datasets/ui/tableView/tableViewRouteQueryStore';
import { failureOfError } from './api/querifyApi';
import TransitFailure from './TransitFailure.vue';
import QuerifyState from './QuerifyState.vue';
import TransitRecordDetail from './TransitRecordDetail.vue';
import TransitRecordMissing from './TransitRecordMissing.vue';
import TransitRecordRaw from './TransitRecordRaw.vue';
import TransitVersionBar from './TransitVersionBar.vue';
import { useStateLocation } from '../../live/useStateLocation';
import { useTransitRecordUrl } from './urlState';
import {
  useCatalogDatasetId,
  useGraphVersion,
  useTransitLocations,
} from './useTransitContext';
import { useTransitRecord } from './useTransitRecord';

const { t } = useI18n();
const route = useRoute();
const catalogDataset = useCatalogDatasetId();
const { graph, present, titleOf } = useGraphVersion(catalogDataset);
const locations = useTransitLocations(catalogDataset);

const url = useTransitRecordUrl();
const raw = computed(() => url.state.value.raw);
const locationOf = useStateLocation(url.schema);

const record = useTransitRecord({
  catalogDataset,
  types: computed(() => (graph.data.value == null ? undefined : present.value)),
  url,
  recordLocation: locations.recordLocation,
});

const tabs = computed(() =>
  [false, true].map((rawView) => ({
    id: rawView ? 'raw' : 'detail',
    label: rawView
      ? t('datasets.navigation.rawView')
      : t('datasets.navigation.detailView'),
    to: { ...locationOf({ raw: rawView }), hash: rawView ? '' : route.hash },
    active: raw.value === rawView,
  }))
);

// Back to the list as it was when it shows this type, else to the type's tab
const { routeQuery } = storeToRefs(useTableViewRouteQueryStore());
const back = computed(() => {
  const type = record.entityRef.value?.type;
  return routeQuery.value.tab === type
    ? computeCatalogTableLocation(catalogDataset.value, routeQuery.value)
    : locations.listLocation({ tab: type });
});
</script>
