// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { flushPromises, type VueWrapper } from '@vue/test-utils';
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

const api = vi.hoisted(() => ({
  fetchStations: vi.fn(),
  fetchLatest: vi.fn(),
  fetchDataTypePairs: vi.fn(),
}));
vi.mock('../../timeseriesApi', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  ...api,
}));
const catalog = vi.hoisted(() => ({ loadCatalogDatasetSummaries: vi.fn() }));
vi.mock('../../../catalog/catalogApi', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  ...catalog,
}));

import { toSeriesSummary } from '../../rows';
import { TimeseriesRequestError } from '../../timeseriesErrors';
import type { LatestRow } from '../../rows';
import type { LatestQuery, StationQuery } from '../../timeseriesApi';
import { PAGE_SIZE, SERIES_PAGE_SIZE } from './browseQuery';
import { useAddSeriesSession } from './addSeriesSession';
import type { AddSeriesState } from './addSeriesUrlState';
import { apiTime, NOW, row } from './__fixtures__/series';
import { mountPanel } from './__fixtures__/mountPanel';
import { summary } from './__fixtures__/summaries';

const summaries = [
  summary('weather.siag.timeseries', 'MeteoStation', 'sorigin.eq.SIAG', {
    providers: ['Province of Bolzano'],
  }),
  summary('air.appabz.timeseries', 'EnvironmentStation', 'sorigin.eq.APPABZ', {
    providers: ['Province of Bolzano'],
  }),
];

const amba = {
  stype: 'EnvironmentStation',
  scode: 'BZ4',
  sname: 'Bolzano - Via Amba Alagai',
  sorigin: 'APPABZ',
  sactive: true,
};
const ambaMeteo = {
  stype: 'MeteoStation',
  scode: 'M9',
  sname: 'Amba meteo',
  sorigin: 'EURAC',
  sactive: false,
};

const stationRows = [
  row({
    stype: 'EnvironmentStation',
    scode: 'BZ4',
    sname: amba.sname,
    sorigin: 'APPABZ',
    tname: 'NO2',
    tdescription: 'Nitrogen dioxide',
    tunit: 'µg/m³',
    mvalue: 32.8,
  }),
  row({
    stype: 'EnvironmentStation',
    scode: 'BZ4',
    sname: amba.sname,
    sorigin: 'APPABZ',
    tname: 'O3',
    tdescription: 'Ozone',
    tunit: 'µg/m³',
    mvalue: 53.5,
  }),
  row({
    stype: 'EnvironmentStation',
    scode: 'BZ4',
    sname: amba.sname,
    sorigin: 'APPABZ',
    tname: 'CO',
    tdescription: 'Carbon monoxide',
    tunit: 'mg/m³',
    mvalue: 0.8,
    mvalidtime: apiTime(NOW - 3 * 86_400_000),
  }),
];

const temperatureRow = (
  stype: string,
  scode: string,
  sname: string,
  sorigin: string
) => row({ stype, scode, sname, sorigin });

const temperaturePage = [
  temperatureRow('MeteoStation', 'M1', 'Auer', 'SIAG'),
  temperatureRow('MeteoStation', 'M2', 'Brixen', 'SIAG'),
  temperatureRow('EnvironmentStation', 'E1', 'Bozen', 'APPABZ'),
];

// Three pages: the first, the one read behind it, and one on request
const temperaturePages: Record<
  number,
  { rows: (LatestRow & { stype: string })[]; hasMore: boolean }
> = {
  0: { rows: temperaturePage, hasMore: true },
  3: {
    rows: [temperatureRow('MeteoStation', 'M3', 'Meran', 'SIAG')],
    hasMore: true,
  },
  4: {
    rows: [temperatureRow('MeteoStation', 'M4', 'Naturns', 'SIAG')],
    hasMore: false,
  },
};

const answerLatest = (query: LatestQuery & { offset?: number }) => {
  if (query.filters?.types?.[0] === 'air-temperature') {
    const page = temperaturePages[query.offset ?? 0];
    return { rows: page.rows.map(toSeriesSummary), hasMore: page.hasMore };
  }
  return { rows: stationRows.map(toSeriesSummary), hasMore: false };
};

// The request that reads the kind of a data type's values, apart from its pages
const isKindProbe = (q: LatestQuery) =>
  q.select?.length === 1 && q.select[0] === 'mvalue';
const pageCalls = () =>
  api.fetchLatest.mock.calls
    .map(([q]) => q as LatestQuery)
    .filter((q) => !isKindProbe(q));

let wrapper: VueWrapper;

beforeAll(() => {
  const popper = document.createElement('div');
  popper.id = 'popper-root';
  document.body.append(popper);
});

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
  catalog.loadCatalogDatasetSummaries.mockResolvedValue(summaries);
  api.fetchStations.mockReset();
  api.fetchStations.mockImplementation(async (q: StationQuery) =>
    q.where?.includes('"amba"')
      ? { rows: [amba, ambaMeteo], hasMore: false }
      : { rows: [], hasMore: false }
  );
  api.fetchLatest.mockReset();
  api.fetchLatest.mockImplementation(async (q) => answerLatest(q));
  api.fetchDataTypePairs.mockResolvedValue([
    {
      stype: 'MeteoStation',
      tname: 'air-temperature',
      tdescription: 'Air temperature',
      tunit: '°C',
    },
    { stype: 'EnvironmentStation', tname: 'air-temperature', tunit: '°C' },
    {
      stype: 'EnvironmentStation',
      tname: 'NO2',
      tdescription: 'Nitrogen dioxide',
      tunit: 'µg/m³',
    },
  ]);
});

afterEach(() => {
  wrapper?.unmount();
  vi.useRealTimers();
});

const find = (test: string) => wrapper.find(`[data-test="${test}"]`);
const findAll = (test: string) => wrapper.findAll(`[data-test="${test}"]`);
// The text of an element as it reads, its pieces apart
const words = (el: Element) => {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const parts: string[] = [];
  while (walker.nextNode()) parts.push(walker.currentNode.textContent ?? '');
  return parts
    .join(' ')
    .replace(/\s+/g, ' ')
    .replace(/ ([,)])/g, '$1')
    .trim();
};
const text = (test: string) => words(find(test).element);

const search = async (field: string, value: string) => {
  await find(field).setValue(value);
  await find(field).element.closest('form')!.dispatchEvent(new Event('submit'));
  await flushPromises();
};

