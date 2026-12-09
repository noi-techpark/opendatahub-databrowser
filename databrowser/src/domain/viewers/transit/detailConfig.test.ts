// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import type { PropertyConfig } from '../../datasets/config/types';
import { recorded } from './__fixtures__/querifyHttp';
import { t } from './__fixtures__/transitText';
import type {
  Entity,
  GraphVersion,
  ReferenceList,
  ReferrerList,
  TypeDescriptor,
} from './api/types';
import { detailConfig, recordData, type RecordInput } from './detailConfig';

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
    expect(categories(typeIn(netex, 'service_journey'))).toContain(
      'passing-times'
    );
  });

  it('keeps references out of Main', () => {
    expect(properties(typeOf('trips'), 'main').map((p) => p.title)).toEqual([
      'Trip ID',
      'Trip headsign',
      'Trip short name',
      'Direction ID',
      'Block ID',
      'Wheelchair accessible',
      'Bikes allowed',
      'Cars allowed',
    ]);
  });

  it('gives a resolved reference the in-app reference box, labelled by its target', () => {
    const [route] = properties(typeOf('trips'), 'references', { refs });
    expect(route.title).toBe('Route ID');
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

  it('shows the XML of a node type, and only there', () => {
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
  const input = (overrides: Partial<RecordInput> = {}): RecordInput => ({
    t,
    locale: 'en',
    catalogDataset: graph.dataset,
    type: typeOf('routes'),
    entity: recorded<Entity>('route'),
    refs: [],
    referrers: [],
    referrerLocation: (r) => `${r.type}?f=${r.where}`,
    candidateLocation: (type, id) => `${type}/${id}`,
    titleOf: (name) =>
      [...graph.types, ...netex.types].find((x) => x.name === name)?.title ??
      name,
    failed: { refs: false, referrers: false },
    ...overrides,
  });

  it('counts its referrers and opens them with the filter the service names', () => {
    const { referrers } = recorded<ReferrerList>('route-referrers');
    expect(recordData(input({ referrers })).referrers.r0).toEqual({
      text: '5 Trips',
      to: 'trips?f=route_id.eq.1-110-26a-1',
      tourKey: 'trips',
    });
  });

  it('says a count is estimated', () => {
    const [referrer] = recorded<ReferrerList>('route-referrers').referrers;
    const referrers = [{ ...referrer, count: 61292, estimated: true }];
    expect(recordData(input({ referrers })).referrers.r0.text).toBe(
      'about 61,292 Trips'
    );
  });

  it('gives a lens of a type keyed by several columns its first key', () => {
    const id = 'T0#20~20251225';
    const record = recordData(
      input({
        type: typeOf('calendar_dates'),
        entity: {
          version: graph.version,
          type: 'calendar_dates',
          id,
          row: { _id: id, service_id: 'T0#20', date: '20251225' },
        },
      })
    );
    expect(record.lens.id).toBe('T0#20');
  });

  it('marks an ambiguous reference and links each type it may name', () => {
    const refs = recorded<ReferenceList>('netex-interchange-refs').refs;
    const record = recordData(
      input({
        type: typeIn(netex, 'service_journey_interchange'),
        entity: { ...recorded<Entity>('netex-tariff-zone'), type: 'x' },
        refs,
      })
    );
    const index = refs.findIndex((r) => r.candidates != null);
    expect(record.refs[`r${index}`]).toEqual({
      text: 'it:apb:Authority:apb:',
      mono: true,
      hint: 'ambiguous: 3 types have this id, so it may name any of them:',
      links: [
        { text: 'Authorities', to: 'authority/it:apb:Authority:apb:' },
        {
          text: 'Responsibility role assignments',
          to: 'responsibility_role_assignment/it:apb:Authority:apb:',
        },
        {
          text: 'Responsibility sets',
          to: 'responsibility_set/it:apb:Authority:apb:',
        },
      ],
    });
  });

  it('says when the service cut the XML of a node', () => {
    const zone = recorded<Entity>('netex-tariff-zone');
    const type = typeIn(netex, 'tariff_zone');
    expect(recordData(input({ type, entity: zone })).notes.truncated).toBe(
      'The service cut this XML at its size bound; the archive holds the rest.'
    );
    const whole = { ...zone, row: { ...zone.row, truncated: '0' } };
    expect(
      recordData(input({ type, entity: whole })).notes.truncated
    ).toBeUndefined();
  });
});
