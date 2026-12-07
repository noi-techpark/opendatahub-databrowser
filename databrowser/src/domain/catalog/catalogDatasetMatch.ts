// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import {
  holdsWholeWord,
  holdsWord,
  wordsOf,
} from '@/components/utils/searchTerm';
import { providerNamesOf } from './providers';
import type {
  CollectionOption,
  CatalogDatasetOption,
} from './collectionOptions';

/**
 * The words that name what kind of dataset it is, its nature and its
 * format, as its title carries them ("…, static", "(GTFS-RT protobuf)"). A
 * search skips them: every dataset of a kind holds them, so "sta" would
 * find every static one rather than STA's.
 */
export const descriptorWords = (option: CatalogDatasetOption): Set<string> =>
  wordsOf(option.nature, option.summary.standard.name);

/**
 * Whether every word of a search begins a word of the collection's title, the
 * dataset's title or one of its providers' names, so "air a22" finds the
 * air quality dataset of A22. The title's descriptor words are skipped.
 */
const holdsIn = (
  holds: typeof holdsWord,
  word: string,
  collection: Pick<CollectionOption, 'title'>,
  option: CatalogDatasetOption
) =>
  holds(collection.title, word) ||
  holds(option.title, word, descriptorWords(option)) ||
  providerNamesOf(option.summary.providers).some((name) => holds(name, word));

export const catalogDatasetMatches = (
  words: readonly string[],
  collection: Pick<CollectionOption, 'title'>,
  option: CatalogDatasetOption
): boolean =>
  words.every((word) => holdsIn(holdsWord, word, collection, option));

/**
 * How closely a dataset matches: the words of the search that are whole
 * words of it, so "sta" puts STA's datasets before the stations.
 */
export const matchScore = (
  words: readonly string[],
  collection: Pick<CollectionOption, 'title'>,
  option: CatalogDatasetOption
): number =>
  words.filter((word) => holdsIn(holdsWholeWord, word, collection, option))
    .length;
