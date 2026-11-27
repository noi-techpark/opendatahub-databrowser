// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { DomainWithOpenApiDocument } from '../openApi/types';

/** West, south, east, north in decimal degrees (EPSG:4326). */
export type Bbox = [number, number, number, number];

/**
 * An adapter holds everything the databrowser does differently per API
 * family. A distribution reaches it through the family of its viewer
 * (`resolveViewer`), a legacy path route through its domain; never through
 * the shape of a URL.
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
  // Query parameters of the family's pages that are never sent to the API
  pageParameters: readonly string[];
  // Query parameters that make a table request answer every record
  allRows: Readonly<Record<string, string>>;
  // Whether the export offers CSV next to JSON
  csvExport: boolean;
  // Whether requests carry the bearer of a signed-in person
  auth: boolean;
  // Whether the API reads one record at the distribution's path plus its id
  recordPath: boolean;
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
    pageParameters: [],
    allRows: { pagesize: '1000000' },
    csvExport: true,
    auth: true,
    recordPath: true,
    applyArea: (query, bbox) => ({ ...query, polygon: bboxToPolygon(bbox) }),
  },
  {
    id: 'timeseries',
    standard: 'opendatahub-timeseries',
    domain: 'mobility',
    combinableParameters: ['where'],
    // The selected and expanded series of a station's series table
    pageParameters: ['sel', 'ex'],
    allRows: { limit: '1000000' },
    csvExport: false,
    auth: false,
    recordPath: false,
    applyArea: (query, bbox) => ({
      ...query,
      where:
        query.where == null || query.where === ''
          ? bboxToWhere(bbox)
          : `and(${query.where},${bboxToWhere(bbox)})`,
    }),
  },
];

export const adapterForFamily = (
  family: DistributionAdapter['id']
): DistributionAdapter => adapters.find(({ id }) => id === family)!;

export const adapterForDomain = (
  domain: string | undefined
): DistributionAdapter | undefined =>
  adapters.find((adapter) => adapter.domain === domain);

/** The family of an API named by its family (`content`) or its domain (`tourism`). */
export const adapterForApi = (
  api: string | undefined
): DistributionAdapter | undefined =>
  adapters.find(({ id }) => id === api) ?? adapterForDomain(api);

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
