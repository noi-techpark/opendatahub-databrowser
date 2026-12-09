// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { flushPromises, VueWrapper } from '@vue/test-utils';
import { DateRangePicker } from 'opendatahub-vue-design';
import { whenTourStepsPresent } from 'opendatahub-vue-design/tour-testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { router } from '@/routes';
import {
  closePage,
  dataRequests,
  headerControls,
  openPage,
  settle,
  tableReady,
  text,
} from '../../../pages/__fixtures__/catalogPages';
import { fixture, http } from '../../../pages/__fixtures__/recordedHttp';
import { decodeChartsState } from '../../timeseries/chartsUrlState';
import { SeriesRef, seriesKey } from '../../timeseries/seriesKey';
import { whatsNew } from '../../tour/whatsNew';

// The bodies of the timeseries viewers, mounted through the real routes on
// recorded responses: the series list and the series page of a .latest
// dataset, and the series table and row actions of the stations

vi.hoisted(() => {
  process.env.TZ = 'Europe/Rome';
});

vi.mock('axios', async (importOriginal) => {
  const actual = await importOriginal<typeof import('axios')>();
  const { recordedAdapter } =
    await import('../../../pages/__fixtures__/recordedHttp');
  actual.default.defaults.adapter = recordedAdapter(actual.AxiosError);
  return actual;
});

vi.mock('swagger-client', () => ({
  default: async () => ({ spec: { openapi: '3.0.1', paths: {} } }),
}));

vi.setConfig({ testTimeout: 20000 });

const NOW = Date.UTC(2026, 10, 26, 12);
const LATEST = '/v2/flat/ParkingStation/*/latest';

const ref = (tname: string, mperiod = 300): SeriesRef => ({
  stype: 'ParkingStation',
  scode: '105',
  tname,
  mperiod,
});

const plugs: SeriesRef = {
  stype: 'ParkingStation',
  scode: '105',
  tname: 'plug-states',
  mperiod: 120,
};

// The latest of station 105 with a JSON series next to the recorded ones
const withJsonSeries = () => {
  const recorded = fixture<{ data: object[] }>('parking-station-record.json');
  http.answers[LATEST] = {
    offset: 0,
    limit: 200,
    data: [
      ...recorded.data,
      {
        stype: 'ParkingStation',
        scode: '105',
        sname: 'P05 - Laurin',
        sactive: true,
        tname: 'plug-states',
        tdescription: 'Plug states',
        tunit: '',
        mperiod: 120,
        mvalue: { plugs: { 1: { status: 'OCCUPIED', power: 22 } } },
        mvalidtime: '2026-11-26 11:46:00.000+0000',
      },
    ],
  };
};

// Recorded latest rows of station 105, as the API answers one series
const latestOf = (series: SeriesRef) => {
  const rows = (http.answers[LATEST] ??
    fixture('parking-station-record.json')) as {
    data: { tname: string; mperiod: number }[];
  };
  http.answers[`/v2/flat/ParkingStation/${series.tname}/latest`] = {
    offset: 0,
    limit: 1,
    data: rows.data.filter(
      (row) => row.tname === series.tname && row.mperiod === series.mperiod
    ),
  };
};

const answerHistory = (series: SeriesRef, values: (number | string)[]) => {
  const field = series.leaf ? `mvalue.${series.leaf}` : 'mvalue';
  latestOf(series);
  http.histories[
    `/v2/flat/ParkingStation/${series.tname}?select=mvalidtime,${field}`
  ] = {
    offset: 0,
    limit: -1,
    data: values.map((value, i) => ({
      mvalidtime: new Date(NOW - (values.length - i) * 3_600_000).toISOString(),
      [field]: value,
    })),
  };
};

const query = () => router.currentRoute.value.query;