describe('Add series, by station', () => {
  it('asks nothing until there is a text or a station type, and offers the station types', async () => {
    ({ wrapper } = await mountPanel());
    expect(find('start-state').exists()).toBe(true);
    expect(findAll('start-stype').map((b) => b.text())).toEqual([
      'EnvironmentStation',
      'MeteoStation',
    ]);
    expect(api.fetchStations).not.toHaveBeenCalled();
  });

  it('searches stations by name or code and labels each with its provider and markers', async () => {
    let state;
    ({ wrapper, state } = await mountPanel());
    await search('station-search', 'amba');
    expect(state.value.stationQuery).toBe('amba');
    expect(api.fetchStations.mock.calls[0][0]).toMatchObject({
      stype: '*',
      where: 'and(or(sname.ire."amba",scode.ire."amba"),sactive.eq.true)',
      limit: PAGE_SIZE,
    });
    const items = findAll('station-item').map((i) => words(i.element));
    expect(items[0]).toContain(
      'Bolzano - Via Amba Alagai (BZ4) EnvironmentStation Province of Bolzano, air.appabz.timeseries title'
    );
    expect(items[1]).toContain('not in the catalog');
    expect(items[1]).toContain('not active');
    expect(text('station-count')).toBe('2 stations match “amba”');
  });

  it('drills into a station, selects its fresh series, and keeps them across back and a tab switch', async () => {
    let state;
    ({ wrapper, state } = await mountPanel({ stationQuery: 'amba' }));
    await findAll('station-item')[0].trigger('click');
    await flushPromises();
    expect(state.value.station).toEqual({
      stype: 'EnvironmentStation',
      scode: 'BZ4',
    });
    expect(text('drill-crumb')).toContain(
      'By station › Bolzano - Via Amba Alagai (BZ4)'
    );
    expect(text('station-summary')).toContain(
      'Dataset: air.appabz.timeseries title'
    );

    // Fresh first, the stale one last and marked
    const rows = findAll('series-row');
    expect(rows.map((r) => r.text().split(' ')[0])).toEqual([
      'NO2',
      'O3',
      'CO',
    ]);
    expect(rows[2].find('[data-test="marker-stale"]').exists()).toBe(true);
    // Relative in sight, the absolute time in the text read aloud
    expect(rows[2].find('time').text()).toMatch(/^3 days ago, /);
    expect(rows[2].find('time .sr-only').text()).toMatch(
      /last value at Nov 28, 2026/
    );

    expect(find('select-fresh').text()).toBe('Select all fresh (2)');
    await find('select-fresh').trigger('click');
    expect(text('tray-toggle')).toContain('2 selected');
    expect(text('tray-units')).toBe('µg/m³ 2 → 1 chart');
    expect(text('add-series-live')).toBe('2 series selected');

    await find('drill-back').trigger('click');
    await flushPromises();
    expect(state.value.station).toBeUndefined();
    expect(find('station-item').exists()).toBe(true);
    await find('add-series-tab-timeseries').trigger('click');
    await flushPromises();
    expect(state.value.tab).toBe('timeseries');
    expect(text('tray-toggle')).toContain('2 selected');
  });

  it('says too many on a full first page, with station types counted in it, and lists it on request', async () => {
    const full = Array.from({ length: PAGE_SIZE }, (_, i) => ({
      ...amba,
      scode: `T${i}`,
      stype: i < 30 ? 'MeteoStation' : 'EnvironmentStation',
      sorigin: i < 30 ? 'SIAG' : 'APPABZ',
    }));
    api.fetchStations.mockResolvedValue({ rows: full, hasMore: true });
    let state;
    ({ wrapper, state } = await mountPanel({ stationQuery: 'temp' }));
    expect(text('too-many')).toContain('More than 50 stations match “temp”');
    expect(findAll('too-many-stype').map((b) => b.text())).toEqual([
      'MeteoStation 30',
      'EnvironmentStation 20',
    ]);
    // "temp" names a data type: the way over carries the text
    expect(find('handoff-button').text()).toBe(
      'Search timeseries for “temp” (1)'
    );
    await find('handoff-button').trigger('click');
    expect(state.value).toMatchObject({ tab: 'timeseries', typeQuery: 'temp' });
    await find('add-series-tab-station').trigger('click');
    await flushPromises();
    await find('too-many-list').trigger('click');
    expect(findAll('station-item')).toHaveLength(PAGE_SIZE);
    expect(text('station-count')).toBe('50 stations loaded, more exist');
    expect(find('load-more').exists()).toBe(true);
  });

  it('offers a way out when nothing matches: remove each filter, include not active stations', async () => {
    let state;
    ({ wrapper, state } = await mountPanel({
      stationQuery: 'ozone',
      filters: {
        stype: 'MeteoStation',
        catalogDatasets: [],
        freshOnly: false,
        showInactive: false,
      },
    }));
    expect(text('no-result')).toContain(
      'No station matches “ozone” with these filters.'
    );
    const options = find('no-result')
      .findAll('button')
      .map((b) => b.text());
    expect(options).toEqual([
      'Remove “Station type: MeteoStation”',
      'Include not active stations',
      'Clear the search',
    ]);
    await find('no-result').findAll('button')[0].trigger('click');
    expect(state.value.filters.stype).toBeUndefined();
  });
});

