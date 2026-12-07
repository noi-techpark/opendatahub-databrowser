// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { useQuery } from '@tanstack/vue-query';
import {
  fetchAllCollectionSummaries,
  fetchAllCatalogDatasetSummaries,
} from '../catalog/catalogApi';
import { staleTime } from '../catalog/useCatalog';

// The home resolves URLs and draws layers of every standard, not only of
// those the databrowser has a viewer for
export const useAllCatalogDatasetSummaries = () =>
  useQuery({
    queryKey: ['catalog', 'home', 'catalog-dataset-summaries'],
    queryFn: fetchAllCatalogDatasetSummaries,
    staleTime,
    retry: 1,
  });

export const useAllCollectionSummaries = () =>
  useQuery({
    queryKey: ['catalog', 'home', 'collection-summaries'],
    queryFn: fetchAllCollectionSummaries,
    staleTime,
    retry: 1,
  });