// Data type, station and value of each row, every text of a cell apart
const rowTexts = (w: VueWrapper) =>
  w.findAll('#dataset-table tbody tr').map((tr) =>
    tr
      .findAll('td')
      .slice(1, 4)
      .map((td) =>
        td
          .findAll('span, code')
          .filter(
            (node) =>
              node.element.children.length === 0 &&
              node.element.closest('[data-test="series-phone-summary"]') == null
          )
          .map((node) => node.text().trim())
          .join(' ')
      )
      .join(' | ')
  );

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
  http.reset();
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  vi.spyOn(console, 'debug').mockImplementation(() => undefined);
  localStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
  closePage();
});

describe('the series list', () => {
  it('lists the latest series with fixed columns, paging by offset', async () => {
    const w = await openPage('/catalog/datasets/parking-stations.latest');
    await settle(tableReady);

    expect(dataRequests()).toEqual([`${LATEST}?limit=15`]);
    expect(text(w, '#dataset-table thead th')).toEqual([
      '',
      'Data type',
      'Station',
      'Value',
      'Unit',
      'Valid time',
      'Period',
      'Detail',
    ]);
    expect(rowTexts(w)).toEqual([
      'occupied | P13 – Direzional Park ParkingStation · 113 Active | 0',
      'free | P13 – Direzional Park ParkingStation · 113 Active | 114',
      'occupied | P02 - City parking ParkingStation · 102 Inactive | 233',
    ]);
    expect(w.find('[data-test="dataset-detail-link"]').attributes('href')).toBe(
      '/catalog/datasets/parking-stations.latest/records/ParkingStation~113~occupied~300'
    );
  });

  it('keeps the legacy where, limit and offset of the address', async () => {
    const w = await openPage(
      '/catalog/datasets/parking-stations.latest?where=sactive.eq.true&offset=200&limit=50&select=scode,mvalue'
    );
    await settle(tableReady);

    expect(dataRequests()).toEqual([
      `${LATEST}?where=sactive.eq.true&limit=50&offset=200`,
    ]);
    expect(
      w.findAll('[data-test="filter-chips"] li').map((c) => c.text())
    ).toEqual(['API filter: sactive.eq.true']);
    expect(query().select).toBe('scode,mvalue');

    await w.find('[data-test="filter-chips"] li button').trigger('click');
    await settle(() => query().where == null);
    expect(query()).toMatchObject({ limit: '50', select: 'scode,mvalue' });
    expect(query().offset).toBeUndefined();
  });

  it('goes to the next page by offset', async () => {
    const w = await openPage(
      '/catalog/datasets/parking-stations.latest?limit=3'
    );
    await settle(tableReady);
    await w.find('[data-test="dataset-table-next-page"]').trigger('click');
    await settle(() => query().offset === '3');
    expect(dataRequests().at(-1)).toBe(`${LATEST}?limit=3&offset=3`);
  });

  it('writes ticked series to the address and sends them to the charts', async () => {
    const w = await openPage('/catalog/datasets/parking-stations.latest');
    await settle(tableReady);

    await w.findAll('[data-test="series-select"] input')[1].setValue(true);
    await settle(() => query().sel != null);
    expect(query().sel).toBe('ParkingStation~113~free~300');
    expect(w.find('[data-test="series-selection-bar"]').text()).toContain(
      '1 selected'
    );

    await w.find('[data-test="series-add-to-chart"]').trigger('click');
    await settle(() => router.currentRoute.value.path === '/charts');
    expect(decodeChartsState(query()).panels).toEqual([
      {
        id: 'a',
        keys: ['parking-stations.latest@ParkingStation~113~free~300'],
      },
    ]);
  });

  it('lists the leaves of a JSON series below it, expanded in the address', async () => {
    withJsonSeries();
    const w = await openPage('/catalog/datasets/parking-stations.latest');
    await settle(tableReady);
    expect(w.findAll('#dataset-table tbody tr')).toHaveLength(4);

    await w.find('[data-test="series-leaves-toggle"]').trigger('click');
    await settle((w) => w.findAll('#dataset-table tbody tr').length === 6);
    expect(query().ex).toBe(seriesKey(plugs));
    expect(rowTexts(w).slice(4)).toEqual([
      '› plugs.1.status | P05 - Laurin ParkingStation · 105 Active | OCCUPIED',
      '› plugs.1.power | P05 - Laurin ParkingStation · 105 Active | 22',
    ]);
  });
});

