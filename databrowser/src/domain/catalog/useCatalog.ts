// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { useQuery } from '@tanstack/vue-query';
import { MaybeRef, computed, toValue } from 'vue';
import {
  fetchDataService,
  fetchCollection,
  fetchCollectionSummaries,
  fetchCatalogDataset,
  loadCatalogDatasetSummaries,
  fetchTools,
} from './catalogApi';

// The catalog changes rarely, a short cache keeps the pages responsive
export const staleTime = 10 * 60 * 1000;

export const catalogDatasetQueryKey = (id: string | undefined) => [
  'catalog',
  'catalogDataset',
  id,
];

export const useCatalogDataset = (id: MaybeRef<string | undefined>) =>
  useQuery({
    queryKey: computed(() => catalogDatasetQueryKey(toValue(id))),
    queryFn: () => fetchCatalogDataset(toValue(id) as string),
    enabled: computed(() => toValue(id) != null),
    staleTime,
    retry: 1,
  });

export const useDataService = (id: MaybeRef<string | undefined>) =>
  useQuery({
    queryKey: computed(() => ['catalog', 'data-service', toValue(id)]),
    queryFn: () => fetchDataService(toValue(id) as string),
    enabled: computed(() => toValue(id) != null),
    staleTime,
    retry: 1,
  });

export const useCatalogDatasetSummaries = () =>
  useQuery({
    queryKey: ['catalog', 'catalog-dataset-summaries'],
    queryFn: loadCatalogDatasetSummaries,
    staleTime,
    retry: 1,
  });

export const useCollection = (id: MaybeRef<string | undefined>) =>
  useQuery({
    queryKey: computed(() => ['catalog', 'collection', toValue(id)]),
    queryFn: () => fetchCollection(toValue(id) as string),
    enabled: computed(() => toValue(id) != null),
    staleTime,
    retry: 1,
  });

export const useCollectionSummaries = () =>
  useQuery({
    queryKey: ['catalog', 'collection-summaries'],
    queryFn: fetchCollectionSummaries,
    staleTime,
    retry: 1,
  });

export const useTools = () =>
  useQuery({
    queryKey: ['catalog', 'tools'],
    queryFn: fetchTools,
    staleTime,
    retry: 1,
  });
