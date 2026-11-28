<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <SeriesPage
    v-if="held && seriesRef != null && scope != null"
    :key="recordId"
    :series-ref="seriesRef"
    :scope="scope"
  />
  <ContentAlignmentX
    v-else-if="!checking"
    class="flex flex-col gap-2 py-6"
    data-test="series-unknown"
  >
    <h2 class="font-semibold">
      {{ t('viewers.timeseries.page.unknown', { id: recordId ?? '' }) }}
    </h2>
    <p class="max-w-2xl text-sm text-gray-700">
      {{
        t('viewers.timeseries.page.unknownHint', { type: scope?.stype ?? '' })
      }}
    </p>
  </ContentAlignmentX>
</template>

<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import ContentAlignmentX from '@/components/content/ContentAlignmentX.vue';
import { useCatalogContextStore } from '../../../catalog/catalogContextStore';
import { parseSeriesKey } from '../../../timeseries/seriesKey';
import { useLatestRows } from '../../../timeseries/useTimeseries';
import { useSeriesSource } from '../useSeriesSource';
import SeriesPage from './SeriesPage.vue';
import { seriesLatestQuery } from './useSeriesPage';

const { t } = useI18n();

const { recordId } = storeToRefs(useCatalogContextStore());
const { scope } = useSeriesSource();

const seriesRef = computed(() => {
  const ref = parseSeriesKey(recordId.value ?? '');
  return ref != null && ref.stype === scope.value?.stype ? ref : undefined;
});

// The scope holds the series when its latest value is there: the request is
// the series page's own, so it is sent once
const latest = useLatestRows(
  computed(() =>
    seriesRef.value == null || scope.value == null
      ? undefined
      : seriesLatestQuery(scope.value, seriesRef.value)
  )
);
const checking = computed(
  () =>
    seriesRef.value != null &&
    (latest.isPending.value || latest.isPlaceholderData.value)
);
// A failed read is the series page's to show
const held = computed(
  () => latest.error.value != null || (latest.data.value?.rows.length ?? 0) > 0
);
</script>
