// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import axios from 'axios';
import { catalogApiUrl } from '../../config/utils';
import { toError } from '../utils/convertError';
import { listedStandards } from './viewerLookup';
import {
  CatalogPage,
  CatalogTool,
  DataService,
  Dataset,
  DatasetSummary,
  Distribution,
  DistributionSummary,
} from './types';

// The catalog is public, reads are anonymous and carry no credentials
const catalogClient = axios.create({ baseURL: catalogApiUrl });

export const listedLifecycles = ['beta', 'supported', 'deprecated'];

const PAGE_SIZE = 200;

type QueryParams = Record<string, string | number | string[] | undefined>;

const toSearchParams = (params: QueryParams): URLSearchParams => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value == null) {
      continue;
    }
    for (const entry of Array.isArray(value) ? value : [value]) {
      search.append(key, String(entry));
    }
  }
  return search;
};

export const catalogGet = async <T>(
  path: string,
  params: QueryParams = {},
  options: { signal?: AbortSignal; token?: string } = {}
): Promise<T> => {
  try {
    const response = await catalogClient.get<T>(path, {
      params: toSearchParams(params),
      signal: options.signal,
      headers: options.token
        ? { Authorization: `Bearer ${options.token}` }
        : undefined,
    });
    return response.data;
  } catch (err) {
    throw toError(err);
  }
};

const getAllPages = async <T>(
  path: string,
  params: QueryParams
): Promise<T[]> => {
  const items: T[] = [];
  let pagenumber = 1;
  let totalPages = 1;
  do {
    const page: CatalogPage<T> = await catalogGet<CatalogPage<T>>(path, {
      ...params,
      pagenumber,
      pagesize: PAGE_SIZE,
    });
    items.push(...page.items);
    totalPages = page.totalPages;
    pagenumber += 1;
  } while (pagenumber <= totalPages);
  return items;
};

export const fetchDistribution = (id: string) =>
  catalogGet<Distribution>(`/distributions/${encodeURIComponent(id)}`);

export const fetchDataService = (id: string) =>
  catalogGet<DataService>(`/data-services/${encodeURIComponent(id)}`);

export const fetchTools = async () =>
  (await catalogGet<{ items: CatalogTool[] }>('/tools')).items;

export const fetchDistributionSummaries = (params: QueryParams = {}) =>
  getAllPages<DistributionSummary>('/distributions', {
    standard: [...listedStandards()],
    lifecycle: listedLifecycles,
    ...params,
  });

export const fetchAllDistributionSummaries = () =>
  getAllPages<DistributionSummary>('/distributions', {
    lifecycle: listedLifecycles,
  });

export const fetchAllDatasetSummaries = () =>
  getAllPages<DatasetSummary>('/datasets', {});

export const fetchDatasetSummaries = () =>
  getAllPages<DatasetSummary>('/datasets', {
    standard: [...listedStandards()],
  });

export const fetchDataset = (id: string) =>
  catalogGet<Dataset>(`/datasets/${encodeURIComponent(id)}`);

let distributionSummaries: Promise<DistributionSummary[]> | undefined;

// One shared request for the whole list: the selector, the legacy route
// lookup and the view migration all read it
export const loadDistributionSummaries = () => {
  distributionSummaries ??= fetchDistributionSummaries().catch((err) => {
    distributionSummaries = undefined;
    throw err;
  });
  return distributionSummaries;
};

const catalogOrigin = () => catalogApiUrl.replace(/\/v\d+$/, '');

export const catalogDatasetUrl = (datasetId: string): string =>
  `${catalogOrigin()}/datasets/${encodeURIComponent(datasetId)}`;

export const catalogDistributionUrl = (distributionId: string): string =>
  `${catalogOrigin()}/distributions/${encodeURIComponent(distributionId)}`;
