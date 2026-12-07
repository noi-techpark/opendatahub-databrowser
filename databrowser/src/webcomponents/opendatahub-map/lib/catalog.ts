// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type {
  CollectionDetail,
  CollectionSummary,
  DatasetDetail,
  Tool,
} from './types';

export class CatalogError extends Error {
  constructor(
    message: string,
    readonly status?: number
  ) {
    super(message);
  }
}

type Fetcher = (
  input: string,
  init?: { signal?: AbortSignal }
) => Promise<Response>;

// Read-only client of the catalog's public API. Results are cached for the life of the element.
export class CatalogClient {
  private readonly base: string;
  private readonly cache = new Map<string, Promise<unknown>>();

  constructor(
    baseUrl: string,
    private readonly fetcher: Fetcher = (input, init) => fetch(input, init)
  ) {
    const trimmed = baseUrl.replace(/\/+$/, '');
    this.base = trimmed.endsWith('/v1') ? trimmed : `${trimmed}/v1`;
  }

  private get<T>(path: string): Promise<T> {
    const cached = this.cache.get(path);
    if (cached) return cached as Promise<T>;
    const request = this.request<T>(path);
    this.cache.set(path, request);
    request.catch(() => this.cache.delete(path));
    return request;
  }

  private async request<T>(path: string): Promise<T> {
    let response: Response;
    try {
      response = await this.fetcher(`${this.base}${path}`);
    } catch (error) {
      throw new CatalogError(
        error instanceof Error ? error.message : 'network error'
      );
    }
    if (!response.ok)
      throw new CatalogError(`${response.status} ${path}`, response.status);
    return (await response.json()) as T;
  }

  async collections(): Promise<CollectionSummary[]> {
    const items: CollectionSummary[] = [];
    let pagenumber = 1;
    let totalPages = 1;
    do {
      const query = new URLSearchParams({
        pagenumber: String(pagenumber),
        pagesize: '200',
      });
      const page = await this.get<{
        items: CollectionSummary[];
        totalPages: number;
      }>(`/collections?${query.toString()}`);
      items.push(...page.items);
      totalPages = page.totalPages;
      pagenumber += 1;
    } while (pagenumber <= totalPages);
    return items;
  }

  collection(id: string) {
    return this.get<CollectionDetail>(`/collections/${encodeURIComponent(id)}`);
  }

  dataset(id: string) {
    return this.get<DatasetDetail>(`/datasets/${encodeURIComponent(id)}`);
  }

  async tools(): Promise<Tool[]> {
    const list = await this.get<{ items: Tool[] }>('/tools');
    return list.items;
  }
}

const shared = new Map<string, CatalogClient>();

// One client per catalog, so that the map and the collection list of a composite share the cache.
export function sharedClient(baseUrl: string): CatalogClient {
  const key = baseUrl.replace(/\/+$/, '');
  let client = shared.get(key);
  if (!client) {
    client = new CatalogClient(key);
    shared.set(key, client);
  }
  return client;
}
