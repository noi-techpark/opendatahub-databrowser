// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { useQuery } from '@tanstack/vue-query';
import { MaybeRef, computed, toValue } from 'vue';
import {
  fetchDataService,
  fetchDataset,
  fetchDatasetSummaries,
  fetchDistribution,
  loadDistributionSummaries,
  fetchTools,
} from './catalogApi';

// The catalog changes rarely, a short cache keeps the pages responsive
export const staleTime = 10 * 60 * 1000;

export const distributionQueryKey = (id: string | undefined) => [
  'catalog',
  'distribution',
  id,
];

export const useDistribution = (id: MaybeRef<string | undefined>) =>
  useQuery({
    queryKey: computed(() => distributionQueryKey(toValue(id))),
    queryFn: () => fetchDistribution(toValue(id) as string),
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

export const useDistributionSummaries = () =>
  useQuery({
    queryKey: ['catalog', 'distribution-summaries'],
    queryFn: loadDistributionSummaries,
    staleTime,
    retry: 1,
  });

export const useDataset = (id: MaybeRef<string | undefined>) =>
  useQuery({
    queryKey: computed(() => ['catalog', 'dataset', toValue(id)]),
    queryFn: () => fetchDataset(toValue(id) as string),
    enabled: computed(() => toValue(id) != null),
    staleTime,
    retry: 1,
  });

export const useDatasetSummaries = () =>
  useQuery({
    queryKey: ['catalog', 'dataset-summaries'],
    queryFn: fetchDatasetSummaries,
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
