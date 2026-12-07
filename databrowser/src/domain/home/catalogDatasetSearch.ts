// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { pickLocalized } from '../catalog/localized';
import { normalizeTerm } from '@/components/utils/searchTerm';
import type { CatalogDatasetSummary } from '../catalog/types';

export const maxCatalogDatasetResults = 50;

// 0: the text begins with the term; 1: a word of it does; 2: the term is inside a word
const rankIn = (text: string, term: string): number | undefined => {
  let at = text.indexOf(term);
  if (at === -1) return undefined;
  if (at === 0) return 0;
  let rank = 2;
  while (at !== -1) {
    if (!/[\p{L}\p{N}]/u.test(text[at - 1])) rank = 1;
    at = text.indexOf(term, at + 1);
  }
  return rank;
};

const rank = (term: string, texts: string[]): number | undefined => {
  const ranks = texts
    .map((text) => rankIn(normalizeTerm(text), term))
    .filter((r): r is number => r != null);
  return ranks.length === 0 ? undefined : Math.min(...ranks);
};

/**
 * The datasets whose title, in any language, or id holds the term; those
 * that begin with it, then those with a word that does, first, then by title.
 */
export function searchCatalogDatasets(
  catalogDatasets: CatalogDatasetSummary[],
  rawTerm: string,
  language: string
): CatalogDatasetSummary[] {
  const term = normalizeTerm(rawTerm);
  if (term === '') return [];
  const title = (d: CatalogDatasetSummary) =>
    pickLocalized(d.title, language) ?? d.id;
  return catalogDatasets
    .flatMap((d) => {
      const found = rank(term, [
        d.id,
        ...Object.values(d.title ?? {}).filter((t): t is string => !!t),
      ]);
      return found == null ? [] : [{ d, found }];
    })
    .sort((a, b) => a.found - b.found || title(a.d).localeCompare(title(b.d)))
    .slice(0, maxCatalogDatasetResults)
    .map(({ d }) => d);
}
