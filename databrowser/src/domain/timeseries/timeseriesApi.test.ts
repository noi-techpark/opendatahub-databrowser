// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { AxiosError, AxiosHeaders } from 'axios';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// A plain function: a vi.fn that throws fails the test that triggered it
const transport = vi.hoisted(() => ({
  urls: [] as string[],
  signals: [] as (AbortSignal | undefined)[],
  respond: async (url: string): Promise<unknown> => void url,
}));

const session = vi.hoisted(() => ({ signedIn: false }));

vi.mock('../auth/dataApiSession', () => ({
  sendsDataApiBearer: () => session.signedIn,
  dataApiBearer: { token: async () => null, renewed: async () => null },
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
          return transport.respond(url);
        },
        interceptors: { request: { use: () => 0 }, response: { use: () => 0 } },
      }),
    },
  };
});

import {
  andWhere,
  dataTypePairsUrl,
  dataTypesUrl,
  equals,
  fetchDataTypePairs,
  fetchStations,
  matchText,
  stationsUrl,
  fetchDataTypes,
  fetchHistory,
  fetchHistoryBatch,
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

  it('selects the fields a request names', () => {
    expect(
      decodeURIComponent(
        latestUrl({
          scope: all('*'),
          filters: { types: ['air-temperature'] },
          select: ['stype', 'scode', 'mvalidtime'],
          limit: 50,
        })
      )
    ).toBe(
      `${BASE}/*/air-temperature/latest?select=stype,scode,mvalidtime&limit=50`
    );
  });

  it('builds the latest of one station', () => {
    expect(stationLatestUrl(parking, '113')).toBe(
      `${BASE}/ParkingStation/*/latest?where=${encodeURIComponent(
        'scode.in.("113")'
      )}&limit=-1`
    );
  });
});

describe('stationsUrl', () => {
  it('searches stations across station types by a filter, selected and paged', () => {
    expect(
      decodeURIComponent(
        stationsUrl({
          stype: '*',
          where: matchText(['sname', 'scode'], ' laurin '),
          limit: 50,
          offset: 50,
        })
      )
    ).toBe(
      `${BASE}/*?select=stype,scode,sname,sorigin,sactive&where=or(sname.ire."laurin",scode.ire."laurin")&limit=50&offset=50`
    );
  });

  it('lists the stations of one type without a filter', () => {
    expect(stationsUrl({ stype: 'MeteoStation', limit: 50 })).toBe(
      `${BASE}/MeteoStation?select=${encodeURIComponent(
        'stype,scode,sname,sorigin,sactive'
      )}&limit=50`
    );
  });
});

describe('matchText and equals', () => {
  it('writes one field bare and several in or(), the text escaped', () => {
    // The regular expression is escaped, then the quoted value's backslashes
    expect(matchText(['sname'], 'a.b')).toBe(String.raw`sname.ire."a\\.b"`);
    expect(matchText(['sname', 'scode'], '^105')).toBe(
      String.raw`or(sname.ire."\\^105",scode.ire."\\^105")`
    );
    expect(equals('scode', 'say "x"')).toBe(String.raw`scode.eq."say \"x\""`);
  });
});

describe('dataTypePairsUrl', () => {
  it('asks once for every pair of station type and data type, selected', () => {
    expect(decodeURIComponent(dataTypePairsUrl())).toBe(
      `${BASE}/*/*?select=stype,tname,tdescription,tunit,ttype&limit=-1`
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
    session.signedIn = false;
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

  it('reads a page of stations and says when another may follow', async () => {
    const rows = [
      {
        stype: 'ParkingStation',
        scode: '105',
        sname: 'P05 - Laurin',
        sorigin: 'FAMAS',
        sactive: true,
      },
    ];
    respondWith({ data: { offset: 0, limit: 1, data: rows } });
    expect(await fetchStations({ stype: '*', limit: 1 })).toEqual({
      rows,
      hasMore: true,
    });
    respondWith({ data: { offset: 0, limit: 50, data: rows } });
    expect((await fetchStations({ stype: '*', limit: 50 })).hasMore).toBe(
      false
    );
  });

  it('reads the data type pairs as the API sends them', async () => {
    const pairs = [
      { stype: 'MeteoStation', tname: 'air-temperature', tunit: '°C' },
    ];
    respondWith({ data: { offset: 0, limit: -1, data: pairs } });
    expect(await fetchDataTypePairs()).toEqual(pairs);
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

  it('refuses a range over 5 days without a request to a person who is not signed in', async () => {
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

  it('asks the range of a signed-in person, up to 1000 days, at once', async () => {
    session.signedIn = true;
    respondWith({ data: { offset: 0, limit: -1, data: [] } });
    await fetchHistory(parking, ref, { from: NOW - 1000 * DAY, to: NOW });
    expect(transport.urls).toEqual([
      historyUrl(parking, ref, { from: NOW - 1000 * DAY, to: NOW }),
    ]);
  });

  // The API's plan of a signed-in person may allow 1000 days a request
  describe('a longer range of a signed-in person', () => {
    const from = NOW - 2500 * DAY;
    const windows = [
      { from, to: from + 1000 * DAY },
      { from: from + 1000 * DAY, to: from + 2000 * DAY },
      { from: from + 2000 * DAY, to: NOW },
    ];
    const at = (ms: number) =>
      new Date(ms).toISOString().replace('T', ' ').replace('Z', '+0000');
    // Each window answers one value per station at its start
    const answerByWindow = (stations: string[]) => {
      transport.respond = async (url: string) => {
        const start = windows.find((w) =>
          url.includes(`/${new Date(w.from).toISOString()}/`)
        )!.from;
        return {
          data: {
            offset: 0,
            limit: -1,
            data: stations.map((scode, i) => ({
              scode,
              mvalidtime: at(start),
              mvalue: i,
            })),
          },
        };
      };
    };

    beforeEach(() => {
      session.signedIn = true;
    });

    it('is asked in consecutive windows, oldest first, and read as one series', async () => {
      answerByWindow(['113']);
      const points = await fetchHistory(parking, ref, { from, to: NOW });
      expect(transport.urls).toEqual(
        windows.map((w) => historyUrl(parking, ref, w))
      );
      expect(points.map((p) => p.t)).toEqual(windows.map((w) => w.from));
    });

    it('is one page of the rows of every window', async () => {
      answerByWindow(['113']);
      const page = await fetchHistoryPage(parking, ref, { from, to: NOW });
      expect(page.limit).toBe(-1);
      expect(page.data).toHaveLength(3);
    });

    it('gives each station of a batch its values of every window', async () => {
      answerByWindow(['113', '114']);
      const series = { stype: 'ParkingStation', tname: 'free', mperiod: 300 };
      const byStation = await fetchHistoryBatch(
        parking,
        series,
        ['113', '114'],
        { from, to: NOW }
      );
      expect(transport.urls).toHaveLength(3);
      for (const scode of ['113', '114']) {
        expect(byStation.get(scode)!.map((p) => p.t)).toEqual(
          windows.map((w) => w.from)
        );
      }
    });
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