describe('Add series, by timeseries', () => {
  it('searches the data types in the browser, loaded once', async () => {
    ({ wrapper } = await mountPanel({ tab: 'timeseries' }));
    expect(text('type-count')).toBe('2 timeseries');
    await search('type-search', 'dioxide');
    expect(findAll('type-item').map((i) => words(i.element))).toEqual([
      'NO2 (µg/m³) Nitrogen dioxide 1 station type',
    ]);
    expect(api.fetchDataTypePairs).toHaveBeenCalledTimes(1);
  });

  it('groups the stations of a data type by station type, with a tri-state header, page by page', async () => {
    let state;
    ({ wrapper, state } = await mountPanel({ tab: 'timeseries' }));
    await findAll('type-item')[0].trigger('click');
    await settle();
    expect(state.value.dataType).toBe('air-temperature');
    expect(pageCalls().map((q) => [q.offset, q.limit])).toEqual([
      [0, SERIES_PAGE_SIZE],
    ]);
    expect(pageCalls()[0]).toMatchObject({
      scope: { stype: '*' },
      filters: { types: ['air-temperature'] },
      where: 'sactive.eq.true',
    });

    const groups = () => findAll('series-group');
    expect(groups().map((g) => g.find('legend').text())).toEqual([
      'EnvironmentStation stations with air-temperature',
      'MeteoStation stations with air-temperature',
    ]);
    const meteo = () => groups()[1];
    const header = () => meteo().find('[data-test="group-checkbox"]');
    expect(meteo().find('[data-test="group-count"]').text()).toBe('2 loaded');

    await meteo().find('[data-test="series-row-checkbox"]').setValue(true);
    expect(header().attributes('aria-checked')).toBe('mixed');
    expect(meteo().find('[data-test="group-count"]').text()).toBe(
      '2 loaded · 1 selected'
    );
    await header().trigger('click');
    expect(header().attributes('aria-checked')).toBe('true');
    expect(text('add-series-live')).toBe('2 series selected');
    await header().trigger('click');
    expect(header().attributes('aria-checked')).toBe('false');

    await find('load-more').trigger('click');
    await flushPromises();
    expect(meteo().find('[data-test="group-count"]').text()).toBe('3 loaded');
    await find('load-more').trigger('click');
    await flushPromises();
    expect(pageCalls().map((q) => q.offset)).toEqual([0, 3, 4]);
    expect(meteo().findAll('[data-test="series-row"]')).toHaveLength(4);
    expect(meteo().find('[data-test="group-count"]').text()).toBe('4 series');
    expect(find('load-more').exists()).toBe(false);
  });

  it('hides stale series under Fresh only and says how many it hides', async () => {
    api.fetchLatest.mockResolvedValue({
      rows: [
        toSeriesSummary(temperatureRow('MeteoStation', 'M1', 'Auer', 'SIAG')),
        toSeriesSummary(
          row({
            stype: 'MeteoStation',
            scode: 'M2',
            sname: 'Brixen',
            mvalidtime: apiTime(NOW - 2 * 86_400_000),
          })
        ),
      ],
      hasMore: false,
    });
    let state;
    ({ wrapper, state } = await mountPanel({
      tab: 'timeseries',
      dataType: 'air-temperature',
      filters: { catalogDatasets: [], freshOnly: true, showInactive: false },
    }));
    expect(findAll('series-row')).toHaveLength(1);
    expect(text('stale-hidden')).toContain(
      '1 stale series hidden by Fresh only'
    );
    await find('stale-hidden').find('button').trigger('click');
    await flushPromises();
    expect(state.value.filters.freshOnly).toBe(false);
    // The stale series wait behind their group's button
    expect(findAll('series-row')).toHaveLength(1);
    await find('group-stale-toggle').trigger('click');
    expect(findAll('series-row')).toHaveLength(2);
  });
});

describe('Add series, tabs and tray', () => {
  it('lists nothing before the catalog names the datasets, so no station reads as uncatalogued', async () => {
    catalog.loadCatalogDatasetSummaries.mockReturnValue(new Promise(() => {}));
    ({ wrapper } = await mountPanel({ stationQuery: 'amba' }));
    expect(find('query-loading').exists()).toBe(true);
    expect(api.fetchStations).not.toHaveBeenCalled();
    expect(find('selection-tray').exists()).toBe(true);
  });

  it('moves between the tabs with the arrow keys', async () => {
    let state;
    ({ wrapper, state } = await mountPanel());
    await find('add-series-tab-station').trigger('keydown', {
      key: 'ArrowRight',
    });
    await flushPromises();
    expect(state.value.tab).toBe('timeseries');
    expect(document.activeElement).toBe(
      find('add-series-tab-timeseries').element
    );
    expect(find('add-series-tab-timeseries').attributes('aria-selected')).toBe(
      'true'
    );
  });

  it('shows a series on the charts ticked and locked', async () => {
    ({ wrapper } = await mountPanel(
      { station: { stype: 'EnvironmentStation', scode: 'BZ4' } },
      { shown: ['air.appabz.timeseries@EnvironmentStation~BZ4~NO2~600'] }
    ));
    const no2 = findAll('series-row')[0];
    expect(no2.text()).toContain('On a chart');
    const box = no2.find<HTMLInputElement>('input').element;
    expect([box.checked, box.disabled]).toEqual([true, true]);
    expect(find('select-all').text()).toBe('Select all (2)');
  });

  it('adds the selection split by unit, one chart per unit, and empties the tray', async () => {
    let added;
    ({ wrapper, added } = await mountPanel({
      station: { stype: 'EnvironmentStation', scode: 'BZ4' },
    }));
    await find('select-all').trigger('click');
    expect(text('tray-units')).toBe('µg/m³ 2 · mg/m³ 1 → 2 charts');
    await find('tray-toggle').trigger('click');
    expect(
      find('tray-review')
        .findAll('h4')
        .map((h) => words(h.element))
    ).toEqual([
      'µg/m³ · 2 goes to a new chart, Chart 1',
      'mg/m³ · 1 goes to a new chart, Chart 2',
    ]);
    await findAll('tray-remove')[1].trigger('click');
    expect(text('tray-units')).toBe('µg/m³ 1 · mg/m³ 1 → 2 charts');

    await find('tray-add').trigger('click');
    expect(added).toEqual([
      [
        [
          {
            key: 'air.appabz.timeseries@EnvironmentStation~BZ4~NO2~600',
            catalogDataset: 'air.appabz.timeseries',
            kind: 'number',
            unit: 'µg/m³',
          },
          {
            key: 'air.appabz.timeseries@EnvironmentStation~BZ4~CO~600',
            catalogDataset: 'air.appabz.timeseries',
            kind: 'number',
            unit: 'mg/m³',
          },
        ],
        'auto',
      ],
    ]);
    expect(find('tray-empty').exists()).toBe(true);
  });
});

// Settles a chain of requests, each started by the answer of the one before
const settle = async (rounds = 10) => {
  for (let i = 0; i < rounds; i += 1) await flushPromises();
};

const meteo = (scode: string, sname: string, at: number, mperiod = 600) =>
  toSeriesSummary(
    row({
      stype: 'MeteoStation',
      scode,
      sname,
      tname: 'number-available',
      mperiod,
      mvalidtime: apiTime(at),
    })
  );
const answerOf = (rows: ReturnType<typeof meteo>[], hasMore: boolean) => ({
  rows,
  hasMore,
});
const YEAR_2007 = Date.UTC(2007, 4, 1);
const YEAR_2021 = Date.UTC(2021, 4, 1);
const FRESH = NOW - 10 * 60_000;

// Pages of a data type by offset, all but the last followed by another
const answerPages =
  (pages: ReturnType<typeof meteo>[][]) =>
  async (q: LatestQuery & { offset?: number }) => {
    let at = 0;
    for (const [i, rows] of pages.entries()) {
      if (at === (q.offset ?? 0)) {
        return { rows, hasMore: i < pages.length - 1 };
      }
      at += rows.length;
    }
    return { rows: [], hasMore: false };
  };

const typeView = (filters: Partial<AddSeriesState['filters']> = {}) =>
  mountPanel({
    tab: 'timeseries',
    dataType: 'number-available',
    filters: {
      catalogDatasets: [],
      freshOnly: false,
      showInactive: false,
      ...filters,
    },
  });

