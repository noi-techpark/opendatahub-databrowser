// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { computed, type Ref } from 'vue';
import { pickLocalized } from '../catalog/localized';
import { CatalogPage } from '../catalog/routeNames';
import type { DistributionSummary } from '../catalog/types';
import { useAllDatasetSummaries, useAllDistributionSummaries } from './catalog';
import { searchDistributions } from './distributionSearch';
import {
  isPastedUrl,
  resolvePastedUrl,
  type PastedUrlTarget,
} from './resolveUrl';
import {
  entriesProblem,
  groupedResults,
  maxDatasetQuery,
  useDatasetSearch,
  useEntrySearch,
  type Entry,
} from './search';

export type SearchAction =
  | { kind: 'entry'; entry: Entry }
  | { kind: 'dataset'; datasetId: string }
  | { kind: 'distribution'; distributionId: string }
  | { kind: 'location'; location: PastedUrlTarget['location'] }
  | { kind: 'live'; distributionId: string };

export interface SearchOption {
  key: string;
  title: string;
  detail: string;
  action: SearchAction;
}

export type SearchGroupKey = 'entries' | 'datasets' | 'distributions' | 'url';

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
  const datasets = useDatasetSearch(query, language, typed);
  const summaries = useAllDistributionSummaries();
  const datasetSummaries = useAllDatasetSummaries();

  const distributionTitle = (d: DistributionSummary) =>
    pickLocalized(d.title, language.value) ?? d.id;

  const titleOfId = (id: string) => {
    const summary = summaries.data.value?.find((d) => d.id === id);
    return summary == null ? id : distributionTitle(summary);
  };

  const resolved = computed(() =>
    pasted.value && summaries.data.value != null
      ? resolvePastedUrl(query.value, summaries.data.value)
      : undefined
  );

  const results = computed(() =>
    groupedResults(
      entries.data.value?.items,
      datasets.data.value?.items ?? [],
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
          key: `live:${url.distribution.id}`,
          title: distributionTitle(url.distribution),
          detail: url.distribution.id,
          action: { kind: 'live', distributionId: url.distribution.id },
        },
      ];
    const targets = url.kind === 'match' ? [url] : url.targets;
    return targets.map(({ distribution, location }) => ({
      key: `url:${distribution.id}`,
      title: distributionTitle(distribution),
      detail: distribution.id,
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
      key: `entry:${entry.distributionId}:${entry.id}`,
      title: entry.title || entry.code || entry.id,
      detail: [
        entry.code ?? entry.id,
        entry.kind,
        titleOfId(entry.distributionId),
      ]
        .filter((part) => part)
        .join(' · '),
      action: { kind: 'entry' as const, entry },
    }));
    const datasetOptions = results.value.datasets.map((dataset) => ({
      key: `dataset:${dataset.id}`,
      title: pickLocalized(dataset.detail, language.value)?.title ?? dataset.id,
      detail: pickLocalized(dataset.detail, language.value)?.description ?? '',
      action: { kind: 'dataset' as const, datasetId: dataset.id },
    }));
    const datasetTitle = (id: string) => {
      const dataset = datasetSummaries.data.value?.find((d) => d.id === id);
      return dataset == null
        ? id
        : (pickLocalized(dataset.detail, language.value)?.title ?? id);
    };
    const distributionOptions = typed.value
      ? searchDistributions(
          summaries.data.value ?? [],
          query.value,
          language.value
        ).map((distribution) => ({
          key: `distribution:${distribution.id}`,
          title: distributionTitle(distribution),
          detail: `${distribution.id} · ${datasetTitle(distribution.datasetId)}`,
          action: {
            kind: 'distribution' as const,
            distributionId: distribution.id,
          },
        }))
      : [];
    return [
      { key: 'url' as const, options: urlOptions.value },
      { key: 'datasets' as const, options: datasetOptions },
      { key: 'distributions' as const, options: distributionOptions },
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
    () => entries.isLoading.value || datasets.isLoading.value
  );

  return {
    groups,
    urlResolution,
    entriesState,
    datasetsFailed: datasets.isError,
    urlState,
    loading,
    tooLong: computed(
      () => typed.value && query.value.length > maxDatasetQuery
    ),
    retryEntries: () => entries.refetch(),
  };
}
