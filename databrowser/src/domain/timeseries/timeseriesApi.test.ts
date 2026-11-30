// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { AxiosError, AxiosHeaders } from 'axios';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// A plain function: a vi.fn that throws fails the test that triggered it
const transport = vi.hoisted(() => ({
  urls: [] as string[],
  signals: [] as (AbortSignal | undefined)[],
  respond: async (): Promise<unknown> => undefined,
}));

vi.mock('axios', async (importOriginal) => {
  const original = await importOriginal<typeof import('axios')>();
  return {
    ...original,
    default: {
      ...original.default,
      create: () => ({
        get: (url: string, config?: { signal?: AbortSignal }) => {
          transport.urls.push(url);
          transport.signals.push(config?.signal);
          return transport.respond();
        },
      }),
    },
  };
});

import {
  andWhere,
  dataTypesUrl,
  fetchDataTypes,
  fetchHistory,
  fetchHistoryPage,
  fetchLatest,
  fetchSparklines,
  fetchStationLatest,
  historyUrl,
  latestUrl,
  sparklineUrl,
  stationLatestUrl,
  stationUrl,
  whereClause,
} from './timeseriesApi';
import type { SeriesScope } from './seriesScope';
import {
  isQuotaError,
  TimeseriesQuotaError,
  TimeseriesRequestError,
} from './timeseriesErrors';

const BASE = 'https://mobility.api.opendatahub.com/v2/flat';

// A distribution of a whole station type, and one cut to an origin (ADR 0042)
const all = (stype: string): SeriesScope => ({ stype, fixed: {} });
const parking = all('ParkingStation');
const sbb: SeriesScope = {
  stype: 'ParkingStation',
  fixed: { where: 'sorigin.eq.SBB', language: 'en' },
};
const DAY = 86_400_000;
const NOW = Date.UTC(2026, 10, 26, 12);

describe('whereClause', () => {
  it('is empty without filters', () => {
    expect(whereClause()).toBeUndefined();
    expect(whereClause({ types: ['free'], stations: [] })).toBeUndefined();
  });

  it('writes one clause bare and several in and()', () => {
    expect(whereClause({ active: true })).toBe('sactive.eq.true');
    expect(
      whereClause({
        stations: ['103', 'SBB:03413'],
        periods: [300, 600],
        active: false,
        forecast: true,
      })
    ).toBe(
      'and(scode.in.("103","SBB:03413"),mperiod.in.(300,600),sactive.eq.false,ttype.eq."Forecast")'
    );
    expect(whereClause({ forecast: true })).toBe('ttype.eq."Forecast"');
  });

  it('keeps the rows without a ttype when it excludes forecasts', () => {
    // The live API drops them on a bare ttype.neq: 60 of 252 Bicycle rows
    // came back, 192 have no ttype
    expect(whereClause({ forecast: false })).toBe(
      'or(ttype.eq.null,ttype.neq."Forecast")'
    );
    expect(whereClause({ forecast: false, active: true })).toBe(
      'and(sactive.eq.true,or(ttype.eq.null,ttype.neq."Forecast"))'
    );
  });

  it('searches the station name, the data type name and its description alike', () => {
    expect(whereClause({ search: 'NO2' })).toBe(
      'or(sname.ire."NO2",tname.ire."NO2",tdescription.ire."NO2")'
    );
    expect(whereClause({ search: ' a.b ', active: true })).toBe(
      'and(or(sname.ire."a\\\\.b",tname.ire."a\\\\.b",tdescription.ire."a\\\\.b"),sactive.eq.true)'
    );
    expect(whereClause({ search: '  ' })).toBeUndefined();
  });

  // Verified live: `sname.ire."A\\.S\\.M\\."` finds the station A.S.M. and
  // `"P\\.rk"` does not find Park, so the quote layer takes the backslash of
  // the regular expression once
  it('escapes the regular expression of a search and the quotes of a value', () => {
    expect(whereClause({ q: ' P03 (a.b) ' })).toBe(
      'sname.ire."P03 \\\\(a\\\\.b\\\\)"'
    );
    expect(whereClause({ stations: ['a"b'] })).toBe('scode.in.("a\\"b")');
  });
});

