// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { DatasetSummary, DistributionSummary } from '../catalog/types';
import { liveFeed } from '../live/liveFeed';
import { previewKeys } from './layers';

export const mappableDistributions = (
  datasetId: string,
  distributions: DistributionSummary[],
  datasets: DatasetSummary[]
) => {
  const keys = new Set(
    datasets
      .filter((d) => d.id === datasetId && d.preview)
      .flatMap((d) => previewKeys(d.preview!.tiles))
  );
  return distributions.filter(
    (d) =>
      d.datasetId === datasetId &&
      (d.nature === 'realtime' ? liveFeed(d) != null : keys.has(d.id))
  );
};

export const categories = (datasets: DatasetSummary[]) =>
  [...new Set(datasets.flatMap((d) => d.categories))].sort();

export const datasetsInCategory = (
  datasets: DatasetSummary[],
  category?: string
) =>
  category ? datasets.filter((d) => d.categories.includes(category)) : datasets;

export function datasetToggleState(
  distributions: DistributionSummary[],
  enabled: ReadonlySet<string>
): 'on' | 'partial' | 'off' {
  const count = distributions.filter((d) => enabled.has(d.id)).length;
  return count === 0
    ? 'off'
    : count === distributions.length
      ? 'on'
      : 'partial';
}

export function toggleDataset(
  distributions: DistributionSummary[],
  enabled: ReadonlySet<string>,
  on: boolean
): Set<string> {
  const next = new Set(enabled);
  for (const d of distributions) {
    if (on) next.add(d.id);
    else next.delete(d.id);
  }
  return next;
}

export const categoryLabelKey = (category: string) =>
  `home.categories.${category}`;
