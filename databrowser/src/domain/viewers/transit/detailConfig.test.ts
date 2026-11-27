// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import type { PropertyConfig } from '../../datasets/config/types';
import { recorded } from './__fixtures__/transitGraphHttp';
import { t } from './__fixtures__/transitText';
import type {
  Entity,
  GraphVersion,
  ReferenceList,
  ReferrerList,
  TypeDescriptor,
} from './api/types';
import { detailConfig, recordData } from './detailConfig';

const graph = recorded<GraphVersion>('graph');
const netex = recorded<GraphVersion>('netex-graph');
const typeIn = (version: GraphVersion, name: string) =>
  version.types.find((type) => type.name === name) as TypeDescriptor;
const typeOf = (name: string) => typeIn(graph, name);
const titleOf = (name: string) => typeOf(name)?.title ?? name;
const links = {
  titleOf,
  target: (type: string, id: string) =>
    type === 'calendar_dates'
      ? { url: `/?tab=${type}&f=service_id.eq.${id}`, list: true }
      : { url: `/records/${type}:${id}`, list: false },
};
const refs = recorded<ReferenceList>('trip-refs').refs;

const categories = (type: TypeDescriptor) =>
  detailConfig(t, type, [], [], links).elements.map((e) => e.slug);

const properties = (
  type: TypeDescriptor,
  slug: string,
  input: Partial<{
    refs: typeof refs;
    referrers: ReferrerList['referrers'];
  }> = {}
): PropertyConfig[] =>
  detailConfig(t, type, input.refs ?? [], input.referrers ?? [], links)
    .elements.find((e) => e.slug === slug)!
    .subcategories.flatMap((s) => s.properties);

describe('the detail configuration of a type', () => {
  it('has Main, References, Referenced by and one category per lens', () => {
    expect(categories(typeOf('routes'))).toEqual([
      'main',
      'references',
      'referenced-by',
    ]);
    expect(categories(typeOf('stops'))).toContain('departures');
    expect(categories(typeOf('trips'))).toContain('stop-sequence');
    expect(categories(typeOf('calendar'))).toContain('dates');
  });

  it('keeps references out of Main', () => {
    expect(properties(typeOf('trips'), 'main').map((p) => p.title)).toEqual([
      'trip_id',
      'trip_headsign',
      'trip_short_name',
      'direction_id',
      'block_id',
      'wheelchair_accessible',
      'bikes_allowed',
      'cars_allowed',
    ]);
  });

  it('gives a resolved reference the in-app reference box, labelled by its target', () => {
    const [route] = properties(typeOf('trips'), 'references', { refs });
    expect(route.title).toBe('route_id');
    expect(route.referenceInfo).toEqual({
      origin: '',
      label: '110',
      url: '/records/routes:1-110-26a-1',
      referenceDetailViewUrls: [],
    });
  });

  it('labels a reference to a type keyed by several columns as the list it opens', () => {
    const [service] = properties(typeOf('trips'), 'references', {
      refs: [{ column: 'service_id', id: 'T0#20', type: 'calendar_dates' }],
    });
    expect(service.referenceInfo).toMatchObject({
      label: 'Calendar dates of T0#20',
      url: '/?tab=calendar_dates&f=service_id.eq.T0#20',
    });
  });

  it('labels a reference without a name by its id', () => {
    const service = properties(typeOf('trips'), 'references', { refs })[1];
    expect(service.referenceInfo?.label).toBe('T0#20');
  });

  it('gives a reference no entity has no reference box', () => {
    const [ref] = properties(typeOf('trips'), 'references', {
      refs: [{ column: 'route_id', id: 'gone' }],
    });
    expect(ref.referenceInfo).toBeUndefined();
  });

  it('keeps its categories while the references load', () => {
    expect(properties(typeOf('trips'), 'references')).toEqual([
      expect.objectContaining({ objectMapping: { text: 'none.refs' } }),
    ]);
  });

  it('shows the XML of a kind no layer types, and only there', () => {
    expect(categories(typeIn(netex, 'topographic_place'))).toEqual([
      'main',
      'references',
      'referenced-by',
      'xml',
    ]);
    expect(categories(typeIn(netex, 'stop_place'))).not.toContain('xml');
  });
});

describe('the record of an entity', () => {
  const data = (referrers: ReferrerList['referrers']) =>
    recordData({
      t,
      locale: 'en',
      distribution: graph.distribution,
      type: typeOf('routes'),
      entity: recorded<Entity>('route'),
      refs: [],
      referrers,
      referrerLocation: (r, id) => `${r.type}?f=${r.column}.eq.${id}`,
      titleOf,
      failed: { refs: false, referrers: false },
    });

  it('counts its referrers and opens their tab filtered to it', () => {
    expect(
      data(recorded<ReferrerList>('route-referrers').referrers).referrers.r0
    ).toEqual({ text: '5 Trips', to: 'trips?f=route_id.eq.1-110-26a-1' });
  });

  it('says a count is estimated', () => {
    const [referrer] = recorded<ReferrerList>('route-referrers').referrers;
    expect(
      data([{ ...referrer, count: 61292, estimated: true }]).referrers.r0.text
    ).toBe('about 61,292 Trips');
  });

  it('gives a lens of a type keyed by several columns its first key', () => {
    const id = 'T0#20~20251225';
    const record = recordData({
      t,
      locale: 'en',
      distribution: graph.distribution,
      type: typeOf('calendar_dates'),
      entity: {
        version: graph.version,
        type: 'calendar_dates',
        id,
        row: { _id: id, service_id: 'T0#20', date: '20251225' },
      },
      refs: [],
      referrers: [],
      referrerLocation: () => '',
      titleOf,
      failed: { refs: false, referrers: false },
    });
    expect(record.lens.id).toBe('T0#20');
  });

  it('filters the referrers of a type keyed by several columns by its first key', () => {
    const id = 'T0#20~20251225';
    const record = recordData({
      t,
      locale: 'en',
      distribution: graph.distribution,
      type: typeOf('calendar_dates'),
      entity: {
        version: graph.version,
        type: 'calendar_dates',
        id,
        row: { _id: id, service_id: 'T0#20', date: '20251225' },
      },
      refs: [],
      referrers: [
        { type: 'trips', column: 'service_id', count: 3, estimated: false },
      ],
      referrerLocation: (r, value) => `${r.type}?f=${r.column}.eq.${value}`,
      titleOf,
      failed: { refs: false, referrers: false },
    });
    expect(record.referrers.r0.to).toBe('trips?f=service_id.eq.T0#20');
  });
});