const rowNames = () =>
  findAll('series-row').map((r) => r.text().split(' (')[0]);

describe('Add series, the series of a timeseries', () => {
  it('lists the fresh series first and keeps the stale ones behind a button', async () => {
    api.fetchLatest.mockResolvedValue({
      rows: [
        meteo('M1', 'Auer', YEAR_2007),
        meteo('M2', 'Brixen', YEAR_2021),
        meteo('M3', 'Corvara', FRESH),
      ],
      hasMore: false,
    });
    ({ wrapper } = await typeView());
    expect(rowNames()).toEqual(['Corvara']);
    expect(find('group-stale-toggle').text()).toBe('Show 2 stale');
    await find('group-stale-toggle').trigger('click');
    expect(rowNames()).toEqual(['Corvara', 'Auer', 'Brixen']);
  });

  it('shows a first page of stale series at once and reads on behind it, saying how far', async () => {
    let answerSecond!: (page: unknown) => void;
    api.fetchLatest.mockImplementation(async (q) =>
      q.offset
        ? new Promise((resolve) => (answerSecond = resolve))
        : {
            rows: [
              meteo('M1', 'Auer', YEAR_2007),
              meteo('M2', 'Brixen', YEAR_2021),
            ],
            hasMore: true,
          }
    );
    ({ wrapper } = await typeView());
    expect(find('query-loading').exists()).toBe(false);
    expect(find('group-stale-toggle').text()).toBe('Show 2 stale');
    expect(text('fill-progress')).toBe('Read 2 series, none fresh yet …');
    expect(text('add-series-results')).toBe('Reading on for fresh series …');

    answerSecond({ rows: [meteo('M3', 'Corvara', FRESH)], hasMore: false });
    await settle();
    expect(find('fill-progress').exists()).toBe(false);
    expect(rowNames()).toEqual(['Corvara']);
    expect(text('add-series-results')).toBe('3 series');
  });

  it('reads on under Fresh only past pages that hold only stale series, until a fresh one shows', async () => {
    api.fetchLatest.mockImplementation(
      answerPages([
        [meteo('M1', 'Auer', YEAR_2007), meteo('M2', 'Brixen', YEAR_2021)],
        [meteo('M3', 'Corvara', YEAR_2021)],
        [meteo('M4', 'Deutschnofen', FRESH)],
        [meteo('M5', 'Eppan', FRESH)],
      ])
    );
    ({ wrapper } = await typeView({ freshOnly: true }));
    await settle();
    expect(pageCalls().map((q) => q.offset)).toEqual([0, 2, 3]);
    expect(rowNames()).toEqual(['Deutschnofen']);
    expect(text('stale-hidden')).toContain(
      '3 stale series hidden by Fresh only'
    );
    expect(
      findAll('series-group')[0].find('[data-test="group-count"]').text()
    ).toBe('1 loaded');
    expect(text('type-summary-text')).toBe('1 fresh of 4 stations loaded');
    expect(find('load-more').exists()).toBe(true);
  });

  it('stops reading by itself after three pages, and leaves the next to a click that keeps the focus', async () => {
    api.fetchLatest.mockImplementation(async (q) => ({
      rows: [meteo(`M${q.offset}`, 'Auer', YEAR_2007)],
      hasMore: true,
    }));
    ({ wrapper } = await typeView({ freshOnly: true }));
    await settle(20);
    expect(pageCalls()).toHaveLength(3);
    expect(find('fill-progress').exists()).toBe(false);
    expect(find('no-result').exists()).toBe(false);
    expect(text('stale-hidden')).toContain('3 stale series hidden');

    const more = find('load-more');
    (more.element as HTMLButtonElement).focus();
    await more.trigger('click');
    expect(more.attributes('aria-disabled')).toBe('true');
    expect(document.activeElement).toBe(more.element);
    await more.trigger('click');
    await settle();
    expect(pageCalls()).toHaveLength(4);
    expect(document.activeElement).toBe(find('load-more').element);
  });

  it('keeps the pages read when a later one fails, and asks again from there', async () => {
    const pages: (ReturnType<typeof answerOf> | Error)[] = [
      answerOf([meteo('M1', 'Auer', FRESH)], true),
      answerOf([meteo('M2', 'Brixen', FRESH)], true),
      new TimeseriesRequestError('invalid-range'),
      answerOf([meteo('M3', 'Corvara', FRESH)], false),
    ];
    api.fetchLatest.mockImplementation(async (q) => {
      if (isKindProbe(q)) return answerOf([meteo('K', 'Kind', FRESH)], false);
      const next = pages.shift();
      if (next instanceof Error) throw next;
      return next;
    });
    ({ wrapper } = await typeView());
    await settle();
    await find('load-more').trigger('click');
    await settle();
    await find('load-more').trigger('click');
    await settle();
    expect(find('load-more-error').exists()).toBe(true);
    expect(rowNames()).toEqual(['Auer', 'Brixen']);
    expect(find('load-more').text()).toBe('Try again');
    await find('load-more').trigger('click');
    await settle();
    expect(pageCalls().map((q) => q.offset)).toEqual([0, 1, 2, 2]);
    expect(rowNames()).toEqual(['Auer', 'Brixen', 'Corvara']);
  });

  // As the API does, the order of the rows follows the fields asked: here
  // the list without values comes reversed, two rows a page
  const orderedBySelect =
    (series: ReturnType<typeof meteo>[]) =>
    async (q: LatestQuery & { offset?: number }) => {
      const probe = isKindProbe(q);
      const rows = probe ? series : [...series].reverse();
      const offset = q.offset ?? 0;
      const limit = probe ? (q.limit ?? 1) : 2;
      return answerOf(
        rows
          .slice(offset, offset + limit)
          .map((r) => (probe ? r : { ...r, value: undefined })),
        offset + limit < rows.length
      );
    };

  it('lists a JSON series whole, read without its value, and opens its station to choose parts', async () => {
    const json = (scode: string) =>
      toSeriesSummary(
        row({
          stype: 'MeteoStation',
          scode,
          sname: `Station ${scode}`,
          mvalue: { predictions: [] } as unknown as number,
        })
      );
    api.fetchLatest.mockImplementation(
      orderedBySelect([json('J1'), json('J2'), json('J3')])
    );
    let state;
    ({ wrapper, state } = await typeView());
    await settle();
    await find('load-more').trigger('click');
    await settle();
    expect(pageCalls()).toEqual([
      expect.objectContaining({ offset: 0, limit: SERIES_PAGE_SIZE }),
      expect.objectContaining({ offset: 2, limit: SERIES_PAGE_SIZE }),
    ]);
    expect(pageCalls()[0].select).not.toContain('mvalue');

    // No series twice, none missing, though the probe saw another order
    expect(rowNames().sort()).toEqual([
      'Station J1',
      'Station J2',
      'Station J3',
    ]);
    expect(find('series-row-checkbox').exists()).toBe(false);
    expect(find('select-shown').attributes('disabled')).toBeDefined();
    const opened = rowNames()[1];
    await findAll('series-row-parts')[1].trigger('click');
    await settle();
    expect(state.value).toMatchObject({
      tab: 'station',
      station: { stype: 'MeteoStation' },
    });
    expect(document.activeElement).toBe(find('drill-heading').element);

    await find('drill-back').trigger('click');
    await settle();
    expect(state.value).toMatchObject({
      tab: 'timeseries',
      dataType: 'number-available',
      station: undefined,
    });
    expect(text('drill-heading')).toContain('number-available');
    expect(rowNames()[1]).toBe(opened);
    expect(document.activeElement).toBe(findAll('series-row-parts')[1].element);
  });

  it('reads the kind of the values past a first series without one', async () => {
    api.fetchLatest.mockImplementation(async (q) =>
      isKindProbe(q)
        ? answerOf(
            [
              toSeriesSummary(
                row({ stype: 'MeteoStation', mvalue: null as never })
              ),
              toSeriesSummary(
                row({ stype: 'MeteoStation', mvalue: { a: 1 } as never })
              ),
            ],
            false
          )
        : answerOf([meteo('M1', 'Auer', FRESH)], false)
    );
    ({ wrapper } = await typeView());
    await settle();
    expect(pageCalls()[0].select).not.toContain('mvalue');
    expect(find('series-row-parts').exists()).toBe(true);
  });

  it('keeps each series once when pages overlap, and counts it once', async () => {
    api.fetchLatest.mockImplementation(async (q) =>
      q.offset
        ? answerOf(
            [meteo('M2', 'Brixen', FRESH), meteo('M3', 'Corvara', FRESH)],
            false
          )
        : answerOf(
            [meteo('M1', 'Auer', FRESH), meteo('M2', 'Brixen', FRESH)],
            !isKindProbe(q)
          )
    );
    ({ wrapper } = await typeView());
    await settle();
    expect(find('page-order-note').exists()).toBe(false);
    await find('load-more').trigger('click');
    await settle();
    expect(rowNames()).toEqual(['Auer', 'Brixen', 'Corvara']);
    expect(text('type-summary-text')).toBe('3 series');
    expect(find('select-shown').text()).toBe('Select all 3 shown');
    expect(text('add-series-results')).toBe('3 series');
    expect(text('page-order-note')).toContain('not keep in a stable order');
  });

  it('offers more of a data type whose values have no leaves', async () => {
    const empty = (scode: string) =>
      toSeriesSummary(
        row({
          stype: 'MeteoStation',
          scode,
          mvalue: { predictions: [] } as unknown as number,
        })
      );
    api.fetchLatest.mockImplementation(async (q) =>
      answerOf([empty('P1'), empty('P2'), empty('P3')], !isKindProbe(q))
    );
    ({ wrapper } = await typeView());
    await settle();
    expect(find('no-result').exists()).toBe(false);
    expect(findAll('series-row')).toHaveLength(3);
    expect(find('load-more').text()).toBe(`Show ${SERIES_PAGE_SIZE} more`);
  });

  it('mounts the rows of a large group a hundred at a time', async () => {
    api.fetchLatest.mockResolvedValue({
      rows: Array.from({ length: 250 }, (_, i) =>
        meteo(`M${i}`, `Station ${i}`, FRESH)
      ),
      hasMore: false,
    });
    ({ wrapper } = await typeView());
    expect(findAll('series-row')).toHaveLength(100);
    await find('group-more-fresh').trigger('click');
    expect(findAll('series-row')).toHaveLength(200);
    expect(find('group-more-fresh').text()).toBe('Show 50 more');
  });

  it('counts the stations of a data type apart from its series', async () => {
    api.fetchLatest.mockImplementation(
      answerPages([
        [
          meteo('M1', 'Auer', FRESH),
          meteo('M1', 'Auer', FRESH, 3600),
          meteo('M2', 'Brixen', FRESH),
        ],
        [meteo('M3', 'Corvara', FRESH)],
        [meteo('M4', 'Deutschnofen', FRESH)],
      ])
    );
    ({ wrapper } = await typeView());
    await settle();
    expect(text('type-summary-text')).toBe('2 stations loaded');
    expect(
      find('series-group')
        .find('[data-test="group-checkbox"]')
        .attributes('aria-label')
    ).toBe('Select all 3 loaded MeteoStation series');
  });

  it('offers Fresh only inside the data type and counts the fresh series under it', async () => {
    api.fetchLatest.mockResolvedValue({
      rows: [meteo('M1', 'Auer', FRESH), meteo('M2', 'Brixen', YEAR_2021)],
      hasMore: false,
    });
    let state;
    ({ wrapper, state } = await typeView());
    expect(text('type-summary-text')).toBe('2 series');
    await find('drill-fresh').find('input').setValue(true);
    await flushPromises();
    expect(state.value.filters.freshOnly).toBe(true);
    expect(text('type-summary-text')).toBe('1 fresh of 2 series');
    expect(find('group-stale-toggle').exists()).toBe(false);
  });
});

