// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { toSeriesSummary } from '../../rows';
import { latestUrl, stationsUrl } from '../../timeseriesApi';
import { emptyAddSeries, type BrowseFilters } from './addSeriesUrlState';
import {
  nextSeriesPage,
  SERIES_FIELDS,
  SERIES_PAGE_SIZE,
  dataTypeStationsQuery,
  stationSearchQuery,
  stationSeriesQuery,
} from './browseQuery';
import { seriesSourcesOf } from './seriesSources';
import { row } from './__fixtures__/series';
import { summary } from './__fixtures__/summaries';

const BASE = 'https://mobility.api.opendatahub.com/v2/flat';

const sources = seriesSourcesOf(
  [
    summary('parking.sbb.timeseries', 'ParkingStation', 'sorigin.eq.SBB'),
    summary('parking.all.timeseries', 'ParkingStation', undefined),
    summary('weather.siag.timeseries', 'MeteoStation', 'sorigin.eq.SIAG'),
  ],
  'en'
);

const filters = (patch: Partial<BrowseFilters> = {}): BrowseFilters => ({
  ...emptyAddSeries().filters,
  ...patch,
});

const station = (text: string | undefined, f: BrowseFilters) => {
  const query = stationSearchQuery(text, f, sources);
  return query && decodeURIComponent(stationsUrl(query));
};

describe('stationSearchQuery', () => {
  it('asks nothing without a text of two characters or a narrowing filter', () => {
    expect(station(undefined, filters())).toBeUndefined();
    expect(station(' a ', filters())).toBeUndefined();
    expect(
      station('a', filters({ freshOnly: true, showInactive: true }))
    ).toBeUndefined();
  });

  it('matches name or code across station types, active stations only', () => {
    expect(station('amba', filters())).toBe(
      `${BASE}/*?select=stype,scode,sname,sorigin,sactive&where=and(or(sname.ire."amba",scode.ire."amba"),sactive.eq.true)&limit=50`
    );
  });

  it('drops the active condition when inactive stations are shown', () => {
    expect(station('amba', filters({ showInactive: true }))).toBe(
      `${BASE}/*?select=stype,scode,sname,sorigin,sactive&where=or(sname.ire."amba",scode.ire."amba")&limit=50`
    );
  });

  it('puts a station type into the path and lists it without a text', () => {
    expect(station(undefined, filters({ stype: 'MeteoStation' }))).toBe(
      `${BASE}/MeteoStation?select=stype,scode,sname,sorigin,sactive&where=sactive.eq.true&limit=50`
    );
  });

  it('cuts by each chosen distribution, several in or()', () => {
    expect(
      station(undefined, filters({ distributions: ['parking.sbb.timeseries'] }))
    ).toBe(
      `${BASE}/*?select=stype,scode,sname,sorigin,sactive&where=and(sactive.eq.true,and(stype.eq."ParkingStation",sorigin.eq.SBB))&limit=50`
    );
    expect(
      station(
        'p',
        filters({
          showInactive: true,
          distributions: ['parking.all.timeseries', 'weather.siag.timeseries'],
        })
      )
    ).toBe(
      `${BASE}/*?select=stype,scode,sname,sorigin,sactive&where=or(and(stype.eq."MeteoStation",sorigin.eq.SIAG),stype.eq."ParkingStation")&limit=50`
    );
  });

  it('ignores a chosen distribution of another station type than the filter', () => {
    expect(
      station(
        'p0',
        filters({
          stype: 'MeteoStation',
          distributions: ['parking.sbb.timeseries'],
        })
      )
    ).toBe(
      `${BASE}/MeteoStation?select=stype,scode,sname,sorigin,sactive&where=and(or(sname.ire."p0",scode.ire."p0"),sactive.eq.true)&limit=50`
    );
  });
});

describe('stationSeriesQuery', () => {
  it('reads every series of the station, selected, whatever the filters', () => {
    expect(
      decodeURIComponent(
        latestUrl(stationSeriesQuery({ stype: 'ParkingStation', scode: '105' }))
      )
    ).toBe(
      `${BASE}/ParkingStation/*/latest?where=scode.eq."105"&select=stype,scode,sname,sorigin,sactive,tname,tdescription,tunit,ttype,mperiod,mvalidtime,mvalue&limit=-1`
    );
  });
});

describe('dataTypeStationsQuery', () => {
  it('asks the first series of a data type across station types, to learn the kind of its values', () => {
    expect(
      decodeURIComponent(
        latestUrl({
          ...dataTypeStationsQuery(
            'air-temperature',
            undefined,
            filters(),
            sources
          ),
        })
      )
    ).toBe(
      `${BASE}/*/air-temperature/latest?where=sactive.eq.true&select=stype,scode,sname,sorigin,sactive,tname,tdescription,tunit,ttype,mperiod,mvalidtime,mvalue&limit=1`
    );
  });

  it('narrows by station name or code and by the filters', () => {
    expect(
      decodeURIComponent(
        latestUrl(
          dataTypeStationsQuery(
            'free',
            ' bozen ',
            filters({
              stype: 'ParkingStation',
              distributions: ['parking.sbb.timeseries'],
              showInactive: true,
            }),
            sources
          )
        )
      )
    ).toBe(
      `${BASE}/ParkingStation/free/latest?where=and(or(sname.ire."bozen",scode.ire."bozen"),and(stype.eq."ParkingStation",sorigin.eq.SBB))&select=stype,scode,sname,sorigin,sactive,tname,tdescription,tunit,ttype,mperiod,mvalidtime,mvalue&limit=1`
    );
  });
});

describe('nextSeriesPage', () => {
  const page = (...values: unknown[]) =>
    values.map((mvalue) =>
      toSeriesSummary(row({ stype: 'MeteoStation', mvalue: mvalue as number }))
    );

  it('reads a thousand series a page, with their values unless the first is JSON', () => {
    expect(nextSeriesPage([page(1)])).toEqual({
      limit: SERIES_PAGE_SIZE,
      select: SERIES_FIELDS,
    });
    const json = nextSeriesPage([page({ predictions: [] })]);
    expect(json.limit).toBe(SERIES_PAGE_SIZE);
    expect(json.select).toContain('mvalidtime');
    expect(json.select).not.toContain('mvalue');
  });
});
