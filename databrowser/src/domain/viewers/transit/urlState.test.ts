// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import {
  parseRecordId,
  recordIdOf,
  transitListSchema,
  transitRecordSchema,
} from './urlState';

describe('the keys of a distribution page', () => {
  it('keep a tab, a search, filters, a sort and a keyset page', () => {
    const state = {
      tab: 'stop_times',
      q: 'walther',
      f: [
        { column: 'trip_id', operator: 'eq' as const, value: '1.T0.1-111.9.R' },
        { column: 'stop_headsign', operator: 'eq.null' as const, value: '' },
        {
          column: 'stop_name',
          operator: 'eq' as const,
          value: 'Bolzano,Piazza(Stazione)',
        },
      ],
      sort: '-arrival_time',
      cursor: 'eyJrIjpbXX0',
      p: 3,
      size: 50,
    };
    const query = transitListSchema.write(state);
    expect(decodeURIComponent(query.toString())).toBe(
      'tab=stop_times&q=walther&f=trip_id.eq.1.T0.1-111.9.R&f=stop_headsign.eq.null&f=stop_name.eq."Bolzano,Piazza(Stazione)"&sort=-arrival_time&cursor=eyJrIjpbXX0&p=3&size=50'
    );
    expect(transitListSchema.read(query)).toEqual(state);
  });

  it('leave out the defaults', () => {
    expect(
      transitListSchema.write({ tab: 'routes', p: 1, size: 25 }).toString()
    ).toBe('tab=routes');
  });

  it('read a link made before where, its former operators renamed', () => {
    expect(
      transitListSchema.read(
        'f=arrival_time.gte.07:00:00&f=arrival_time.lte.09:00:00' +
          '&f=stop_code.isnull.&f=stop_desc.isnotnull' +
          '&f=stop_name.like.Bolzano, Piazza&f=trip_id.eq.1.T0.1-111.9.R'
      ).f
    ).toEqual([
      { column: 'arrival_time', operator: 'gteq', value: '07:00:00' },
      { column: 'arrival_time', operator: 'lteq', value: '09:00:00' },
      { column: 'stop_code', operator: 'eq.null', value: '' },
      { column: 'stop_desc', operator: 'neq.null', value: '' },
      { column: 'stop_name', operator: 'like', value: 'Bolzano, Piazza' },
      { column: 'trip_id', operator: 'eq', value: '1.T0.1-111.9.R' },
    ]);
  });

  it('write a link made before where in the new form', () => {
    const { f } = transitListSchema.read('f=arrival_time.gte.07:00:00');
    expect(decodeURIComponent(transitListSchema.write({ f }).toString())).toBe(
      'f=arrival_time.gteq.07:00:00'
    );
  });

  it('drop a filter with an operator the service does not take', () => {
    expect(
      transitListSchema.read('f=stop_name.between.a&f=stop_name.like.bolzano').f
    ).toEqual([{ column: 'stop_name', operator: 'like', value: 'bolzano' }]);
  });

  it('keep a filter and a sort on the line of a file without a key', () => {
    const query = transitListSchema.write({
      f: [{ column: '_row', operator: 'gt', value: '1' }],
      sort: '-_row',
    });
    expect(transitListSchema.read(query)).toMatchObject({
      f: [{ column: '_row', operator: 'gt', value: '1' }],
      sort: '-_row',
    });
  });

  it('ignore a sort that is not a column name', () => {
    expect(transitListSchema.read('sort=stop_name;--').sort).toBe('');
  });
});

describe('the keys of an entity page', () => {
  it('keep the raw view, the service day and the reference pages', () => {
    expect(
      transitRecordSchema.read('raw=1&date=2026-12-01&refpages=3')
    ).toEqual({ raw: true, date: '2026-12-01', refpages: 3 });
    expect(transitRecordSchema.read('date=1.12.2026').date).toBe('');
  });
});

describe('the record id of an entity', () => {
  it('is its type and its key', () => {
    const id = recordIdOf('stops', 'it:22021:2706:0:2319');
    expect(id).toBe('stops:it:22021:2706:0:2319');
    expect(parseRecordId(id)).toEqual({
      type: 'stops',
      id: 'it:22021:2706:0:2319',
    });
  });

  it.each(['no-type', 'Stops:1', ':1'])('is not read from %s', (id) => {
    expect(parseRecordId(id)).toBeUndefined();
  });
});