describe('Add series, focus and place', () => {
  const tabpanel = () => find('add-series').find('[role="tabpanel"]').element;
  // Esc from wherever the focus is reaches the panel only from inside it
  const escapeCloses = (closed: () => number) => {
    const before = closed();
    // Vue skips a handler attached after the event's time, and the clock
    // stands still in these tests
    vi.setSystemTime(Date.now() + 1);
    document.activeElement!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
    );
    return closed() === before + 1;
  };

  it('goes back from a deep link to the search, as the station opened is not listed', async () => {
    let closed;
    ({ wrapper, closed } = await mountPanel({
      station: { stype: 'EnvironmentStation', scode: 'BZ4' },
    }));
    await find('drill-back').trigger('click');
    await flushPromises();
    expect(document.activeElement).toBe(find('station-search').element);
    // The search is empty, so Esc closes
    expect(escapeCloses(closed)).toBe(true);
  });

  it('goes back to a data type beyond the first hundred, and scrolls it into view', async () => {
    api.fetchDataTypePairs.mockResolvedValue(
      Array.from({ length: 150 }, (_, i) => ({
        stype: 'MeteoStation',
        tname: `type-${String(i).padStart(3, '0')}`,
      }))
    );
    let closed;
    ({ wrapper, closed } = await mountPanel({
      tab: 'timeseries',
      dataType: 'type-120',
    }));
    await find('drill-back').trigger('click');
    await flushPromises();
    expect(findAll('type-item')).toHaveLength(150);
    expect(document.activeElement).toBe(findAll('type-item')[120].element);
    expect(escapeCloses(closed)).toBe(true);
  });

  it('keeps the focus in the panel when the last page takes Show more away', async () => {
    api.fetchStations.mockImplementation(async (q: StationQuery) =>
      q.offset
        ? { rows: [{ ...amba, scode: 'Z' }], hasMore: false }
        : {
            rows: Array.from({ length: PAGE_SIZE }, (_, i) => ({
              ...amba,
              scode: `T${i}`,
            })),
            hasMore: true,
          }
    );
    let closed;
    ({ wrapper, closed } = await mountPanel({
      filters: {
        stype: 'EnvironmentStation',
        catalogDatasets: [],
        freshOnly: false,
        showInactive: false,
      },
    }));
    // A station type alone is a list, never too many
    (find('load-more').element as HTMLButtonElement).focus();
    await find('load-more').trigger('click');
    await settle();
    expect(find('load-more').exists()).toBe(false);
    expect(document.activeElement).toBe(tabpanel());
    expect(escapeCloses(closed)).toBe(true);
  });

  it('focuses the heading on a drill-in, and on back the entry it came from, at the same scroll', async () => {
    ({ wrapper } = await mountPanel({ stationQuery: 'amba' }));
    tabpanel().scrollTop = 120;
    await findAll('station-item')[1].trigger('click');
    await flushPromises();
    expect(document.activeElement).toBe(find('drill-heading').element);
    expect(tabpanel().scrollTop).toBe(0);

    await find('drill-back').trigger('click');
    await flushPromises();
    expect(document.activeElement).toBe(findAll('station-item')[1].element);
    expect(tabpanel().scrollTop).toBe(120);
  });

  it('comes back to the data type it opened', async () => {
    ({ wrapper } = await mountPanel({ tab: 'timeseries' }));
    await findAll('type-item')[1].trigger('click');
    await flushPromises();
    expect(document.activeElement).toBe(find('drill-heading').element);
    await find('drill-back').trigger('click');
    await flushPromises();
    expect(document.activeElement).toBe(findAll('type-item')[1].element);
  });

  it('keeps a search listed in spite of too many matches across a drill-in and back', async () => {
    const full = Array.from({ length: PAGE_SIZE }, (_, i) => ({
      ...amba,
      scode: `T${i}`,
    }));
    api.fetchStations.mockResolvedValue({ rows: full, hasMore: true });
    ({ wrapper } = await mountPanel({ stationQuery: 'temp' }));
    await find('too-many-list').trigger('click');
    await findAll('station-item')[3].trigger('click');
    await flushPromises();
    await find('drill-back').trigger('click');
    await flushPromises();
    expect(find('too-many').exists()).toBe(false);
    expect(document.activeElement).toBe(findAll('station-item')[3].element);
  });

  it('hands the focus back to the button that opened it once it closes', async () => {
    const opener = document.createElement('button');
    document.body.append(opener);
    let closed;
    ({ wrapper, closed } = await mountPanel({}, { opener }));
    await find('add-series').trigger('keydown', { key: 'Escape' });
    expect(closed()).toBe(1);
    wrapper.unmount();
    wrapper = undefined as unknown as VueWrapper;
    expect(document.activeElement).toBe(opener);
    opener.remove();
  });

  it('empties a search on Escape without closing, and closes on Escape from an empty box', async () => {
    let state, closed;
    ({ wrapper, state, closed } = await mountPanel({ stationQuery: 'amba' }));
    await find('station-search').trigger('keydown', { key: 'Escape' });
    await flushPromises();
    expect(state.value.stationQuery).toBeUndefined();
    expect(closed()).toBe(0);
    await find('station-search').trigger('keydown', { key: 'Escape' });
    expect(closed()).toBe(1);
  });

  it('keeps the selection when the panel closes and opens again', async () => {
    const session = useAddSeriesSession();
    ({ wrapper } = await mountPanel(
      { station: { stype: 'EnvironmentStation', scode: 'BZ4' } },
      { session }
    ));
    await find('select-all').trigger('click');
    wrapper.unmount();
    ({ wrapper } = await mountPanel({}, { session }));
    expect(text('tray-toggle')).toContain('3 selected');
  });
});

