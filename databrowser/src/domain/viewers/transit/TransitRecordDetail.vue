<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- One entity through the content detail: a configuration generated from
the descriptor, one category each for the entity, its references, its
referrers, its lenses and its XML, with the left rail of categories and the
category in the hash -->
<template>
  <GeneratedDetail
    :view="view"
    :data="data"
    v-model:slug="slug"
    :loading="isLoading"
    data-test="transit-detail"
  />
  <ContentAlignmentX v-if="slug === 'references'" class="pb-6">
    <TransitFailure
      v-if="references.query.isFetchNextPageError.value"
      :failure="failureOfError(references.query.error.value)"
      :message="references.query.error.value?.message"
      data-test="transit-more-references-failed"
      @retry="references.query.fetchNextPage()"
    />
    <ButtonCustom
      v-else-if="references.hasMore.value"
      :size="Size.xs"
      class="px-3 py-1.5"
      :disabled="references.query.isFetchingNextPage.value"
      data-test="transit-more-references"
      @click="references.showMore()"
    >
      {{ t('viewers.transit.detail.moreReferences') }}
    </ButtonCustom>
  </ContentAlignmentX>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import ButtonCustom from '@/components/button/ButtonCustom.vue';
import { Size } from '@/components/button/types';
import ContentAlignmentX from '@/components/content/ContentAlignmentX.vue';
import GeneratedDetail from '../../datasets/ui/common/GeneratedDetail.vue';
import { failureOfError } from './api/querifyApi';
import type { TypeDescriptor } from './api/types';
import { detailConfig, recordData } from './detailConfig';
import TransitFailure from './TransitFailure.vue';
import type { useTransitLocations } from './useTransitContext';
import { opensAsList } from './useTransitContext';
import type { TransitRecord } from './useTransitRecord';

const props = defineProps<{
  record: TransitRecord;
  // The record's type, once the record route names one of the graph
  type: TypeDescriptor;
  catalogDataset: string;
  // Every type of the graph, those a reference may lead to among them
  types: TypeDescriptor[];
  titleOf: (type: string) => string;
  locations: ReturnType<typeof useTransitLocations>;
}>();

const { t, locale } = useI18n();
const router = useRouter();

// The record makes its queries once; taken apart, their refs unwrap in the
// template
const { entity, references, referrers, isLoading } = props.record;

const referrerList = computed(() => referrers.data.value?.referrers ?? []);

const target = (type: string, id: string) => ({
  url: router.resolve(props.locations.entityLocation(props.types, type, id))
    .href,
  list: opensAsList(props.types, type),
});

const view = computed(() =>
  detailConfig(t, props.type, references.list.value, referrerList.value, {
    titleOf: props.titleOf,
    target,
  })
);

const data = computed(() => {
  const current = entity.data.value;
  return current == null
    ? undefined
    : recordData({
        t,
        locale: locale.value,
        catalogDataset: props.catalogDataset,
        type: props.type,
        entity: current,
        refs: references.list.value,
        referrers: referrerList.value,
        referrerLocation: props.locations.referrerLocation,
        candidateLocation: (type: string, id: string) =>
          props.locations.valueLocation(props.types, type, id),
        titleOf: props.titleOf,
        failed: {
          refs: references.query.error.value != null,
          referrers: referrers.error.value != null,
        },
      });
});

// The References category pages its own list, so the view tells which is open
const slug = ref('');
</script>
