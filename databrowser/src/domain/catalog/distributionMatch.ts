// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { matchesWords } from '@/components/utils/searchTerm';
import type { DatasetOption, DistributionOption } from './datasetOptions';

/**
 * Whether a distribution holds every word of a search: in its title, its
 * id, a provider's name or its dataset's title, so "air a22" finds the air
 * quality distribution of A22.
 */
export const distributionMatches = (
  words: readonly string[],
  dataset: Pick<DatasetOption, 'title'>,
  option: DistributionOption
): boolean =>
  matchesWords(
    words,
    dataset.title,
    option.title,
    option.id,
    ...option.summary.providers.map(({ name }) => name)
  );
