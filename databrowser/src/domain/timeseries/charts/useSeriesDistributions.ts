// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { computeAccessLocation } from '../../catalog/accessLocation';
import { pickLocalized } from '../../catalog/localized';
import { DistributionSummary } from '../../catalog/types';
import { useDistributionSummaries } from '../../catalog/useCatalog';
import { resolveViewer } from '../../viewers/registry';

export interface SeriesDistribution {
  id: string;
  title: string;
  // The station type of its series, the entity of its standard
  stype: string;
  // Its access URL selects some of the series of its station type
  filtered: boolean;
}

const hasSeries = (summary: DistributionSummary) => {
  const resolution = resolveViewer(summary);
  return (
    resolution.kind === 'viewer' &&
    resolution.viewer.capabilities.charts &&
    !!summary.standard.entity
  );
};

const isFiltered = (accessURL: string) => {
  try {
    return Object.keys(computeAccessLocation(accessURL).query).length > 0;
  } catch {
    return true;
  }
};

// The distributions whose records are series
export const useSeriesDistributions = () => {
  const { data } = useDistributionSummaries();
  const { locale } = useI18n();
  return computed<SeriesDistribution[]>(() =>
    (data.value ?? [])
      .filter(hasSeries)
      .map((summary) => ({
        id: summary.id,
        title: pickLocalized(summary.title, locale.value) ?? summary.id,
        stype: summary.standard.entity!,
        filtered: isFiltered(summary.accessURL),
      }))
      .sort((a, b) => a.title.localeCompare(b.title))
  );
};

// Where a series of a station type is inspected: the distribution that
// filters nothing, which surely holds it, before a filtered sibling
export const distributionOfSeries = (
  distributions: readonly SeriesDistribution[],
  stype: string
): SeriesDistribution | undefined =>
  distributions.find((d) => d.stype === stype && !d.filtered) ??
  distributions.find((d) => d.stype === stype);
