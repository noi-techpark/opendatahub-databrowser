// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { LocationQuery, LocationQueryRaw } from 'vue-router';
import {
  emptyChooseData,
  FACETS,
  facetSpec,
  type ChooseDataState,
} from './chooseData';

// The choose data view in the address, so a link opens it as it was:
//   /catalog/datasets?q=air&cat=environment&nat=realtime&fmt=…&prv=A22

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
  for (const facet of FACETS)
    state.facets[facet] = values(query, facetSpec(facet).urlKey);
  return state;
};

export const ownsChooseDataKey = (key: string): boolean =>
  key === 'q' || FACETS.some((facet) => facetSpec(facet).urlKey === key);

export const encodeChooseData = (state: ChooseDataState): LocationQueryRaw => {
  const query: LocationQueryRaw = {};
  if (state.q.trim() !== '') query.q = state.q.trim();
  for (const facet of FACETS) {
    if (state.facets[facet].length > 0)
      query[facetSpec(facet).urlKey] = state.facets[facet];
  }
  return query;
};