describe('Add series, what the lists say', () => {
  it('says only that a new search loads while it runs, not the last one’s count', async () => {
    ({ wrapper } = await mountPanel({ stationQuery: 'amba' }));
    expect(text('station-count')).toBe('2 stations match “amba”');
    api.fetchStations.mockReturnValue(new Promise(() => {}));
    await search('station-search', 'ambo');
    expect(find('station-count').exists()).toBe(false);
    // Said once, by the results region, not by the line in view too
    expect(find('query-loading').attributes('role')).toBeUndefined();
    expect(text('add-series-results')).toBe('Loading …');
  });

  it('reads out the count, too many and no result in the polite live region', async () => {
    ({ wrapper } = await mountPanel({ stationQuery: 'amba' }));
    expect(find('add-series-results').attributes('aria-live')).toBe('polite');
    expect(text('add-series-results')).toBe('2 stations match “amba”');
    await search('station-search', 'ozone');
    expect(text('add-series-results')).toBe('No station matches “ozone”.');
    api.fetchStations.mockResolvedValue({
      rows: Array.from({ length: PAGE_SIZE }, (_, i) => ({
        ...amba,
        scode: `T${i}`,
      })),
      hasMore: true,
    });
    await search('station-search', 'temp');
    expect(text('add-series-results')).toBe(
      'More than 50 stations match “temp”'
    );
  });

  it('offers to try a failed request again', async () => {
    // A refusal, which is not retried by itself
    api.fetchStations.mockRejectedValueOnce(
      new TimeseriesRequestError('invalid-range')
    );
    ({ wrapper } = await mountPanel({ stationQuery: 'amba' }));
    expect(find('query-error').exists()).toBe(true);
    await find('query-retry').trigger('click');
    await flushPromises();
    expect(findAll('station-item')).toHaveLength(2);
  });

  it('lists a station type without searching a single character', async () => {
    api.fetchStations.mockResolvedValue({
      rows: Array.from({ length: PAGE_SIZE }, (_, i) => ({
        ...ambaMeteo,
        scode: `M${i}`,
      })),
      hasMore: true,
    });
    ({ wrapper } = await mountPanel({
      stationQuery: 'a',
      filters: {
        stype: 'MeteoStation',
        catalogDatasets: [],
        freshOnly: false,
        showInactive: false,
      },
    }));
    expect(api.fetchStations.mock.calls[0][0].where).toBe('sactive.eq.true');
    expect(find('too-many').exists()).toBe(false);
    expect(text('station-count')).toBe('50 stations loaded, more exist');
  });

  it('marks a forecast series', async () => {
    api.fetchLatest.mockResolvedValue({
      rows: [
        toSeriesSummary(
          row({
            stype: 'MeteoStation',
            tname: 'forecast-temp',
            ttype: 'Forecast',
          })
        ),
        toSeriesSummary(row({ stype: 'MeteoStation' })),
      ],
      hasMore: false,
    });
    ({ wrapper } = await mountPanel({
      station: { stype: 'MeteoStation', scode: 'S1' },
    }));
    const marked = findAll('series-row').filter((r) =>
      r.find('[data-test="marker-forecast"]').exists()
    );
    expect(marked.map((r) => r.text())).toEqual([
      expect.stringContaining('forecast-temp'),
    ]);
  });
});