describe('latestUrl', () => {
  it('reads all data types with the default limit', () => {
    expect(latestUrl({ scope: all('ParkingStation') })).toBe(
      `${BASE}/ParkingStation/*/latest?limit=200`
    );
  });

  it('puts data types in the path and paging and filters in the query', () => {
    expect(
      latestUrl({
        scope: all('ParkingStation'),
        filters: { types: ['free', 'occupied'], stations: ['103'] },
        offset: 400,
        limit: 200,
      })
    ).toBe(
      `${BASE}/ParkingStation/free,occupied/latest?where=${encodeURIComponent(
        'scode.in.("103")'
      )}&limit=200&offset=400`
    );
  });

  it('ands a filter of the API language with the filters', () => {
    expect(
      decodeURIComponent(
        latestUrl({
          scope: all('ParkingSensor'),
          filters: { active: true },
          where: 'mvalue.gt.10',
          offset: 200,
          limit: 50,
        })
      )
    ).toBe(
      `${BASE}/ParkingSensor/*/latest?where=and(sactive.eq.true,mvalue.gt.10)&limit=50&offset=200`
    );
    expect(andWhere(undefined, 'a.eq.1', '')).toBe('a.eq.1');
    expect(andWhere()).toBeUndefined();
  });

  it('encodes names with special characters', () => {
    expect(
      latestUrl({ scope: all('A B'), filters: { types: ['x/y z'] }, limit: -1 })
    ).toBe(`${BASE}/A%20B/x%2Fy%20z/latest?limit=-1`);
  });

  it('builds the latest of one station', () => {
    expect(stationLatestUrl(parking, '113')).toBe(
      `${BASE}/ParkingStation/*/latest?where=${encodeURIComponent(
        'scode.in.("113")'
      )}&limit=-1`
    );
  });
});

describe('stationUrl', () => {
  it('asks the inventory for one row of the station, within the scope', () => {
    expect(stationUrl(parking, '113')).toBe(
      `${BASE}/ParkingStation?where=${encodeURIComponent(
        'scode.in.("113")'
      )}&select=scode&limit=1`
    );
    expect(
      Object.fromEntries(new URL(stationUrl(sbb, '113')).searchParams)
    ).toEqual({
      where: 'and(sorigin.eq.SBB,scode.in.("113"))',
      select: 'scode',
      limit: '1',
      language: 'en',
    });
  });
});

describe('sparklineUrl', () => {
  it('asks for every period of one data type of several stations', () => {
    expect(
      decodeURIComponent(
        sparklineUrl(parking, ['105', '106'], 'occupied', {
          from: Date.UTC(2026, 10, 25, 12),
          to: Date.UTC(2026, 10, 26, 12),
        })
      )
    ).toBe(
      `${BASE}/ParkingStation/occupied/2026-11-25T12:00:00.000Z/2026-11-26T12:00:00.000Z?where=scode.in.("105","106")&select=scode,mvalidtime,mvalue,mperiod&limit=-1`
    );
  });
});

describe('historyUrl', () => {
  const range = { from: Date.UTC(2026, 10, 25), to: Date.UTC(2026, 10, 26) };
  const ref = {
    stype: 'ParkingStation',
    scode: '113',
    tname: 'free',
    mperiod: 300,
  };

  it('asks for every value of the series in the range', () => {
    expect(historyUrl(parking, ref, range)).toBe(
      `${BASE}/ParkingStation/free/2026-11-25T00:00:00.000Z/2026-11-26T00:00:00.000Z?where=${encodeURIComponent(
        'and(scode.eq."113",mperiod.eq.300)'
      )}&select=mvalidtime%2Cmvalue&limit=-1`
    );
  });

  it('selects the leaf of a JSON series', () => {
    const url = historyUrl(
      parking,
      { ...ref, leaf: 'predictions.0.dayOfWeek' },
      range
    );
    expect(url).toContain(
      `select=${encodeURIComponent('mvalidtime,mvalue.predictions.0.dayOfWeek')}`
    );
  });

  it('encodes a data type name', () => {
    expect(historyUrl(parking, { ...ref, tname: 'a b/c' }, range)).toContain(
      '/ParkingStation/a%20b%2Fc/2026'
    );
  });
});

