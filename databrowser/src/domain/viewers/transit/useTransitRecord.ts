// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { skipToken, useInfiniteQuery, useQuery } from '@tanstack/vue-query';
import { storeToRefs } from 'pinia';
import { computed, watch, type Ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useCatalogContextStore } from '../../catalog/catalogContextStore';
import {
  failureOfError,
  minSearchLength,
  paths,
  requestUrl,
  querifyApi,
} from './api/querifyApi';
import type { ReferenceList, TypeDescriptor } from './api/types';
import { parseRecordId, type TransitRecordUrl } from './urlState';
import type { useTransitLocations } from './useTransitContext';

// A bare key's search takes the most hits a type gives, so a name match
// never pushes the key itself out
const resolveLimit = 50;

type RecordLocation = ReturnType<typeof useTransitLocations>['recordLocation'];

/**
 * The entity of the record route and what the service says about it: the
 * entity, its references a page at a time, its referrers. A record id that
 * is a bare key, as a feature of the map names it, is resolved first.
 */
export const useTransitRecord = (options: {
  catalogDataset: Ref<string>;
  // The types the graph has entities of, once it is read
  types: Ref<TypeDescriptor[] | undefined>;
  url: TransitRecordUrl;
  recordLocation: RecordLocation;
}) => {
  const { catalogDataset, types, url } = options;
  const { recordId } = storeToRefs(useCatalogContextStore());

  const entityRef = computed(() =>
    recordId.value == null ? undefined : parseRecordId(recordId.value)
  );

  const type = computed(() =>
    types.value?.find((x) => x.name === entityRef.value?.type)
  );

  // Asked once the type is known, so a bare key asks nothing of its own
  const node = computed(() =>
    type.value == null ? undefined : entityRef.value
  );

  const resolve = useBareKey(options, recordId, type);

  const entity = useQuery(() => {
    const current = node.value;
    return {
      queryKey: ['querify', catalogDataset.value, 'entity', current],
      queryFn:
        current == null
          ? skipToken
          : () =>
              querifyApi.entity(catalogDataset.value, current.type, current.id),
      retry: false,
    };
  });

  const references = useReferencePages(catalogDataset, node, url);

  const referrers = useQuery(() => {
    const current = node.value;
    return {
      queryKey: ['querify', catalogDataset.value, 'referrers', current],
      queryFn:
        current == null
          ? skipToken
          : () =>
              querifyApi.referrers(
                catalogDataset.value,
                current.type,
                current.id
              ),
      retry: false,
    };
  });

  return {
    recordId,
    entityRef,
    type,
    resolving: computed(() => resolve.isFetching.value),
    entity,
    references,
    referrers,
    notFound: computed(
      () =>
        entity.error.value != null &&
        failureOfError(entity.error.value) === 'not-found'
    ),
    isLoading: computed(
      () =>
        entity.isPending.value ||
        references.query.isPending.value ||
        referrers.isPending.value
    ),
    request: computed(() =>
      entityRef.value == null
        ? ''
        : requestUrl(
            paths.entity(
              catalogDataset.value,
              entityRef.value.type,
              entityRef.value.id
            )
          )
    ),
  };
};

/** Finds a bare key through the service's search and replaces the route with the entity it names. */
const useBareKey = (
  options: {
    catalogDataset: Ref<string>;
    types: Ref<TypeDescriptor[] | undefined>;
    recordLocation: RecordLocation;
  },
  recordId: Ref<string | undefined>,
  type: Ref<TypeDescriptor | undefined>
) => {
  const route = useRoute();
  const router = useRouter();
  const { catalogDataset, types, recordLocation } = options;

  const bareKey = computed(() =>
    types.value != null &&
    type.value == null &&
    recordId.value != null &&
    recordId.value.length >= minSearchLength
      ? recordId.value
      : undefined
  );

  const resolve = useQuery(() => {
    const key = bareKey.value;
    return {
      queryKey: ['querify', catalogDataset.value, 'key', key],
      queryFn:
        key == null
          ? skipToken
          : () => querifyApi.search(catalogDataset.value, key, resolveLimit),
      retry: false,
    };
  });

  // Immediate: a remount finds the answer already in the cache
  watch(
    () => resolve.data.value,
    (result) => {
      const hits =
        result?.hits.filter((hit) => hit.id === recordId.value) ?? [];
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

  return resolve;
};

/**
 * A node's references, a page at a time; its reference columns come on the
 * first. The address names how many pages are shown, so a reload, a shared
 * link or Back shows exactly those; a failed page waits for Retry.
 */
const useReferencePages = (
  catalogDataset: Ref<string>,
  node: Ref<{ type: string; id: string } | undefined>,
  url: TransitRecordUrl
) => {
  const query = useInfiniteQuery(() => {
    const current = node.value;
    return {
      queryKey: ['querify', catalogDataset.value, 'refs', current],
      queryFn:
        current == null
          ? skipToken
          : ({ pageParam }: { pageParam: string | undefined }) =>
              querifyApi.refs(
                catalogDataset.value,
                current.type,
                current.id,
                pageParam
              ),
      initialPageParam: undefined as string | undefined,
      getNextPageParam: (page: ReferenceList) => page.next,
      retry: false,
    };
  });

  const shown = computed(() => url.state.value.refpages);
  const loaded = computed(() => query.data.value?.pages.length ?? 0);

  watch(
    () => [
      shown.value,
      loaded.value,
      query.hasNextPage.value,
      query.isFetching.value,
    ],
    () => {
      if (
        loaded.value > 0 &&
        loaded.value < shown.value &&
        query.hasNextPage.value &&
        !query.isFetching.value &&
        !query.isFetchNextPageError.value
      ) {
        query.fetchNextPage();
      }
    },
    { immediate: true }
  );

  return {
    query,
    list: computed(
      () =>
        query.data.value?.pages
          .slice(0, shown.value)
          .flatMap((page) => page.refs) ?? []
    ),
    // More pages than shown are loaded or can be
    hasMore: computed(
      () => query.hasNextPage.value || loaded.value > shown.value
    ),
    showMore: () => url.set({ refpages: shown.value + 1 }),
  };
};

export type TransitRecord = ReturnType<typeof useTransitRecord>;
