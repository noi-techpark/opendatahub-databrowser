<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <!-- The map's detail panel holds it: its frame, focus, close button and Escape -->
  <section :aria-labelledby="titleId" data-test="selection-card">
    <header>
      <TagCustom
        v-if="selection.kind != null"
        type="blue"
        size="xs"
        :text="selection.kind"
        data-test="selection-kind"
      />
      <h2
        :id="titleId"
        class="pt-1 text-xl leading-tight font-semibold wrap-break-word"
        data-test="selection-title"
      >
        {{ selection.title }}
      </h2>
      <dl v-if="destination" class="flex gap-2 pt-1 text-sm">
        <dt class="text-gray-600">{{ t('home.selection.destination') }}</dt>
        <dd data-test="selection-destination">{{ destination }}</dd>
      </dl>
    </header>

    <p v-if="summaries.isPending.value" class="pt-3 text-sm">
      {{ t('home.selection.loading') }}
    </p>
    <template v-else>
      <p
        v-if="summaries.isError.value"
        class="pt-3 text-sm text-hint-error"
        data-test="selection-failed"
      >
        {{ t('home.selection.failed') }}
      </p>
      <dl
        v-else-if="summary != null"
        class="mt-3 divide-y divide-gray-200 border-y border-gray-200 text-sm"
      >
        <div class="flex justify-between gap-3 py-2">
          <dt class="text-gray-600">{{ t('home.selection.dataset') }}</dt>
          <dd class="text-right" data-test="selection-catalog-dataset">
            {{ pickLocalized(summary.title, language) ?? summary.id }}
          </dd>
        </div>
        <div class="flex justify-between gap-3 py-2">
          <dt class="text-gray-600">{{ t('home.selection.collection') }}</dt>
          <dd class="text-right" data-test="selection-collection">
            {{ collectionTitle }}
          </dd>
        </div>
      </dl>
      <div class="flex flex-wrap gap-2 pt-4">
        <ButtonLink
          :to="actions.open.location"
          :size="Size.sm"
          class="min-h-11 px-4"
          :data-test="`selection-${actions.open.label}`"
        >
          {{ t(`home.selection.${actions.open.label}`) }}
        </ButtonLink>
        <ButtonCustom
          v-if="actions.station != null"
          :variant="Variant.ghost"
          :size="Size.sm"
          class="min-h-11 px-4"
          :disabled="charts === 'loading'"
          data-test="selection-show-in-charts"
          @click="showInCharts(actions.station)"
        >
          {{ t('home.selection.showInCharts') }}
        </ButtonCustom>
      </div>
      <p
        v-if="charts === 'failed' || charts === 'empty'"
        role="alert"
        class="pt-2 text-sm"
        :class="{ 'text-hint-error': charts === 'failed' }"
        :data-test="`selection-charts-${charts}`"
      >
        {{
          t(
            charts === 'failed'
              ? 'home.selection.chartsFailed'
              : 'home.selection.chartsEmpty'
          )
        }}
      </p>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import ButtonCustom from '@/components/button/ButtonCustom.vue';
import ButtonLink from '@/components/button/ButtonLink.vue';
import { Size, Variant } from '@/components/button/types';
import TagCustom from '@/components/tag/TagCustom.vue';
import { useUserSettings } from '@/domain/user/userSettings';
import { pickLocalized } from '../../catalog/localized';
import { useCollection } from '../../catalog/useCatalog';
import { chartsLocation } from '../../timeseries/chartsRoute';
import { stationChartSeries } from '../../viewers/timeseries/rowActions';
import { useAllCatalogDatasetSummaries } from '../catalog';
import type { HomeSelection } from '../selection';
import { selectionActions } from '../selectionActions';

const { t } = useI18n();

const router = useRouter();

const props = defineProps<{
  selection: HomeSelection;
  /** Where a vehicle is headed, as its feed names it. */
  destination?: string;
}>();

const titleId = useId();

const language = useUserSettings().getUserSettingRef(
  'preferredDatasetLanguage'
);

const summaries = useAllCatalogDatasetSummaries();

const summary = computed(() =>
  summaries.data.value?.find((d) => d.id === props.selection.catalogDatasetId)
);

const collection = useCollection(computed(() => summary.value?.collectionId));

const collectionTitle = computed(
  () =>
    pickLocalized(collection.data.value?.detail, language.value)?.title ??
    summary.value?.collectionId
);

const actions = computed(() =>
  selectionActions(props.selection, summary.value)
);

const charts = ref<'loading' | 'failed' | 'empty'>();

watch(
  () => props.selection,
  () => (charts.value = undefined)
);

const showInCharts = async (station: { stype: string; scode: string }) => {
  const asked = props.selection;
  charts.value = 'loading';
  try {
    const series = await stationChartSeries({
      ...station,
      collectionId: summary.value?.collectionId,
    });
    if (props.selection !== asked) return;
    if (series.length === 0) {
      charts.value = 'empty';
      return;
    }
    // A refused or cancelled navigation leaves the card where it was
    await router.push(chartsLocation(series));
    charts.value = undefined;
  } catch {
    if (props.selection === asked) charts.value = 'failed';
  }
};
</script>