describe('Add series, state changes inside a list', () => {
  const tabpanel = () => find('add-series').find('[role="tabpanel"]').element;
  const waitForDebounce = () => new Promise((r) => setTimeout(r, 350));

  it('keeps the focus and every character in the station filter of a data type', async () => {
    let state;
    ({ wrapper, state } = await typeView());
    const field = find('type-station-filter');
    (field.element as HTMLInputElement).focus();
    await field.setValue('bolz');
    await waitForDebounce();
    await flushPromises();
    expect(state.value.stationFilter).toBe('bolz');
    expect(document.activeElement).toBe(find('type-station-filter').element);
    expect(
      (find('type-station-filter').element as HTMLInputElement).value
    ).toBe('bolz');
  });

  it('keeps the focus and the scroll when Fresh only changes inside a station', async () => {
    let state;
    ({ wrapper, state } = await mountPanel({
      station: { stype: 'EnvironmentStation', scode: 'BZ4' },
    }));
    tabpanel().scrollTop = 80;
    const box = find('drill-fresh').find('input');
    (box.element as HTMLInputElement).focus();
    await box.setValue(true);
    await flushPromises();
    expect(state.value.filters.freshOnly).toBe(true);
    expect(document.activeElement).toBe(
      find('drill-fresh').find('input').element
    );
    expect(tabpanel().scrollTop).toBe(80);
  });

  it('keeps the focus and the scroll when a filter of a list changes', async () => {
    let state;
    ({ wrapper, state } = await mountPanel({ stationQuery: 'amba' }));
    tabpanel().scrollTop = 60;
    const box = find('inactive-filter').find('input');
    (box.element as HTMLInputElement).focus();
    await box.setValue(true);
    await flushPromises();
    expect(state.value.filters.showInactive).toBe(true);
    expect(document.activeElement).toBe(
      find('inactive-filter').find('input').element
    );
    expect(tabpanel().scrollTop).toBe(60);
  });
});

describe('Add series, rows in steps', () => {
  const fresh = (count: number) =>
    Array.from({ length: count }, (_, i) =>
      meteo(`M${String(i).padStart(3, '0')}`, `Station ${i}`, FRESH)
    );

  it('moves the focus to the first row a group step mounts, and keeps Esc working after the last', async () => {
    api.fetchLatest.mockResolvedValue({ rows: fresh(150), hasMore: false });
    let closed;
    ({ wrapper, closed } = await typeView());
    const more = find('group-more-fresh');
    (more.element as HTMLButtonElement).focus();
    await more.trigger('click');
    await flushPromises();
    expect(find('group-more-fresh').exists()).toBe(false);
    const rows = findAll('series-row');
    expect(rows).toHaveLength(150);
    expect(document.activeElement).toBe(
      rows[100].find('[data-test="series-row-checkbox"]').element
    );
    vi.setSystemTime(Date.now() + 1);
    document.activeElement!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
    );
    expect(closed()).toBe(1);
  });

  it('moves the focus past the new rows that cannot be ticked', async () => {
    const code = (i: number) => `M${String(i).padStart(3, '0')}`;
    api.fetchLatest.mockResolvedValue({
      rows: Array.from({ length: 150 }, (_, i) =>
        meteo(code(i), `Station ${code(i)}`, FRESH)
      ),
      hasMore: false,
    });
    // Rows 101 to 103 are on a chart already, so locked
    ({ wrapper } = await mountPanel(
      {
        tab: 'timeseries',
        dataType: 'number-available',
      },
      {
        shown: [100, 101, 102].map(
          (i) =>
            `weather.siag.timeseries@MeteoStation~${code(i)}~number-available~600`
        ),
      }
    ));
    await find('group-more-fresh').trigger('click');
    await flushPromises();
    expect(document.activeElement).toBe(
      findAll('series-row')[103].find('[data-test="series-row-checkbox"]')
        .element
    );
  });

  it('starts the steps of a group over for a new station filter', async () => {
    api.fetchLatest.mockResolvedValue({ rows: fresh(250), hasMore: false });
    ({ wrapper } = await typeView());
    await find('group-more-fresh').trigger('click');
    expect(findAll('series-row')).toHaveLength(200);
    await find('type-station-filter').setValue('st');
    await find('type-station-filter')
      .element.closest('form')!
      .dispatchEvent(new Event('submit'));
    await settle();
    expect(findAll('series-row')).toHaveLength(100);
  });

  it('mounts the series of a station in steps and says when a JSON value lists only part of its leaves', async () => {
    const many = Object.fromEntries(
      Array.from({ length: 260 }, (_, i) => [`p${i}`, i])
    );
    api.fetchLatest.mockResolvedValue({
      rows: [
        toSeriesSummary(
          row({ stype: 'MeteoStation', scode: 'S1', mvalue: many as never })
        ),
      ],
      hasMore: false,
    });
    ({ wrapper } = await mountPanel({
      station: { stype: 'MeteoStation', scode: 'S1' },
    }));
    expect(findAll('series-row')).toHaveLength(100);
    expect(text('leaves-cut')).toContain('the first 200 of each are shown');
    await find('station-more').trigger('click');
    await flushPromises();
    expect(findAll('series-row')).toHaveLength(200);
    expect(find('station-more').exists()).toBe(false);
  });

  it('keeps the data types shown when a filter changes nothing of the list', async () => {
    api.fetchDataTypePairs.mockResolvedValue(
      Array.from({ length: 150 }, (_, i) => ({
        stype: 'MeteoStation',
        tname: `type-${String(i).padStart(3, '0')}`,
      }))
    );
    // A station type is a set of them, built anew at every change
    ({ wrapper } = await mountPanel({
      tab: 'timeseries',
      filters: {
        stype: 'MeteoStation',
        catalogDatasets: [],
        freshOnly: false,
        showInactive: false,
      },
    }));
    await find('load-more').trigger('click');
    expect(findAll('type-item')).toHaveLength(150);
    await find('inactive-filter').find('input').setValue(true);
    await flushPromises();
    expect(findAll('type-item')).toHaveLength(150);
  });
});