describe('the header of the series viewer', () => {
  const recordUrl = (key: string) =>
    `/catalog/datasets/parking-stations.latest/records/${encodeURIComponent(key)}`;

  it('offers the filters on the list of series', async () => {
    const w = await openPage('/catalog/datasets/parking-stations.latest');
    await settle(tableReady);
    expect(headerControls(w).filters).toBe('enabled');
  });

  it('offers no filters on one series, which the list alone has', async () => {
    answerHistory(ref('occupied'), [30, 33]);
    const w = await openPage(recordUrl(seriesKey(ref('occupied'))));
    await settle((w) => w.find('[data-test="series-facts"]').exists());
    expect(headerControls(w).filters).toBe('absent');
  });
});

describe('the series page', () => {
  const recordUrl = (key: string, search = '') =>
    `/catalog/datasets/parking-stations.latest/records/${encodeURIComponent(key)}${search}`;

  it('draws a number series and shows its facts, with its own sub-bar', async () => {
    answerHistory(ref('occupied'), [30, 33]);
    const w = await openPage(recordUrl(seriesKey(ref('occupied'))));
    await settle(
      (w) =>
        w.find('[data-testid="series-chart"]').attributes('data-state') ===
        'ready'
    );

    expect(w.find('[data-test="series-page-navigation"]').exists()).toBe(true);
    expect(w.findAll('[data-test="table-view-link"]')).toHaveLength(1);
    expect(w.find('h2').text()).toContain('occupied');
    expect(w.find('[data-test="series-facts"]').text()).toContain(
      'P05 - Laurin'
    );
    expect(w.findAll('[data-testid="series-chart-line"]')).toHaveLength(1);
    expect(
      dataRequests().filter((url) => url.includes('/occupied/2026-'))
    ).toHaveLength(1);
    // The header loads no configured record for a series
    expect(
      dataRequests().some((url) => url.includes('scode.eq.%22ParkingStation'))
    ).toBe(false);
  });

  it('names its station as a reference to the station in the inventory of the collection', async () => {
    answerHistory(ref('occupied'), [30, 33]);
    const w = await openPage(recordUrl(seriesKey(ref('occupied'))));
    const link = '[data-test="series-station"] a';
    await settle((w) => w.find(link).exists());

    expect(dataRequests()).toContain(
      '/v2/flat/ParkingStation?where=scode.in.(%22105%22)&select=scode&limit=1'
    );
    const station = w.find('[data-test="series-station"]');
    expect(station.text()).toContain('Reference');
    expect(w.find(link).text()).toBe('P05 - Laurin');
    expect(w.find(link).attributes('href')).toBe(
      '/catalog/datasets/parking-stations.inventory/records/105'
    );
  });

  it('names its station as text when no inventory lists it', async () => {
    answerHistory(ref('occupied'), [30, 33]);
    http.answers['/v2/flat/ParkingStation'] = { offset: 0, limit: 1, data: [] };
    const w = await openPage(recordUrl(seriesKey(ref('occupied'))));
    await settle(() =>
      dataRequests().some((url) => url.startsWith('/v2/flat/ParkingStation?'))
    );
    await flushPromises();

    const station = w.find('[data-test="series-station"]');
    expect(station.text()).toContain('P05 - Laurin');
    expect(station.find('a').exists()).toBe(false);
  });

  it('shows the exact request and the response on the JSON tab', async () => {
    answerHistory(ref('free'), [57]);
    const w = await openPage(recordUrl(seriesKey(ref('free')), '?tab=json'));
    await settle((w) => w.find('[data-test="series-response"]').exists());
    expect(w.find('[data-test="series-request"]').text()).toMatch(
      /^GET https:\/\/mobility\.api\.opendatahub\.com\/v2\/flat\/ParkingStation\/free\/[^/]+\/[^?]+\?where=and\(scode\.eq\.%22105%22%2Cmperiod\.eq\.300\)&select=mvalidtime%2Cmvalue&limit=-1$/
    );
    expect(
      JSON.parse(w.find('[data-test="series-response"]').text()).data
    ).toHaveLength(1);
  });

  it('draws a text series as a band and refuses a range over 5 days', async () => {
    const level = ref('parking-forecast-rmse-30', 1800);
    latestOf(level);
    const w = await openPage(
      recordUrl(seriesKey(level), '?t=2026-11-01T00:00Z~2026-11-26T00:00Z')
    );
    await settle((w) => w.find('[data-test="series-clamped"]').exists());
    expect(w.find('[data-test="series-clamped"]').text()).toContain('5 days');

    // RangePicker.test.ts shows the picker refusing the days and times past it
    expect(w.findComponent(DateRangePicker).props('maxSpanDays')).toBe(5);
  });

  it('draws the ticked leaves of a JSON series and lists its leaves', async () => {
    withJsonSeries();
    const status = { ...plugs, leaf: 'plugs.1.status' };
    answerHistory(status, ['FREE', 'OCCUPIED']);
    const w = await openPage(
      recordUrl(
        seriesKey(plugs),
        `?lv=${encodeURIComponent(seriesKey(status))}`
      )
    );
    await settle(
      (w) =>
        w.find('[data-testid="series-chart"]').attributes('data-state') ===
        'ready'
    );

    expect(
      w.findAll('[data-testid="chart-legend-item"]').map((i) => i.text())
    ).toEqual(['plugs.1.status']);
    expect(w.findAll('[data-testid="series-chart-band-segment"]')).toHaveLength(
      2
    );
    expect(text(w, '#dataset-table thead th').slice(1, 4)).toEqual([
      'JSON path',
      'Kind',
      'Latest value',
    ]);
    const ticks = w
      .findAll('[data-test="series-select"] input')
      .map((input) => (input.element as HTMLInputElement).checked);
    expect(ticks).toEqual([true, false]);

    await w.findAll('[data-test="series-select"] input')[1].setValue(true);
    await settle(() => String(query().lv).split(',').length === 2);
    expect(query().lv).toBe(
      `${seriesKey(status)},${seriesKey({ ...plugs, leaf: 'plugs.1.power' })}`
    );
  });

  it.each([
    ['a station code', '105'],
    [
      'a series key of another station type',
      'EChargingStation~105~number-available~1',
    ],
  ])('says that %s is not a series', async (_, id) => {
    const w = await openPage(
      `/catalog/datasets/parking-stations.latest/records/${encodeURIComponent(id)}`
    );
    await settle((w) => w.find('[data-test="series-unknown"]').exists());
    expect(w.find('[data-test="series-page"]').exists()).toBe(false);
    expect(w.find('[data-test="table-view-link"]').exists()).toBe(false);
  });
});