describe('a scope cut to an origin', () => {
  const ref = {
    stype: 'ParkingStation',
    scode: '113',
    tname: 'free',
    mperiod: 300,
  };
  const range = { from: Date.UTC(2026, 10, 25), to: Date.UTC(2026, 10, 26) };
  const query = (url: string) =>
    Object.fromEntries(new URL(url).searchParams.entries());

  it('narrows every request by the fixed query and carries its other keys', () => {
    expect(query(latestUrl({ scope: sbb, filters: { active: true } }))).toEqual(
      {
        where: 'and(sorigin.eq.SBB,sactive.eq.true)',
        limit: '200',
        language: 'en',
      }
    );
    expect(query(latestUrl({ scope: sbb }))).toEqual({
      where: 'sorigin.eq.SBB',
      limit: '200',
      language: 'en',
    });
    expect(query(stationLatestUrl(sbb, '113')).where).toBe(
      'and(sorigin.eq.SBB,scode.in.("113"))'
    );
    expect(query(historyUrl(sbb, ref, range))).toMatchObject({
      where: 'and(sorigin.eq.SBB,and(scode.eq."113",mperiod.eq.300))',
      language: 'en',
    });
    expect(query(sparklineUrl(sbb, ['105'], 'free', range)).where).toBe(
      'and(sorigin.eq.SBB,scode.in.("105"))'
    );
    expect(query(dataTypesUrl(sbb))).toEqual({
      select: 'tname,tdescription',
      limit: '-1',
      where: 'sorigin.eq.SBB',
      language: 'en',
    });
  });

  it('keeps the fixed value of a key the API cannot combine', () => {
    expect(
      query(
        latestUrl({ scope: { stype: 'X', fixed: { limit: '5' } }, limit: 50 })
      ).limit
    ).toBe('5');
  });
});

const respondWith = (value: unknown) => {
  transport.respond = async () => value;
};

