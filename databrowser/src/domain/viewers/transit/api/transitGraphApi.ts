// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import axios, { isAxiosError } from 'axios';
import { transitGraphUrl } from '../../../../config/utils';
import type {
  DeparturesLens,
  Entity,
  EntityPage,
  Filter,
  GraphVersion,
  ListQuery,
  PassingTimesLens,
  ReferenceList,
  ReferrerList,
  SearchResult,
  ServiceDatesLens,
  StopSequenceLens,
} from './types';

// not-found: the distribution has no graph, or the type, entity or lens is
// not in its current version. unavailable: the service is busy or down
// (503), or did not answer at all
export type TransitGraphFailure = 'not-found' | 'unavailable' | 'failed';

export class TransitGraphError extends Error {
  constructor(
    readonly failure: TransitGraphFailure,
    readonly status: number | undefined,
    message: string
  ) {
    super(message);
  }
}

const failureOf = (status: number | undefined): TransitGraphFailure => {
  if (status === 404) return 'not-found';
  return status == null || status === 503 ? 'unavailable' : 'failed';
};

const toTransitGraphError = (error: unknown) => {
  if (!isAxiosError(error)) return error;
  const status = error.response?.status;
  const detail = error.response?.data?.detail;
  return new TransitGraphError(
    failureOf(status),
    status,
    typeof detail === 'string' ? detail : error.message
  );
};

export const failureOfError = (error: unknown): TransitGraphFailure =>
  error instanceof TransitGraphError ? error.failure : 'failed';

const http = axios.create({ baseURL: transitGraphUrl, timeout: 15_000 });

const seg = encodeURIComponent;

export const paths = {
  graph: (d: string) => `/${seg(d)}`,
  search: (d: string) => `/${seg(d)}/search`,
  list: (d: string, type: string) => `/${seg(d)}/${seg(type)}`,
  entity: (d: string, type: string, id: string) =>
    `/${seg(d)}/${seg(type)}/${seg(id)}`,
  // refs, referrers and the lenses of the descriptor
  below: (d: string, type: string, id: string, name: string) =>
    `/${seg(d)}/${seg(type)}/${seg(id)}/${name}`,
};

export const encodeFilter = (filter: Filter) =>
  `${filter.column}.${filter.operator}.${filter.value}`;

const listParams = (query: ListQuery) => {
  const params = new URLSearchParams({ limit: String(query.limit) });
  query.filters.forEach((f) => params.append('filter', encodeFilter(f)));
  if (query.sort) params.set('sort', query.sort);
  if (query.q) params.set('q', query.q);
  if (query.cursor) params.set('cursor', query.cursor);
  return params;
};

export const requestUrl = (path: string, params?: URLSearchParams) => {
  const search = params?.toString() ?? '';
  return `${transitGraphUrl}${path}${search === '' ? '' : `?${search}`}`;
};

const get = async <T>(path: string, params?: URLSearchParams) => {
  try {
    return (await http.get<T>(path, { params })).data;
  } catch (error) {
    throw toTransitGraphError(error);
  }
};

// The service matches the words of a name search of three characters or
// more, in a list and across the types
export const minSearchLength = 3;

export const transitGraphApi = {
  graph: (d: string) => get<GraphVersion>(paths.graph(d)),
  list: (d: string, type: string, query: ListQuery) =>
    get<EntityPage>(paths.list(d, type), listParams(query)),
  entity: (d: string, type: string, id: string) =>
    get<Entity>(paths.entity(d, type, id)),
  refs: (d: string, type: string, id: string, cursor?: string) =>
    get<ReferenceList>(
      paths.below(d, type, id, 'refs'),
      cursor == null ? undefined : new URLSearchParams({ cursor })
    ),
  referrers: (d: string, type: string, id: string) =>
    get<ReferrerList>(paths.below(d, type, id, 'referrers')),
  search: (d: string, q: string, limit: number) =>
    get<SearchResult>(
      paths.search(d),
      new URLSearchParams({ q, limit: String(limit) })
    ),
  departures: (d: string, type: string, id: string, date: string) =>
    get<DeparturesLens>(
      paths.below(d, type, id, 'departures'),
      new URLSearchParams({ date })
    ),
  stopSequence: (d: string, type: string, id: string) =>
    get<StopSequenceLens>(paths.below(d, type, id, 'stop-sequence')),
  passingTimes: (d: string, type: string, id: string) =>
    get<PassingTimesLens>(paths.below(d, type, id, 'passing-times')),
  serviceDates: (d: string, type: string, id: string) =>
    get<ServiceDatesLens>(paths.below(d, type, id, 'dates')),
};
