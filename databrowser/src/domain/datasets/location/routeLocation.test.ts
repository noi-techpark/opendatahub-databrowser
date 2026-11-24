// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { RouteLocationNormalizedLoaded } from 'vue-router';
import { DistributionTarget } from '../../catalog/distributionRoute';
import { computeRouteLocation } from './routeLocation';

const route = (
  value: Partial<RouteLocationNormalizedLoaded>
): RouteLocationNormalizedLoaded => value as RouteLocationNormalizedLoaded;

const museums: DistributionTarget = {
  distributionId: 'museums.pois',
  domain: 'tourism',
  pathSegments: ['v1', 'ODHActivityPoi'],
  query: { tagfilter: 'museums' },
};

describe('computeRouteLocation', () => {
  it('describes a catalog table route from its target, the URL holds only the user query', () => {
    expect(
      computeRouteLocation(
        route({
          name: 'CatalogDistributionPage',
          params: { distributionId: 'museums.pois' },
          query: { pagenumber: '2', language: 'de' },
        }),
        museums
      )
    ).toEqual({
      routeName: 'DatasetTablePage',
      routeDomain: 'tourism',
      routePath: ['v1', 'ODHActivityPoi'],
      routeQuery: {
        pagenumber: '2',
        language: 'de',
        distributionId: 'museums.pois',
      },
      routeId: undefined,
      routeFixedQuery: { tagfilter: 'museums' },
    });
  });

  it('describes a catalog record route as the detail view', () => {
    expect(
      computeRouteLocation(
        route({
          name: 'CatalogRecordPage',
          params: { distributionId: 'museums.pois', recordId: 'abc' },
          query: {},
        }),
        museums
      )
    ).toMatchObject({
      routeName: 'DatasetDetailPage',
      routeId: 'abc',
      routePath: ['v1', 'ODHActivityPoi'],
    });
  });

  it('reads a latest station record through the type path', () => {
    expect(
      computeRouteLocation(
        route({
          name: 'CatalogRecordPage',
          params: { distributionId: 'p.latest', recordId: '102' },
          query: {},
        }),
        {
          distributionId: 'p.latest',
          domain: 'mobility',
          pathSegments: ['v2', 'flat', 'ParkingStation', '*', 'latest'],
          query: {},
        }
      ).routePath
    ).toEqual(['v2', 'flat', 'ParkingStation']);
  });

  it('has no domain and path until the target is known', () => {
    expect(
      computeRouteLocation(
        route({
          name: 'CatalogDistributionPage',
          params: { distributionId: 'museums.pois' },
          query: {},
        })
      )
    ).toMatchObject({ routeDomain: undefined, routePath: [] });
  });

  it('keeps a path route as it is, with no fixed query', () => {
    expect(
      computeRouteLocation(
        route({
          name: 'DatasetTablePage',
          params: { domain: 'tourism', pathSegments: ['v1', 'Article'] },
          query: { tagfilter: 'x' },
        })
      )
    ).toEqual({
      routeName: 'DatasetTablePage',
      routeDomain: 'tourism',
      routePath: ['v1', 'Article'],
      routeQuery: { tagfilter: 'x' },
      routeId: undefined,
      routeFixedQuery: undefined,
    });
  });
});