describe('requests', () => {
  beforeEach(() => {
    transport.urls = [];
    transport.signals = [];
  });

  it('maps a latest page and says when another may follow', async () => {
    respondWith({
      data: {
        offset: 0,
        limit: 2,
        data: [
          { scode: '103', tname: 'free', mperiod: 300, mvalue: 154 },
          { scode: '103', tname: 'occupied', mperiod: 300, mvalue: 249 },
        ],
      },
    });
    const page = await fetchLatest({ scope: all('ParkingStation'), limit: 2 });
    expect(page.hasMore).toBe(true);
    expect(page.rows.map((r) => r.key)).toEqual([
      'ParkingStation~103~free~300',
      'ParkingStation~103~occupied~300',
    ]);
    expect(transport.urls).toEqual([`${BASE}/ParkingStation/*/latest?limit=2`]);
  });

  it('has no next page after a short one or with limit -1', async () => {
    respondWith({
      data: {
        offset: 0,
        limit: 200,
        data: [{ scode: 'a', tname: 't', mperiod: 60 }],
      },
    });
    expect((await fetchLatest({ scope: all('X') })).hasMore).toBe(false);
    respondWith({ data: { offset: 0, limit: -1, data: [] } });
    expect((await fetchLatest({ scope: all('X'), limit: -1 })).hasMore).toBe(
      false
    );
  });

  it('reads the latest of a station', async () => {
    respondWith({
      data: {
        offset: 0,
        limit: -1,
        data: [
          {
            stype: 'ParkingStation',
            scode: '113',
            tname: 'free',
            mperiod: 300,
          },
        ],
      },
    });
    expect(await fetchStationLatest(parking, '113')).toHaveLength(1);
  });

  const ref = {
    stype: 'ParkingStation',
    scode: '113',
    tname: 'free',
    mperiod: 300,
  };

  it('reads the history of a range up to 5 days', async () => {
    respondWith({
      data: {
        offset: 0,
        limit: -1,
        data: [{ mvalidtime: '2026-11-25 00:00:00.000+0000', mvalue: 363 }],
      },
    });
    expect(
      await fetchHistory(parking, ref, { from: NOW - 5 * DAY, to: NOW })
    ).toEqual([{ t: Date.UTC(2026, 10, 25), value: 363 }]);
  });

  it('refuses a range over 5 days without a request, for any caller', async () => {
    for (const span of [5 * DAY + 1, 6 * DAY, 90 * DAY]) {
      const err = await fetchHistory(parking, ref, {
        from: NOW - span,
        to: NOW,
      }).catch((e: unknown) => e);
      expect(isQuotaError(err)).toBe(true);
      expect(err).toMatchObject({ reason: 'range-too-long' });
    }
    expect(transport.urls).toEqual([]);
  });

  it('refuses an invalid range without a request', async () => {
    const err = await fetchHistory(parking, ref, { from: NOW, to: NOW }).catch(
      (e: unknown) => e
    );
    expect(err).toBeInstanceOf(TimeseriesRequestError);
    expect(err).toMatchObject({ reason: 'invalid-range' });
    expect(transport.urls).toEqual([]);
  });

  it('hands the abort signal to every request', async () => {
    const controller = new AbortController();
    respondWith({ data: { offset: 0, limit: 200, data: [] } });
    await fetchLatest({ scope: all('X') }, controller.signal);
    await fetchStationLatest(all('X'), '1', controller.signal);
    await fetchHistory(
      parking,
      ref,
      { from: NOW - DAY, to: NOW },
      controller.signal
    );
    expect(transport.signals).toEqual([
      controller.signal,
      controller.signal,
      controller.signal,
    ]);
  });

  it('hands back the history response as the API sends it', async () => {
    const page = {
      offset: 0,
      limit: -1,
      data: [{ mvalidtime: '2026-11-25 00:00:00.000+0000', mvalue: 363 }],
    };
    respondWith({ data: page });
    expect(
      await fetchHistoryPage(parking, ref, { from: NOW - DAY, to: NOW })
    ).toEqual(page);
  });

  it('keeps the numbers of the smallest period of each station', async () => {
    const at = (h: number, m = 0) =>
      `2026-11-26 ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00.000+0000`;
    respondWith({
      data: {
        offset: 0,
        limit: -1,
        data: [
          { scode: '105', mvalidtime: at(10), mvalue: 5, mperiod: 600 },
          { scode: '105', mvalidtime: at(10, 5), mvalue: 7, mperiod: 300 },
          { scode: '105', mvalidtime: at(10), mvalue: 6, mperiod: 300 },
          { scode: '106', mvalidtime: at(10), mvalue: 'LOW', mperiod: 300 },
        ],
      },
    });
    const lines = await fetchSparklines(
      parking,
      'occupied',
      { from: NOW - DAY, to: NOW },
      ['105', '106', '107']
    );
    expect([...lines]).toEqual([
      [
        '105',
        {
          period: 300,
          points: [
            { t: Date.UTC(2026, 10, 26, 10), value: 6 },
            { t: Date.UTC(2026, 10, 26, 10, 5), value: 7 },
          ],
        },
      ],
      ['106', null],
      ['107', null],
    ]);
    expect(transport.urls).toHaveLength(1);
  });

  it('lists the data types of a station type once each', async () => {
    respondWith({
      data: {
        offset: 0,
        limit: -1,
        data: [
          { tname: 'occupied', tdescription: 'Occupied spaces' },
          { tname: 'free', tdescription: '' },
          { tname: 'occupied', tdescription: 'Occupied spaces' },
        ],
      },
    });
    expect(await fetchDataTypes(parking)).toEqual([
      { tname: 'free', description: undefined },
      { tname: 'occupied', description: 'Occupied spaces' },
    ]);
    expect(transport.urls).toEqual([
      `${BASE}/ParkingStation/*/latest?select=${encodeURIComponent('tname,tdescription')}&limit=-1`,
    ]);
  });

  it('surfaces a 429 of the API as a quota error', async () => {
    const quota = new AxiosError(
      'limit',
      'ERR_BAD_REQUEST',
      undefined,
      undefined,
      {
        status: 429,
        statusText: '',
        headers: {},
        config: { headers: new AxiosHeaders() },
        data: {
          policy: 'Registered',
          message: 'You have exceeded the date range limit of 30 days',
        },
      }
    );
    transport.respond = async () => {
      throw quota;
    };
    const err = await fetchHistory(parking, ref, {
      from: NOW - 2 * DAY,
      to: NOW,
    }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(TimeseriesQuotaError);
    expect(err).toMatchObject({
      reason: 'quota-exceeded',
      policy: 'Registered',
    });
  });
});
