// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import {
  clusterCount,
  clusterMembers,
  featureDetail,
  featureTitle,
  firstKey,
  geometryKind,
  humanize,
  recordProperties,
} from './properties';

const data = JSON.stringify({
  id: 'smgpoi1',
  title: 'Museum',
  title_de: 'Museum DE',
  kind: 'odhactivitypoi',
  href: 'https://tourism.api.opendatahub.com/v1/ODHActivityPoi/smgpoi1',
  source: 'lts',
  gpstype: 'position',
});

describe('recordProperties', () => {
  it('merges the JSON data with the plain tile attributes and drops tile keys', () => {
    const own = recordProperties({
      id: 'tile-id',
      key: 'museums.pois',
      count: 1,
      cluster: false,
      geom_type: 'point',
      data,
    });
    expect(own).toMatchObject({
      id: 'smgpoi1',
      key: 'museums.pois',
      source: 'lts',
    });
    expect(own).not.toHaveProperty('count');
    expect(own).not.toHaveProperty('geom_type');
  });

  it('takes a bare data string as the name', () => {
    expect(recordProperties({ id: 'x', data: 'Plain name' })).toMatchObject({
      name: 'Plain name',
    });
  });

  it('survives broken JSON', () => {
    expect(recordProperties({ id: 'x', data: '{broken' })).toMatchObject({
      name: '{broken',
    });
  });
});

describe('featureTitle', () => {
  const record = {
    id: 'r1',
    title: 'English',
    title_it: 'Italiano',
    title_de: 'Deutsch',
  };

  it.each([
    ['en', 'English', undefined],
    ['it', 'Italiano', 'it'],
    ['de', 'Deutsch', 'de'],
  ] as const)('picks the %s title', (language, title, lang) => {
    expect(featureTitle(record, language)).toEqual({ title, lang });
  });

  it('falls back to title, then name, then id', () => {
    expect(featureTitle({ id: 'a', title: 'T' }, 'de')).toEqual({ title: 'T' });
    expect(featureTitle({ id: 'a', Shortname: 'S' }, 'en')).toEqual({
      title: 'S',
    });
    expect(featureTitle({ id: 'a' }, 'en')).toEqual({ title: 'a' });
    expect(featureTitle({}, 'en', 'Nothing')).toEqual({ title: 'Nothing' });
  });
});

describe('featureDetail', () => {
  it('lists ID first, then the other properties in tile order, humanised', () => {
    const detail = featureDetail(
      { id: 'tile', key: 'museums.pois', data },
      'de'
    );
    expect(detail.id).toBe('smgpoi1');
    expect(detail.title).toBe('Museum DE');
    expect(detail.titleLang).toBe('de');
    expect(detail.kind).toBe('odhactivitypoi');
    expect(detail.key).toBe('museums.pois');
    expect(detail.rows.map((row) => [row.label, row.value])).toEqual([
      ['ID', 'smgpoi1'],
      ['Kind', 'odhactivitypoi'],
      ['Source', 'lts'],
      ['Gpstype', 'position'],
    ]);
  });

  it('keeps only absolute http(s) hrefs', () => {
    const bad = JSON.stringify({ id: 'a', href: '/relative' });
    expect(featureDetail({ data: bad }, 'en').href).toBeUndefined();
    expect(featureDetail({ data }, 'en').href).toMatch(/^https:\/\//);
  });

  it('uses the record id, not the tile id', () => {
    const detail = featureDetail(
      {
        id: 'ParkingStation/me:parkhuber',
        data: JSON.stringify({ id: 'me:parkhuber' }),
      },
      'en'
    );
    expect(detail.id).toBe('me:parkhuber');
  });

  it('renders booleans and numbers and skips empty values', () => {
    const detail = featureDetail(
      {
        data: JSON.stringify({
          id: 'a',
          active: true,
          capacity: 12,
          empty: '',
        }),
      },
      'en'
    );
    expect(detail.rows.map((row) => row.value)).toEqual(['a', 'true', '12']);
  });
});

describe('clusters', () => {
  const members = JSON.stringify([
    {
      id: 'a',
      key: 'museums.pois',
      data: { id: 'a', title: 'A', title_it: 'A it' },
    },
    { id: 'b', data: { id: 'b', title: 'B' } },
    null,
  ]);

  it('parses members with their titles and keys', () => {
    const list = clusterMembers({ members }, 'it');
    expect(list).toHaveLength(2);
    expect(list[0]).toMatchObject({
      id: 'a',
      title: 'A it',
      titleLang: 'it',
      key: 'museums.pois',
    });
    expect(list[1]).toMatchObject({ id: 'b', title: 'B' });
    expect(list[1]?.key).toBeUndefined();
  });

  it('has no members for large clusters or broken JSON', () => {
    expect(clusterMembers({ count: 40 }, 'en')).toEqual([]);
    expect(clusterMembers({ members: '[nope' }, 'en')).toEqual([]);
  });

  it('reads counts defensively', () => {
    expect(clusterCount({ count: 30 })).toBe(30);
    expect(clusterCount({ count: 'x' })).toBe(1);
    expect(clusterCount({})).toBe(1);
  });

  it.each([
    ['Point', { cluster: true, count: 3 }, 'cluster'],
    ['Point', { count: 4 }, 'cluster'],
    ['Point', { cluster: false, count: 1 }, 'point'],
    ['MultiPoint', {}, 'point'],
    ['LineString', {}, 'line'],
    ['MultiLineString', {}, 'line'],
    ['Polygon', {}, 'polygon'],
  ] as const)('classifies %s %j as %s', (type, properties, kind) => {
    expect(geometryKind(type, properties)).toBe(kind);
  });

  it('takes the first key of a cluster key list', () => {
    expect(firstKey('a.pois,b.pois')).toBe('a.pois');
    expect(firstKey('')).toBeUndefined();
    expect(firstKey(undefined)).toBeUndefined();
  });
});

describe('humanize', () => {
  it.each([
    ['gpstype', 'Gpstype'],
    ['route_short_name', 'Route short name'],
    ['parent-station', 'Parent station'],
  ])('%s -> %s', (key, label) => {
    expect(humanize(key)).toBe(label);
  });
});