describe('Add series, back from the parts of a JSON series', () => {
  const tabpanel = () => find('add-series').find('[role="tabpanel"]').element;
  const jsonRow = (i: number, at: number) =>
    toSeriesSummary(
      row({
        stype: 'MeteoStation',
        scode: `J${String(i).padStart(3, '0')}`,
        sname: `Station J${String(i).padStart(3, '0')}`,
        mvalue: { predictions: [] } as unknown as number,
        mvalidtime: apiTime(at),
      })
    );
  const answerJson = (rows: ReturnType<typeof jsonRow>[]) => async () =>
    answerOf(rows, false);

  const chooseAndBack = async (rowAt: number) => {
    tabpanel().scrollTop = 4321;
    const button = findAll('series-row-parts')[rowAt];
    await button.trigger('click');
    await settle();
    expect(find('drill-heading').exists()).toBe(true);
    await find('drill-back').trigger('click');
    await settle();
  };

  it('comes back to a row past the first step, mounted and focused', async () => {
    api.fetchLatest.mockImplementation(
      answerJson(Array.from({ length: 150 }, (_, i) => jsonRow(i, FRESH)))
    );
    ({ wrapper } = await typeView());
    await find('group-more-fresh').trigger('click');
    await flushPromises();
    await chooseAndBack(120);
    expect(findAll('series-row').length).toBeGreaterThan(120);
    expect(document.activeElement).toBe(
      findAll('series-row-parts')[120].element
    );
    expect(rowNames()[120]).toBe('Station J120');
  });

  it('comes back to a stale row with the stale part open', async () => {
    api.fetchLatest.mockImplementation(
      answerJson([jsonRow(0, FRESH), jsonRow(1, YEAR_2021)])
    );
    ({ wrapper } = await typeView());
    await find('group-stale-toggle').trigger('click');
    await chooseAndBack(1);
    expect(find('group-stale-toggle').attributes('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(findAll('series-row-parts')[1].element);
    expect(rowNames()[1]).toBe('Station J001');
  });
});

describe('Add series, focus after a button that goes', () => {
  const escapeCloses = (closed: () => number) => {
    const before = closed();
    vi.setSystemTime(Date.now() + 1);
    document.activeElement!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
    );
    return closed() === before + 1;
  };

  it('asks the kind of the values again on Try again, the focus kept in the panel', async () => {
    let kindAsked = 0;
    api.fetchLatest.mockImplementation(async (q) => {
      if (!isKindProbe(q)) return answerOf([meteo('M1', 'Auer', FRESH)], false);
      kindAsked += 1;
      if (kindAsked === 1) throw new TimeseriesRequestError('invalid-range');
      return answerOf([meteo('M1', 'Auer', FRESH)], false);
    });
    let closed;
    ({ wrapper, closed } = await typeView());
    expect(find('query-error').exists()).toBe(true);
    expect(text('type-summary-text')).not.toContain('Loading');
    const retry = find('query-retry');
    (retry.element as HTMLButtonElement).focus();
    await retry.trigger('click');
    await settle();
    expect(kindAsked).toBe(2);
    expect(rowNames()).toEqual(['Auer']);
    expect(find('add-series').element.contains(document.activeElement)).toBe(
      true
    );
    expect(escapeCloses(closed)).toBe(true);
  });

  it('keeps the focus in the panel when List anyway replaces its state', async () => {
    api.fetchStations.mockResolvedValue({
      rows: Array.from({ length: PAGE_SIZE }, (_, i) => ({
        ...amba,
        scode: `T${i}`,
      })),
      hasMore: true,
    });
    let closed;
    ({ wrapper, closed } = await mountPanel({ stationQuery: 'temp' }));
    const list = find('too-many-list');
    (list.element as HTMLButtonElement).focus();
    await list.trigger('click');
    await flushPromises();
    expect(find('too-many').exists()).toBe(false);
    expect(find('add-series').element.contains(document.activeElement)).toBe(
      true
    );
    expect(escapeCloses(closed)).toBe(true);
  });
});

describe('Add series, the place of a row on the way back', () => {
  const ROW = 50;
  const tabpanel = () =>
    find('add-series').find('[role="tabpanel"]').element as HTMLElement;
  // A layout: every series row 50 px high, one under the other, in the
  // scrolled tab panel
  const layOut = () => {
    const rowTop = (el: Element) => {
      const row = el.closest('[data-test="series-row"]');
      if (row == null) return 0;
      const rows = [...document.querySelectorAll('[data-test="series-row"]')];
      return rows.indexOf(row) * ROW - tabpanel().scrollTop;
    };
    return vi
      .spyOn(Element.prototype, 'getBoundingClientRect')
      .mockImplementation(function (this: Element) {
        const top = this.getAttribute('role') === 'tabpanel' ? 0 : rowTop(this);
        const bottom =
          this.getAttribute('role') === 'tabpanel' ? 500 : top + ROW;
        return { top, bottom } as DOMRect;
      });
  };
  const series = (stype: string, i: number) =>
    toSeriesSummary(
      row({
        stype,
        scode: `${stype[0]}${String(i).padStart(3, '0')}`,
        sname: `${stype} ${String(i).padStart(3, '0')}`,
        sorigin: stype === 'MeteoStation' ? 'SIAG' : 'APPABZ',
        mvalue: { predictions: [] } as unknown as number,
      })
    );

  afterEach(() => vi.restoreAllMocks());

  it('keeps a row where it was in view though a group above shows fewer rows again', async () => {
    api.fetchLatest.mockResolvedValue({
      rows: [
        ...Array.from({ length: 150 }, (_, i) =>
          series('EnvironmentStation', i)
        ),
        ...Array.from({ length: 10 }, (_, i) => series('MeteoStation', i)),
      ],
      hasMore: false,
    });
    ({ wrapper } = await typeView());
    const layout = layOut();
    // The group above shows all its 150 rows; the row opened is the 156th
    await find('group-more-fresh').trigger('click');
    await flushPromises();
    tabpanel().scrollTop = 155 * ROW - 200;
    await findAll('series-row-parts')[155].trigger('click');
    await settle();
    await find('drill-back').trigger('click');
    await settle();

    // The group above is back at 100 rows: the row is the 106th
    const focused = document.activeElement!;
    expect(rowNames()[105]).toBe('MeteoStation 005');
    expect(focused).toBe(findAll('series-row-parts')[105].element);
    expect(focused.getBoundingClientRect().top).toBe(200);
    layout.mockRestore();
  });
});
