// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { DomainWithOpenApiDocument } from '../openApi/types';

/** West, south, east, north in decimal degrees (EPSG:4326). */
export type Bbox = [number, number, number, number];

/**
 * An adapter holds everything the databrowser does differently per API
 * family. It is picked by the catalog's `standard.name` and never by the
 * shape of a URL.
 *
 * Until the protocol behaviour moves out of the shared `domain` switches, an
 * adapter names the internal domain of its API family and how it filters by
 * area.
 */
export interface DistributionAdapter {
  id: 'content' | 'timeseries';
  standard: string;
  domain: DomainWithOpenApiDocument;
  /**
   * Parameters that hold a filter expression of the API's own language. A user
   * filter in one of them is combined with the fixed query of a distribution
   * (`and(fixed,user)`), every other parameter keeps the fixed value.
   */
  combinableParameters: readonly string[];
  /**
   * Add the area filter of a bounding box to the API query of a table
   * request. Existing filters are kept.
   */
  applyArea: (
    query: Record<string, string>,
    bbox: Bbox
  ) => Record<string, string>;
}

// The content API filters by a WKT polygon, coordinates are "lon lat"
export const bboxToPolygon = ([west, south, east, north]: Bbox): string =>
  `POLYGON((${[
    [west, south],
    [east, south],
    [east, north],
    [west, north],
    [west, south],
  ]
    .map((coordinate) => coordinate.join(' '))
    .join(',')}))`;

// The timeseries API filters by a "bounding box inside" expression on the
// station coordinate
export const bboxToWhere = (bbox: Bbox): string =>
  `scoordinate.bbi.(${bbox.join(',')})`;

export const adapters: readonly DistributionAdapter[] = [
  {
    id: 'content',
    standard: 'opendatahub-content',
    domain: 'tourism',
    combinableParameters: ['rawfilter'],
    applyArea: (query, bbox) => ({ ...query, polygon: bboxToPolygon(bbox) }),
  },
  {
    id: 'timeseries',
    standard: 'opendatahub-timeseries',
    domain: 'mobility',
    combinableParameters: ['where'],
    applyArea: (query, bbox) => ({
      ...query,
      where:
        query.where == null || query.where === ''
          ? bboxToWhere(bbox)
          : `and(${query.where},${bboxToWhere(bbox)})`,
    }),
  },
];

export const adapterForStandard = (
  standardName: string | undefined
): DistributionAdapter | undefined =>
  adapters.find(({ standard }) => standard === standardName);

export const adapterForDomain = (
  domain: string | undefined
): DistributionAdapter | undefined =>
  adapters.find((adapter) => adapter.domain === domain);

/**
 * Parse `west,south,east,north`. Anything that is not four numbers inside
 * the world, with south below north, is not an area.
 */
export const parseBbox = (
  value: string | null | (string | null)[] | undefined
): Bbox | undefined => {
  if (typeof value !== 'string') {
    return undefined;
  }
  const parts = value.split(',').map((part) => part.trim());
  if (parts.length !== 4 || parts.some((part) => part === '')) {
    return undefined;
  }
  const [west, south, east, north] = parts.map(Number);
  const numbers = [west, south, east, north];
  if (!numbers.every(Number.isFinite)) {
    return undefined;
  }
  const inLongitude = (lon: number) => lon >= -180 && lon <= 180;
  const inLatitude = (lat: number) => lat >= -90 && lat <= 90;
  if (
    !inLongitude(west) ||
    !inLongitude(east) ||
    !inLatitude(south) ||
    !inLatitude(north) ||
    south > north
  ) {
    return undefined;
  }
  return [west, south, east, north];
};

export const formatBbox = (bbox: Bbox): string =>
  bbox.map((value) => Number(value.toFixed(5))).join(',');