describe('the Timeseries category of a station', () => {
  it('lists every series of the station, each row opening its series page', async () => {
    const w = await openPage(
      '/catalog/datasets/parking-stations.inventory/records/105#measurements'
    );
    await settle(tableReady);

    expect(dataRequests()).toContain(
      `${LATEST}?where=scode.in.(%22105%22)&limit=-1`
    );
    expect(w.findAll('#dataset-table tbody tr')).toHaveLength(3);
    await settle((w) => w.find('[data-test="dataset-detail-link"]').exists());
    expect(
      w.find('[data-test="dataset-detail-link"]').attributes('href')
    ).toMatch(
      /^\/catalog\/datasets\/parking-stations\.latest\/records\/ParkingStation~105~/
    );

    const before = dataRequests().length;
    await w.findAll('[data-test="series-select"] input')[0].setValue(true);
    await settle(() => query().sel != null);
    expect(router.currentRoute.value.hash).toBe('#measurements');
    expect(dataRequests()).toHaveLength(before);
  });
});

describe("the What's new tour on a station", () => {
  it('finds the live free series by its period, and Add to chart once it is ticked', async () => {
    const recorded = fixture<{ data: { tname: string; mperiod: number }[] }>(
      'parking-station-record.json'
    );
    const free = recorded.data.find((row) => row.tname === 'free')!;
    http.answers[LATEST] = {
      offset: 0,
      limit: 200,
      data: [...recorded.data, { ...free, mperiod: 600 }],
    };
    const w = await openPage(
      '/catalog/datasets/parking-stations.inventory/records/105#measurements'
    );
    await settle(tableReady);
    const [, select] = await whenTourStepsPresent(whatsNew, [
      'parking-measurements',
      'parking-select-free',
    ]);
    expect(
      select.target?.closest('[data-tour-key]')?.getAttribute('data-tour-key')
    ).toBe('ParkingStation~105~free~600');
    await w
      .find(`[data-tour-key="ParkingStation~105~free~600"] input`)
      .setValue(true);
    await whenTourStepsPresent(whatsNew, ['parking-add-to-chart']);
  });
});

