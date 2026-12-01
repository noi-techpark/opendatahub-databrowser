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
const catalog = vi.hoisted(() => ({ loadDistributionSummaries: vi.fn() }));
vi.mock('../../../catalog/catalogApi', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  ...catalog,
}));

import { toSeriesSummary } from '../../rows';
import type { LatestQuery, StationQuery } from '../../timeseriesApi';
import { PAGE_SIZE } from './browseQuery';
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

const answerLatest = (query: LatestQuery & { offset?: number }) => {
  if (query.filters?.types?.[0] === 'air-temperature') {
    return query.offset
      ? {
          rows: [
            toSeriesSummary(
              temperatureRow('MeteoStation', 'M3', 'Meran', 'SIAG')
            ),
          ],
          hasMore: false,
        }
      : { rows: temperaturePage.map(toSeriesSummary), hasMore: true };
  }
  return { rows: stationRows.map(toSeriesSummary), hasMore: false };
};

let wrapper: VueWrapper;

beforeAll(() => {
  const popper = document.createElement('div');
  popper.id = 'popper-root';
  document.body.append(popper);
});

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
  catalog.loadDistributionSummaries.mockResolvedValue(summaries);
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
      'Distribution: air.appabz.timeseries title'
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
        distributions: [],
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
    await flushPromises();
    expect(state.value.dataType).toBe('air-temperature');
    expect(api.fetchLatest.mock.calls[0][0]).toMatchObject({
      scope: { stype: '*' },
      filters: { types: ['air-temperature'] },
      where: 'sactive.eq.true',
      limit: PAGE_SIZE,
      offset: 0,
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
    expect(api.fetchLatest.mock.calls.at(-1)![0].offset).toBe(PAGE_SIZE);
    expect(meteo().findAll('[data-test="series-row"]')).toHaveLength(3);
    expect(meteo().find('[data-test="group-count"]').text()).toBe('3 series');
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
      filters: { distributions: [], freshOnly: true, showInactive: false },
    }));
    expect(findAll('series-row')).toHaveLength(1);
    expect(text('stale-hidden')).toContain(
      '1 stale series hidden by Fresh only'
    );
    await find('stale-hidden').find('button').trigger('click');
    expect(state.value.filters.freshOnly).toBe(false);
    expect(findAll('series-row')).toHaveLength(2);
  });
});

describe('Add series, tabs and tray', () => {
  it('lists nothing before the catalog names the distributions, so no station reads as uncatalogued', async () => {
    catalog.loadDistributionSummaries.mockReturnValue(new Promise(() => {}));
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
            distribution: 'air.appabz.timeseries',
            kind: 'number',
            unit: 'µg/m³',
          },
          {
            key: 'air.appabz.timeseries@EnvironmentStation~BZ4~CO~600',
            distribution: 'air.appabz.timeseries',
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
