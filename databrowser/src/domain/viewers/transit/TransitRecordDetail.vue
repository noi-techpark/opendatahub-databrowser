<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- One entity through the content detail: a configuration generated from
the descriptor, one category each for the entity, its references, its
referrers, its lenses and its XML, with the left rail of categories and the
category in the hash -->
<template>
  <div class="flex md:overflow-y-auto" data-test="transit-detail">
    <MainAndSubCategories
      :data="data"
      :categories="categories"
      :sub-categories="subCategories"
      :current-category="currentCategory"
      :slug="slug"
      :show-edit-hint="false"
      :editable="false"
    />
  </div>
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
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import ButtonCustom from '@/components/button/ButtonCustom.vue';
import { Size } from '@/components/button/types';
import ContentAlignmentX from '@/components/content/ContentAlignmentX.vue';
import MainAndSubCategories from '../../datasets/ui/common/MainAndSubCategories.vue';
import { computeSingleRecordCategories } from '../../datasets/ui/common/load/singleRecordCategories';
import { computeSingleRecordCurrentCategory } from '../../datasets/ui/common/load/singleRecordCurrentCategories';
import { useComputeSingleRecordSlugWithRouter } from '../../datasets/ui/common/load/singleRecordSlug';
import { computeSingleRecordSubcategories } from '../../datasets/ui/common/load/singleRecordSubcategories';
import { failureOfError } from './api/transitGraphApi';
import type { TypeDescriptor } from './api/types';
import { detailConfig, recordData } from './detailConfig';
import TransitFailure from './TransitFailure.vue';
import type { useTransitLocations } from './useTransitGraph';
import { opensAsList } from './useTransitGraph';
import type { TransitRecord } from './useTransitRecord';

const props = defineProps<{
  record: TransitRecord;
  // The record's type, once the record route names one of the graph
  type: TypeDescriptor;
  distribution: string;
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
        distribution: props.distribution,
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

const { slug } = useComputeSingleRecordSlugWithRouter(view);
const categories = computed(() =>
  computeSingleRecordCategories(view.value, false)
);
const currentCategory = computed(() =>
  computeSingleRecordCurrentCategory(categories.value, slug.value)
);
const subCategories = computed(() =>
  computeSingleRecordSubcategories(isLoading.value, currentCategory.value)
);
</script>
