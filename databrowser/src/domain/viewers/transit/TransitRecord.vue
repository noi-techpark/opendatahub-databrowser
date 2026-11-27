<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- One entity of the graph through the content detail: a configuration
generated from the descriptor, rendered with its left rail of categories,
the category in the hash -->
<template>
  <ContentDivider />
  <nav
    class="bg-gray-50 text-sm"
    :aria-label="t('viewers.transit.record.navigation')"
    data-test="transit-record-navigation"
  >
    <div class="overflow-x-auto whitespace-nowrap">
      <ContentAlignmentX class="flex items-center">
        <ButtonLink
          variant="ghost"
          size="xs"
          class="mr-2 flex h-6 shrink-0 items-center bg-white px-3 py-1 md:mr-9"
          :to="back"
          data-test="record-back"
        >
          <IconStrokedArrowDown
            class="mr-1 -ml-1 size-5 rotate-90 stroke-current"
            aria-hidden="true"
          />
          {{ type?.title ?? t('datasets.navigation.tableView') }}
        </ButtonLink>
        <TabLink
          :label="t('datasets.navigation.detailView')"
          :to="viewLocation(false)"
          :active="!raw"
          :aria-current="raw ? undefined : 'page'"
        />
        <TabLink
          :label="t('datasets.navigation.rawView')"
          :to="viewLocation(true)"
          :active="raw"
          :aria-current="raw ? 'page' : undefined"
          data-test="transit-raw-tab"
        />
      </ContentAlignmentX>
    </div>
  </nav>
  <ContentDivider />

  <TransitGraphState
    v-if="graph.data.value == null"
    :error="graph.error.value"
    :loading="graph.isPending.value"
    @retry="graph.refetch()"
  />
  <template v-else>
    <TransitVersionBar :version="graph.data.value" />
    <ContentDivider />
    <ContentAlignmentX
      v-if="type == null && resolve.isFetching.value"
      role="status"
      class="animate-pulse py-6 text-sm text-gray-700"
    >
      {{ t('viewers.transit.record.resolving') }}
    </ContentAlignmentX>
    <ContentAlignmentX
      v-else-if="type == null || notFound"
      class="flex flex-col gap-2 py-6"
      data-test="transit-record-missing"
    >
      <h2 class="font-semibold">
        {{
          type == null
            ? t('viewers.transit.record.unknown', {
                id: recordId ?? '',
                version: graph.data.value.version,
              })
            : t('viewers.transit.record.missing', {
                type: type.title,
                id: entityRef?.id ?? '',
                version: graph.data.value.version,
              })
        }}
      </h2>
      <p class="max-w-2xl text-sm text-gray-700">
        {{ t('viewers.transit.record.missingHint') }}
      </p>
    </ContentAlignmentX>
    <ContentAlignmentX v-else-if="entity.error.value" class="py-6">
      <TransitFailure
        :failure="failureOfError(entity.error.value)"
        :message="entity.error.value.message"
        @retry="entity.refetch()"
      />
    </ContentAlignmentX>
    <ContentAlignmentX
      v-else-if="raw"
      class="flex flex-col gap-3 py-4"
      data-test="transit-raw"
    >
      <code class="block rounded-sm bg-gray-50 p-3 font-mono text-sm break-all"
        >GET {{ request }}</code
      >
      <pre
        class="max-h-[60vh] overflow-auto rounded-sm border border-gray-300 bg-white p-3 font-mono text-xs"
        >{{ JSON.stringify(entity.data.value, null, 2) }}</pre>
    </ContentAlignmentX>
    <template v-else>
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
          v-if="refs.isFetchNextPageError.value"
          :failure="failureOfError(refs.error.value)"
          :message="refs.error.value?.message"
          data-test="transit-more-references-failed"
          @retry="refs.fetchNextPage()"
        />
        <ButtonCustom
          v-else-if="
            refs.hasNextPage.value || refPages > url.state.value.refpages
          "
          :size="Size.xs"
          class="px-3 py-1.5"
          :disabled="refs.isFetchingNextPage.value"
          data-test="transit-more-references"
          @click="url.set({ refpages: url.state.value.refpages + 1 })"
        >
          {{ t('viewers.transit.detail.moreReferences') }}
        </ButtonCustom>
      </ContentAlignmentX>
    </template>
  </template>
