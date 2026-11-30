// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { pickLocalized } from '../catalog/localized';
import type { DatasetSummary, DistributionSummary } from '../catalog/types';
import { liveFeed } from '../viewers/distributionLiveFeed';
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

/** A dataset, or one of its distributions, the rail is asked to show. */
export interface RailReveal {
  datasetId: string;
  distributionId?: string;
}

export interface RailMembers {
  /** Every distribution of the dataset: those the map draws first, then the others by title. */
  distributions: DistributionSummary[];
  /** The ids of those the map draws; only they have a switch. */
  mappable: ReadonlySet<string>;
}

export const railMembers = (
  datasetId: string,
  distributions: DistributionSummary[],
  datasets: DatasetSummary[],
  language: string
): RailMembers => {
  const drawn = mappableDistributions(datasetId, distributions, datasets);
  const mappable = new Set(drawn.map((d) => d.id));
  const title = (d: DistributionSummary) =>
    pickLocalized(d.title, language) ?? d.id;
  const others = distributions
    .filter((d) => d.datasetId === datasetId && !mappable.has(d.id))
    .sort((a, b) => title(a).localeCompare(title(b)));
  return { distributions: [...drawn, ...others], mappable };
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

/**
 * One live feed at a time: of the feeds in `next`, the first one newly
 * switched on stays. The page is told which feed it displaced, or that a feed
 * asked for with it was left off.
 */
export function keepOneFeed(
  next: ReadonlySet<string>,
  previous: ReadonlySet<string>,
  live: ReadonlySet<string>
): { enabled: Set<string>; replaced?: string; refused: boolean } {
  const feeds = [...next].filter((id) => live.has(id));
  if (feeds.length < 2) return { enabled: new Set(next), refused: false };
  const kept = feeds.find((id) => !previous.has(id)) ?? feeds[0];
  const enabled = new Set(
    [...next].filter((id) => !live.has(id) || id === kept)
  );
  return {
    enabled,
    replaced: feeds.find((id) => id !== kept && previous.has(id)),
    refused: feeds.some((id) => id !== kept && !previous.has(id)),
  };
}
