// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { matchesTerm, normalizeTerm } from '@/components/utils/searchTerm';
import type { DataTypePair } from '../../timeseriesApi';

/** A data type across the station types that carry it. */
export interface DataTypeEntry {
  tname: string;
  description?: string;
  unit?: string;
  stypes: string[];
}

// The API gives one description and one unit per data type name; the first
// pair that has one names it
export const dataTypeEntriesOf = (
  pairs: readonly DataTypePair[]
): DataTypeEntry[] => {
  const entries = new Map<string, DataTypeEntry>();
  for (const pair of pairs) {
    const entry = entries.get(pair.tname) ?? { tname: pair.tname, stypes: [] };
    entry.description ||= pair.tdescription || undefined;
    entry.unit ||= pair.tunit || undefined;
    if (!entry.stypes.includes(pair.stype)) entry.stypes.push(pair.stype);
    entries.set(pair.tname, entry);
  }
  return [...entries.values()]
    .map((entry) => ({ ...entry, stypes: entry.stypes.sort() }))
    .sort((a, b) => a.tname.localeCompare(b.tname));
};

/**
 * The data types whose name or description holds the text, carried by one of
 * the station types when those are narrowed.
 */
export const findDataTypes = (
  entries: readonly DataTypeEntry[],
  text: string | undefined,
  stypes: ReadonlySet<string> | undefined
): DataTypeEntry[] => {
  const term = normalizeTerm(text ?? '');
  return entries.filter(
    (entry) =>
      (stypes == null || entry.stypes.some((s) => stypes.has(s))) &&
      (term === '' || matchesTerm(term, entry.tname, entry.description))
  );
};