</template>

<script setup lang="ts">
import { toQueryRecord } from '@odh/design-system/url-state';
import { skipToken, useInfiniteQuery, useQuery } from '@tanstack/vue-query';
import { storeToRefs } from 'pinia';
import { computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import ButtonCustom from '@/components/button/ButtonCustom.vue';
import ButtonLink from '@/components/button/ButtonLink.vue';
import { Size } from '@/components/button/types';
import ContentAlignmentX from '@/components/content/ContentAlignmentX.vue';
import ContentDivider from '@/components/content/ContentDivider.vue';
import IconStrokedArrowDown from '@/components/svg/IconStrokedArrowDown.vue';
import TabLink from '@/components/tab/TabLink.vue';
import { useCatalogContextStore } from '../../catalog/catalogContextStore';
import { computeCatalogTableLocation } from '../../catalog/catalogLocation';
import MainAndSubCategories from '../../datasets/ui/common/MainAndSubCategories.vue';
import { computeSingleRecordCategories } from '../../datasets/ui/common/load/singleRecordCategories';
import { computeSingleRecordCurrentCategory } from '../../datasets/ui/common/load/singleRecordCurrentCategories';
import { useComputeSingleRecordSlugWithRouter } from '../../datasets/ui/common/load/singleRecordSlug';
import { computeSingleRecordSubcategories } from '../../datasets/ui/common/load/singleRecordSubcategories';
import { useTableViewRouteQueryStore } from '../../datasets/ui/tableView/tableViewRouteQueryStore';
import {
  failureOfError,
  minSearchLength,
  paths,
  requestUrl,
  transitGraphApi,
} from './api/transitGraphApi';
import type { ReferenceList } from './api/types';
import { detailConfig, recordData } from './detailConfig';
import TransitFailure from './TransitFailure.vue';
import TransitGraphState from './TransitGraphState.vue';
import TransitVersionBar from './TransitVersionBar.vue';
import {
  opensAsList,
  useDistributionId,
  useGraphVersion,
  useTransitLocations,
} from './useTransitGraph';
import {
  parseRecordId,
  transitRecordSchema,
  useTransitRecordUrl,
} from './urlState';

const { t, locale } = useI18n();
const route = useRoute();
const router = useRouter();
const distribution = useDistributionId();
const { graph, present, titleOf } = useGraphVersion(distribution);
const {
  recordLocation,
  referrerLocation,
  listLocation,
  entityLocation,
  valueLocation,
} = useTransitLocations(distribution);
const { recordId } = storeToRefs(useCatalogContextStore());

const url = useTransitRecordUrl();
const raw = computed(() => url.state.value.raw);

const viewLocation = (rawView: boolean) => ({
  query: toQueryRecord(
    transitRecordSchema.write({ raw: rawView }, route.fullPath.split('?')[1])
  ),
  hash: rawView ? '' : route.hash,
});

const entityRef = computed(() =>
  recordId.value == null ? undefined : parseRecordId(recordId.value)
);

const type = computed(() =>
  present.value.find((x) => x.name === entityRef.value?.type)
);

// A record id that is a bare key, as a feature of the map names it, is
// found through the service's search, which takes an exact key as a hit;
// the most hits a type gives, so a name match never pushes the key out
const resolveLimit = 50;

const bareKey = computed(() =>
  graph.data.value != null &&
  type.value == null &&
  recordId.value != null &&
  recordId.value.length >= minSearchLength
    ? recordId.value
    : undefined
);

const resolve = useQuery(() => {
  const key = bareKey.value;
  return {
    queryKey: ['transit-graph', distribution.value, 'key', key],
    queryFn:
      key == null
        ? skipToken
        : () => transitGraphApi.search(distribution.value, key, resolveLimit),
    retry: false,
  };
});

// Immediate: a remount finds the answer already in the cache
watch(
  () => resolve.data.value,
  (result) => {
    const hits = result?.hits.filter((hit) => hit.id === recordId.value) ?? [];
    if (hits.length === 1) {
      router.replace({
        ...recordLocation(hits[0].type, hits[0].id),
        query: route.query,
        hash: route.hash,
      });
    }
  },
  { immediate: true }
);

const queryOf = <T,>(
  part: string,
  read: (d: string, type: string, id: string) => Promise<T>
) =>
  useQuery(() => {
    const ref = type.value == null ? undefined : entityRef.value;
    return {
      queryKey: ['transit-graph', distribution.value, part, ref],
      queryFn:
        ref == null
          ? skipToken
          : () => read(distribution.value, ref.type, ref.id),
      retry: false,
    };
  });

const entity = queryOf('entity', transitGraphApi.entity);

// A node's references come a page at a time; its reference columns on the
// first
const refs = useInfiniteQuery(() => {
  const ref = type.value == null ? undefined : entityRef.value;
  return {
    queryKey: ['transit-graph', distribution.value, 'refs', ref],
    queryFn:
      ref == null
        ? skipToken
        : ({ pageParam }: { pageParam: string | undefined }) =>
            transitGraphApi.refs(
              distribution.value,
              ref.type,
              ref.id,
              pageParam
            ),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page: ReferenceList) => page.next,
    retry: false,
  };
});

