// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import {
  holdsWholeWord,
  holdsWord,
  wordsOf,
} from '@/components/utils/searchTerm';
import { providerNamesOf } from './providers';
import type { DatasetOption, DistributionOption } from './datasetOptions';

/**
 * The words that name what kind of distribution it is, its nature and its
 * format, as its title carries them ("…, static", "(GTFS-RT protobuf)"). A
 * search skips them: every distribution of a kind holds them, so "sta" would
 * find every static one rather than STA's.
 */
export const descriptorWords = (option: DistributionOption): Set<string> =>
  wordsOf(option.nature, option.summary.standard.name);

/**
 * Whether every word of a search begins a word of the dataset's title, the
 * distribution's title or one of its providers' names, so "air a22" finds the
 * air quality distribution of A22. The title's descriptor words are skipped.
 */
const holdsIn = (
  holds: typeof holdsWord,
  word: string,
  dataset: Pick<DatasetOption, 'title'>,
  option: DistributionOption
) =>
  holds(dataset.title, word) ||
  holds(option.title, word, descriptorWords(option)) ||
  providerNamesOf(option.summary.providers).some((name) => holds(name, word));

export const distributionMatches = (
  words: readonly string[],
  dataset: Pick<DatasetOption, 'title'>,
  option: DistributionOption
): boolean => words.every((word) => holdsIn(holdsWord, word, dataset, option));

/**
 * How closely a distribution matches: the words of the search that are whole
 * words of it, so "sta" puts STA's distributions before the stations.
 */
export const matchScore = (
  words: readonly string[],
  dataset: Pick<DatasetOption, 'title'>,
  option: DistributionOption
): number =>
  words.filter((word) => holdsIn(holdsWholeWord, word, dataset, option)).length;
