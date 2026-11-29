// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { ref } from 'vue';
import type { RouteLocationRaw } from 'vue-router';
import { router } from '@/routes';
import { recorded } from './__fixtures__/transitGraphHttp';
import type { GraphVersion, Referrer, ReferrerList } from './api/types';
import { opensAsList, useTransitLocations } from './useTransitGraph';

const gtfs = recorded<GraphVersion>('graph');
const netex = recorded<GraphVersion>('netex-graph');
const locations = useTransitLocations(ref('d.archive'));
const href = (location: RouteLocationRaw) =>
  decodeURIComponent(router.resolve(location).fullPath);

describe('a referrer', () => {
  it.each([
    [
      recorded<ReferrerList>('route-referrers').referrers[0],
      '/catalog/distributions/d.archive?tab=trips&f=route_id.eq.1-110-26a-1',
    ],
    [
      recorded<ReferrerList>('netex-notice-referrers').referrers[0],
      '/catalog/distributions/d.archive?tab=notice_assignment&f=refs.has.notice~it:apb:Notice:TZL-O:',
    ],
    [
      {
        ...recorded<ReferrerList>('station-referrers').referrers[0],
        where: 'stop_name.eq."a,b"',
      },
      '/catalog/distributions/d.archive?tab=stops&f=stop_name.eq."a,b"',
    ],
  ])('opens with the condition the service names: %j', (referrer, url) => {
    expect(href(locations.referrerLocation(referrer)!)).toBe(url);
  });

  it('has no link when its condition does not read', () => {
    const referrer: Referrer = {
      type: 'trips',
      column: 'route_id',
      where: 'route_id.between.1',
      count: 1,
      estimated: false,
    };
    expect(locations.referrerLocation(referrer)).toBeUndefined();
  });
});

describe('the target of a reference', () => {
  const record = (type: string, id: string) =>
    `/catalog/distributions/d.archive/records/${type}:${id}`;

  it('is the entity of a key of one column, its value as it is', () => {
    expect(
      href(locations.valueLocation(gtfs.types, 'trips', 'T1~night%2'))
    ).toBe(record('trips', 'T1~night%2'));
  });

  it('is the tab of a type keyed by several columns, filtered by the first', () => {
    expect(opensAsList(gtfs.types, 'calendar_dates')).toBe(true);
    expect(
      href(locations.valueLocation(gtfs.types, 'calendar_dates', 'T0~20'))
    ).toBe(
      '/catalog/distributions/d.archive?tab=calendar_dates&f=service_id.eq.T0~20'
    );
    expect(
      href(locations.entityLocation(gtfs.types, 'calendar_dates', 'T0~20'))
    ).toBe(
      '/catalog/distributions/d.archive?tab=calendar_dates&f=service_id.eq.T0~20'
    );
  });

  it('is the entity of a partial key, its value escaped as a key part', () => {
    expect(opensAsList(netex.types, 'line')).toBe(false);
    expect(
      href(locations.valueLocation(netex.types, 'line', 'it:Line:a~b%c'))
    ).toBe(record('line', 'it:Line:a%7Eb%25c'));
  });

  it('is the entity id the service resolved, as it is', () => {
    expect(
      href(
        locations.entityLocation(
          netex.types,
          'line',
          'it:apb:Line:90500B.26a:~2'
        )
      )
    ).toBe(record('line', 'it:apb:Line:90500B.26a:~2'));
  });
});
