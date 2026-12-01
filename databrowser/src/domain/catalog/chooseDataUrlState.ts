// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { LocationQuery, LocationQueryRaw } from 'vue-router';
import {
  emptyChooseData,
  FACETS,
  type ChooseDataState,
  type Facet,
} from './chooseData';

// The choose data view in the address, so a link opens it as it was:
//   /catalog/distributions?q=air&cat=environment&nat=realtime&fmt=…&prv=A22
const KEYS: Record<Facet, string> = {
  category: 'cat',
  nature: 'nat',
  format: 'fmt',
  provider: 'prv',
};

const values = (query: LocationQuery, key: string): string[] => {
  const raw = query[key];
  return [
    ...new Set(
      (Array.isArray(raw) ? raw : [raw]).filter(
        (v): v is string => typeof v === 'string' && v !== ''
      )
    ),
  ];
};

export const decodeChooseData = (query: LocationQuery): ChooseDataState => {
  const state = emptyChooseData();
  state.q = values(query, 'q')[0] ?? '';
  for (const facet of FACETS) state.facets[facet] = values(query, KEYS[facet]);
  return state;
};

export const encodeChooseData = (state: ChooseDataState): LocationQueryRaw => {
  const query: LocationQueryRaw = {};
  if (state.q.trim() !== '') query.q = state.q.trim();
  for (const facet of FACETS) {
    if (state.facets[facet].length > 0)
      query[KEYS[facet]] = state.facets[facet];
  }
  return query;
};
