// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { useQuery } from '@tanstack/vue-query';
import { AxiosError } from 'axios';
import { computed, ref, toValue, type MaybeRef } from 'vue';
import { useAuth } from '../auth/store/auth';
import { catalogGet } from '../catalog/catalogApi';
import type { CatalogPage, CollectionSummary } from '../catalog/types';
import { isPastedUrl, type resolvePastedUrl } from './resolveUrl';

export const maxEntryQuery = 100;

export const maxCollectionQuery = 200;

export interface Entry {
  id: string;
  code?: string;
  title: string;
  kind?: string;
  datasetId: string;
  collectionId: string;
  datasetIds: string[];
  url?: string;
  point?: [number, number];
  match: 'code' | 'codePrefix' | 'title';
  closed: boolean;
}

export function entriesProblem(
  error: unknown
): 'entries-busy' | 'entries-unavailable' | undefined {
  if (!(error instanceof AxiosError) || error.response?.status !== 503)
    return undefined;
  const type: unknown = error.response.data?.type;
  if (typeof type !== 'string') return undefined;
  if (type.endsWith('/entries-busy') || type === 'entries-busy')
    return 'entries-busy';
  if (type.endsWith('/entries-unavailable') || type === 'entries-unavailable')
    return 'entries-unavailable';
  return undefined;
}

const isUnauthorized = (error: unknown) =>
  error instanceof AxiosError && error.response?.status === 401;

/** How many entries to ask for, and the one dataset to search in. */
export interface EntryScope {
  pagesize?: number;
  catalogDatasetId?: string;
}

export const searchEntries = async (
  q: string,
  lang: string,
  { pagesize = 20, catalogDatasetId }: EntryScope = {},
  signal?: AbortSignal,
  token?: string
) => {
  if (q.length > maxEntryQuery)
    throw new RangeError('Entry search queries cannot exceed 100 characters');
  return catalogGet<CatalogPage<Entry>>(
    '/entries',
    {
      q,
      lang,
      pagesize,
      ...(catalogDatasetId && { datasetId: catalogDatasetId }),
    },
    { signal, token }
  );
};

export const searchCollections = (
  q: string,
  lang: string,
  pagesize = 20,
  signal?: AbortSignal
) =>
  catalogGet<CatalogPage<CollectionSummary>>(
    '/collections',
    { q, lang, pagesize },
    { signal }
  );

export const entrySearchKey = (
  q: string,
  lang: string,
  scope: EntryScope,
  authenticated: boolean,
  subject: string | null
) => [
  'catalog',
  'entries',
  q,
  lang,
  scope.pagesize ?? 20,
  scope.catalogDatasetId ?? null,
  authenticated,
  subject,
];

export function useEntrySearch(
  q: MaybeRef<string>,
  lang: MaybeRef<string>,
  enabled: MaybeRef<boolean>,
  scope: MaybeRef<EntryScope> = {}
) {
  const auth = useAuth();
  // A token the catalog refused searches anonymously, under the anonymous
  // key, so the signed-in key never holds an anonymous answer
  const refused = ref<string | null>(null);
  const token = computed(() =>
    auth.accessToken != null && auth.accessToken !== refused.value
      ? auth.accessToken
      : undefined
  );
  return useQuery({
    queryKey: computed(() =>
      entrySearchKey(
        toValue(q),
        toValue(lang),
        toValue(scope),
        token.value != null,
        token.value != null ? auth.subject : null
      )
    ),
    queryFn: async ({ signal }) => {
      const sent = token.value;
      try {
        return await searchEntries(
          toValue(q),
          toValue(lang),
          toValue(scope),
          signal,
          sent
        );
      } catch (error) {
        if (sent != null && isUnauthorized(error)) refused.value = sent;
        throw error;
      }
    },
    enabled: computed(
      () => toValue(enabled) && toValue(q).length <= maxEntryQuery
    ),
    retry: (count, error) =>
      count < 1 && entriesProblem(error) === 'entries-busy',
    retryDelay: 1000,
  });
}

export function useCollectionSearch(
  q: MaybeRef<string>,
  lang: MaybeRef<string>,
  enabled: MaybeRef<boolean>,
  pagesize = 20
) {
  return useQuery({
    queryKey: computed(() => [
      'catalog',
      'collection-search',
      toValue(q),
      toValue(lang),
      pagesize,
    ]),
    queryFn: ({ signal }) =>
      searchCollections(toValue(q), toValue(lang), pagesize, signal),
    enabled: computed(() => {
      const text = toValue(q);
      return (
        toValue(enabled) &&
        text.length <= maxCollectionQuery &&
        !isPastedUrl(text)
      );
    }),
    retry: 1,
  });
}

export function groupedResults(
  entries: Entry[] | undefined,
  collections: CollectionSummary[],
  pastedUrl: ReturnType<typeof resolvePastedUrl>,
  error?: unknown
) {
  return {
    entries:
      entriesProblem(error) === 'entries-unavailable' ? undefined : entries,
    entriesError:
      error && entriesProblem(error) !== 'entries-unavailable'
        ? error
        : undefined,
    collections,
    pastedUrl,
  };
}
