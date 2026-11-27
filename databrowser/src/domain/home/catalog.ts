// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { useQuery } from '@tanstack/vue-query';
import {
  fetchAllDatasetSummaries,
  fetchAllDistributionSummaries,
} from '../catalog/catalogApi';
import { staleTime } from '../catalog/useCatalog';

// The home resolves URLs and draws layers of every standard, not only of
// those the databrowser has a viewer for
export const useAllDistributionSummaries = () =>
  useQuery({
    queryKey: ['catalog', 'home', 'distribution-summaries'],
    queryFn: fetchAllDistributionSummaries,
    staleTime,
    retry: 1,
  });

export const useAllDatasetSummaries = () =>
  useQuery({
    queryKey: ['catalog', 'home', 'dataset-summaries'],
    queryFn: fetchAllDatasetSummaries,
    staleTime,
    retry: 1,
  });
