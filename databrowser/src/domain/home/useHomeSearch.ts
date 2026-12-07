// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { computed, type Ref } from 'vue';
import { pickLocalized } from '../catalog/localized';
import { CatalogPage } from '../catalog/routeNames';
import type { CatalogDatasetSummary } from '../catalog/types';
import {
  useAllCollectionSummaries,
  useAllCatalogDatasetSummaries,
} from './catalog';
import { searchCatalogDatasets } from './catalogDatasetSearch';
import {
  isPastedUrl,
  resolvePastedUrl,
  type PastedUrlTarget,
} from './resolveUrl';
import {
  entriesProblem,
  groupedResults,
  maxCollectionQuery,
  useCollectionSearch,
  useEntrySearch,
  type Entry,
} from './search';

export type SearchAction =
  | { kind: 'entry'; entry: Entry }
  | { kind: 'collection'; collectionId: string }
  | { kind: 'catalogDataset'; catalogDatasetId: string }
  | { kind: 'location'; location: PastedUrlTarget['location'] }
  | { kind: 'live'; catalogDatasetId: string };

export interface SearchOption {
  key: string;
  title: string;
  detail: string;
  action: SearchAction;
}

export type SearchGroupKey = 'entries' | 'collections' | 'datasets' | 'url';

export interface SearchGroup {
  key: SearchGroupKey;
  options: SearchOption[];
}

// What a pasted URL opens, for the hint above its options
export type UrlResolution = 'table' | 'record' | 'live' | 'chooser';

export type UrlState = 'loading' | 'unknown' | 'failed';

export type EntriesState = 'busy' | 'failed';

export function useHomeSearch(query: Ref<string>, language: Ref<string>) {
  const pasted = computed(() => isPastedUrl(query.value));
  const typed = computed(() => query.value !== '' && !pasted.value);
  const entries = useEntrySearch(query, language, typed);
  const collections = useCollectionSearch(query, language, typed);
  const summaries = useAllCatalogDatasetSummaries();
  const collectionSummaries = useAllCollectionSummaries();

  const catalogDatasetTitle = (d: CatalogDatasetSummary) =>
    pickLocalized(d.title, language.value) ?? d.id;

  const titleOfId = (id: string) => {
    const summary = summaries.data.value?.find((d) => d.id === id);
    return summary == null ? id : catalogDatasetTitle(summary);
  };

  const resolved = computed(() =>
    pasted.value && summaries.data.value != null
      ? resolvePastedUrl(query.value, summaries.data.value)
      : undefined
  );

  const results = computed(() =>
    groupedResults(
      entries.data.value?.items,
      collections.data.value?.items ?? [],
      resolved.value,
      entries.error.value
    )
  );

  const urlOptions = computed((): SearchOption[] => {
    const url = results.value.pastedUrl;
    if (url == null) return [];
    if (url.kind === 'live')
      return [
        {
          key: `live:${url.catalogDataset.id}`,
          title: catalogDatasetTitle(url.catalogDataset),
          detail: url.catalogDataset.id,
          action: { kind: 'live', catalogDatasetId: url.catalogDataset.id },
        },
      ];
    const targets = url.kind === 'match' ? [url] : url.targets;
    return targets.map(({ catalogDataset, location }) => ({
      key: `url:${catalogDataset.id}`,
      title: catalogDatasetTitle(catalogDataset),
      detail: catalogDataset.id,
      action: { kind: 'location', location },
    }));
  });

  const urlResolution = computed((): UrlResolution | undefined => {
    const url = results.value.pastedUrl;
    if (url == null || url.kind === 'live' || url.kind === 'chooser')
      return url?.kind;
    return url.location.name === CatalogPage.RECORD ? 'record' : 'table';
  });

  const groups = computed((): SearchGroup[] => {
    const entryOptions = (results.value.entries ?? []).map((entry) => ({
      key: `entry:${entry.datasetId}:${entry.id}`,
      title: entry.title || entry.code || entry.id,
      detail: [entry.code ?? entry.id, entry.kind, titleOfId(entry.datasetId)]
        .filter((part) => part)
        .join(' · '),
      action: { kind: 'entry' as const, entry },
    }));
    const collectionOptions = results.value.collections.map((collection) => ({
      key: `collection:${collection.id}`,
      title:
        pickLocalized(collection.detail, language.value)?.title ??
        collection.id,
      detail:
        pickLocalized(collection.detail, language.value)?.description ?? '',
      action: { kind: 'collection' as const, collectionId: collection.id },
    }));
    const collectionTitle = (id: string) => {
      const collection = collectionSummaries.data.value?.find(
        (d) => d.id === id
      );
      return collection == null
        ? id
        : (pickLocalized(collection.detail, language.value)?.title ?? id);
    };
    const catalogDatasetOptions = typed.value
      ? searchCatalogDatasets(
          summaries.data.value ?? [],
          query.value,
          language.value
        ).map((catalogDataset) => ({
          key: `catalogDataset:${catalogDataset.id}`,
          title: catalogDatasetTitle(catalogDataset),
          detail: `${catalogDataset.id} · ${collectionTitle(catalogDataset.collectionId)}`,
          action: {
            kind: 'catalogDataset' as const,
            catalogDatasetId: catalogDataset.id,
          },
        }))
      : [];
    return [
      { key: 'url' as const, options: urlOptions.value },
      { key: 'collections' as const, options: collectionOptions },
      { key: 'datasets' as const, options: catalogDatasetOptions },
      { key: 'entries' as const, options: entryOptions },
    ].filter((group) => group.options.length > 0);
  });

  const entriesState = computed((): EntriesState | undefined => {
    const error = results.value.entriesError;
    if (error == null) return undefined;
    return entriesProblem(error) === 'entries-busy' ? 'busy' : 'failed';
  });

  const urlState = computed((): UrlState | undefined => {
    if (!pasted.value) return undefined;
    if (summaries.isError.value) return 'failed';
    if (summaries.data.value == null) return 'loading';
    return resolved.value == null ? 'unknown' : undefined;
  });

  const loading = computed(
    () => entries.isLoading.value || collections.isLoading.value
  );

  return {
    groups,
    urlResolution,
    entriesState,
    collectionsFailed: collections.isError,
    urlState,
    loading,
    tooLong: computed(
      () => typed.value && query.value.length > maxCollectionQuery
    ),
    retryEntries: () => entries.refetch(),
  };
}