// The address names how many pages are shown, so a reload, a shared link or
// Back shows exactly those; a failed page waits for Retry
const refPages = computed(() => refs.data.value?.pages.length ?? 0);
watch(
  () => [
    url.state.value.refpages,
    refPages.value,
    refs.hasNextPage.value,
    refs.isFetching.value,
  ],
  () => {
    if (
      refPages.value > 0 &&
      refPages.value < url.state.value.refpages &&
      refs.hasNextPage.value &&
      !refs.isFetching.value &&
      !refs.isFetchNextPageError.value
    ) {
      refs.fetchNextPage();
    }
  },
  { immediate: true }
);

const refList = computed(
  () =>
    refs.data.value?.pages
      .slice(0, url.state.value.refpages)
      .flatMap((page) => page.refs) ?? []
);

const referrers = queryOf('referrers', transitGraphApi.referrers);

const notFound = computed(
  () =>
    entity.error.value != null &&
    failureOfError(entity.error.value) === 'not-found'
);

const target = (type: string, id: string) => {
  const types = graph.data.value?.types ?? [];
  return {
    url: router.resolve(entityLocation(types, type, id)).href,
    list: opensAsList(types, type),
  };
};

const view = computed(() =>
  type.value == null
    ? undefined
    : detailConfig(
        t,
        type.value,
        refList.value,
        referrers.data.value?.referrers ?? [],
        { titleOf, target }
      )
);

const data = computed(() => {
  const current = entity.data.value;
  return current == null || type.value == null
    ? undefined
    : recordData({
        t,
        locale: locale.value,
        distribution: distribution.value,
        type: type.value,
        entity: current,
        refs: refList.value,
        referrers: referrers.data.value?.referrers ?? [],
        referrerLocation,
        candidateLocation: (target: string, id: string) =>
          valueLocation(graph.data.value?.types ?? [], target, id),
        titleOf,
        failed: {
          refs: refs.error.value != null,
          referrers: referrers.error.value != null,
        },
      });
});

const isLoading = computed(
  () =>
    entity.isPending.value || refs.isPending.value || referrers.isPending.value
);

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

const request = computed(() =>
  entityRef.value == null
    ? ''
    : requestUrl(
        paths.entity(
          distribution.value,
          entityRef.value.type,
          entityRef.value.id
        )
      )
);

// Back to the list as it was when it shows this type, else to the type's tab
const { routeQuery } = storeToRefs(useTableViewRouteQueryStore());
const back = computed(() =>
  routeQuery.value.tab === entityRef.value?.type
    ? computeCatalogTableLocation(distribution.value, routeQuery.value)
    : listLocation({ tab: entityRef.value?.type })
);
</script>
