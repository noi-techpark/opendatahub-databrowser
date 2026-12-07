// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import {
  computeSingleRecordLocations,
  computeTableLocation,
} from './datasetViewLocation';

const path = ['v1', 'ODHActivityPoi'];

describe('locations of a catalog dataset', () => {
  it('links the table to the catalog route and keeps the user query', () => {
    expect(
      computeTableLocation('tourism', path, {
        catalogDatasetId: 'museums.pois',
        pagenumber: '2',
        bbox: '11.2,46.4,11.4,46.6',
      })
    ).toEqual({
      name: 'CatalogDatasetPage',
      params: { catalogDatasetId: 'museums.pois' },
      query: { pagenumber: '2', bbox: '11.2,46.4,11.4,46.6' },
    });
  });

  it('links a record to the catalog record route without table state', () => {
    const { detailLocation, editLocation } = computeSingleRecordLocations(
      'tourism',
      path,
      {
        catalogDatasetId: 'museums.pois',
        pagenumber: '2',
        rawfilter: 'x',
        bbox: '1,2,3,4',
        language: 'de',
      },
      'abc'
    );
    expect(detailLocation).toEqual({
      name: 'CatalogRecordPage',
      params: { catalogDatasetId: 'museums.pois', recordId: 'abc' },
      query: { language: 'de' },
    });
    expect(editLocation).toMatchObject({
      name: 'DatasetEditPage',
      params: { domain: 'tourism', id: 'abc' },
      query: { catalogDatasetId: 'museums.pois', language: 'de' },
    });
  });

  it('reads a latest station through the type path', () => {
    const { detailLocation } = computeSingleRecordLocations(
      'mobility',
      ['v2', 'flat', 'ParkingStation', '*', 'latest'],
      { catalogDatasetId: 'parking-stations.latest', where: 'a.eq.1' },
      '102'
    );
    expect(detailLocation).toEqual({
      name: 'CatalogRecordPage',
      params: { catalogDatasetId: 'parking-stations.latest', recordId: '102' },
      query: {},
    });
  });
});

describe('locations of a legacy route', () => {
  it('stay path routes', () => {
    expect(
      computeTableLocation('tourism', path, { tagfilter: 'hiking' })
    ).toEqual({
      name: 'DatasetTablePage',
      params: { domain: 'tourism', pathSegments: path },
      query: { tagfilter: 'hiking' },
    });
    expect(
      computeSingleRecordLocations('tourism', path, {}, 'abc').detailLocation
    ).toMatchObject({
      name: 'DatasetDetailPage',
      params: { domain: 'tourism', pathSegments: path, id: 'abc' },
    });
  });

  it('cut a latest path back to type level for a record', () => {
    expect(
      computeSingleRecordLocations(
        'mobility',
        ['v2', 'flat', 'ParkingStation', '*', 'latest'],
        {},
        '102'
      ).detailLocation?.params
    ).toMatchObject({ pathSegments: ['v2', 'flat', 'ParkingStation'] });
  });
});