describe('the series table of the list and of a station', () => {
  const header = async (url: string) => {
    const w = await openPage(url);
    await settle(tableReady);
    const columns = text(w, '#dataset-table thead th');
    closePage();
    return columns;
  };

  it('has the same columns in both', async () => {
    const list = await header('/catalog/datasets/parking-stations.latest');
    const station = await header(
      '/catalog/datasets/parking-stations.inventory/records/105#measurements'
    );
    expect(station).toEqual(list);
  });

  it.each([
    ['the list', '/catalog/datasets/parking-stations.latest'],
    [
      'a station',
      '/catalog/datasets/parking-stations.inventory/records/105#measurements',
    ],
  ])('sizes its columns to their content on %s', async (_, url) => {
    const w = await openPage(url);
    await settle(tableReady);
    expect(w.find('#dataset-table').classes()).toContain('table-auto');
  });

  it.each([
    [
      'the list',
      '/catalog/datasets/parking-stations.latest',
      `${LATEST}?limit=15`,
    ],
    [
      'a station',
      '/catalog/datasets/parking-stations.inventory/records/105#measurements',
      `${LATEST}?where=scode.in.(%22105%22)&limit=-1`,
    ],
  ])('shows a failed read in its place on %s', async (_, url, request) => {
    http.failures.push(request);
    const w = await openPage(url);
    await settle(
      (w) =>
        w.find('[data-test="series-table"]').exists() &&
        w.find('[data-test="series-table"]').text().includes('Error')
    );
    expect(w.find('[data-test="series-table"]').text()).toContain(
      'Error while loading data'
    );
    expect(w.find('#dataset-table').exists()).toBe(false);
  });
});

describe('the station table', () => {
  const openActions = async (w: VueWrapper) => {
    await w
      .findAll('#dataset-table [data-test="dataset-edit-link"] button')[0]
      .trigger('click');
    await flushPromises();
    return w.findAll('[data-test="row-action"]');
  };

  it('offers the timeseries row actions', async () => {
    const w = await openPage('/catalog/datasets/parking-stations.inventory');
    await settle(tableReady);
    expect((await openActions(w)).map((a) => a.text())).toEqual([
      'Show in charts',
      'Go to timeseries',
    ]);
  });

  it('goes to the Timeseries category of the station', async () => {
    const w = await openPage('/catalog/datasets/parking-stations.inventory');
    await settle(tableReady);
    await (await openActions(w))[1].trigger('click');
    await settle(() => router.currentRoute.value.hash === '#measurements');
    expect(router.currentRoute.value.path).toBe(
      '/catalog/datasets/parking-stations.inventory/records/105'
    );
  });

  it('shows the number and text series of the station in the charts', async () => {
    const w = await openPage('/catalog/datasets/parking-stations.inventory');
    await settle(tableReady);
    await (await openActions(w))[0].trigger('click');
    await settle(() => router.currentRoute.value.path === '/charts');
    expect(decodeChartsState(query()).panels).toEqual([
      {
        id: 'a',
        keys: [
          'parking-stations.latest@ParkingStation~105~free~300',
          'parking-stations.latest@ParkingStation~105~occupied~300',
          'parking-stations.latest@ParkingStation~105~parking-forecast-rmse-30~1800',
        ],
      },
    ]);
  });
});
