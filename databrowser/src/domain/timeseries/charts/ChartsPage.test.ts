// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { VueWrapper } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { router } from '@/routes';
import {
  closePage,
  openPage,
  settle,
} from '../../../pages/__fixtures__/catalogPages';
import { http } from '../../../pages/__fixtures__/recordedHttp';
import { ChartsPageName, chartsLocation } from '../chartsRoute';
import { decodeChartsState, encodeChartsState } from '../chartsUrlState';
import { decodePicker } from './pickerUrlState';
import { resolvePreset } from '../ranges';
import { chartKey } from '../chartKey';
import { seriesKey } from '../seriesKey';
import { historyUrl } from '../timeseriesApi';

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

const ref = (tname: string) => ({
  stype: 'ParkingStation',
  scode: '105',
  tname,
  mperiod: tname === 'parking-forecast-rmse-30' ? 1800 : 300,
});
const occupied = seriesKey(ref('occupied'));
const free = seriesKey(ref('free'));
const rmse = seriesKey(ref('parking-forecast-rmse-30'));

// The history of every series of station 105 over the last 24 h
const answerHistories = () => {
  const range = resolvePreset('24h', NOW);
  for (const [tname, values] of [
    ['occupied', [33, 40]],
    ['free', [57, 50]],
    ['parking-forecast-rmse-30', [7.8, 8.1]],
  ] as const) {
    http.answers[
      new URL(
        historyUrl({ stype: 'ParkingStation', fixed: {} }, ref(tname), range)
      ).pathname
    ] = {
      offset: 0,
      limit: -1,
      data: values.map((mvalue, i) => ({
        mvalidtime: new Date(NOW - (2 - i) * 3_600_000).toISOString(),
        mvalue,
      })),
    };
  }
};

const chartsUrl = (panels: { id: string; keys: string[] }[], extra = '') => {
  const query = new URLSearchParams();
  for (const [name, value] of Object.entries(encodeChartsState({ panels }))) {
    for (const v of Array.isArray(value) ? value : [value]) {
      query.append(name, v);
    }
  }
  return `/charts?${query}${extra}`;
};

const ready = (w: VueWrapper) =>
  w.findAll('[data-test="timeseries-chart"]').length > 0 &&
  w
    .findAll('[data-test="timeseries-chart"]')
    .every((chart) => chart.attributes('data-state') === 'ready');

const cards = (w: VueWrapper) =>
  w.findAll('[data-test="charts-series-card"]').map((card) =>
    card
      .findAll('p')
      .map((p) => p.text().replace(/\s+/g, ' ').trim())
      .join(' / ')
  );

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
  http.reset();
  answerHistories();
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  localStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
  closePage();
});

describe('the /charts route', () => {
  it('resolves an address with charts to the charts page', () => {
    const resolved = router.resolve(
      chartsUrl([{ id: 'a', keys: [occupied, free] }], '&t=3d&x=1764158400000')
    );
    expect(resolved.name).toBe(ChartsPageName);
    expect(decodeChartsState(resolved.query)).toEqual({
      panels: [{ id: 'a', keys: [occupied, free] }],
      range: { kind: 'preset', id: '3d' },
      cursor: 1764158400000,
    });
  });

  it('is reached by name with the series the other pages hand it, each with its distribution', () => {
    const distribution = 'parking-stations.sbb.timeseries';
    const placed = (tname: string, unit: string) => ({
      key: chartKey(distribution, ref(tname)),
      distribution,
      kind: 'number' as const,
      unit,
    });
    const resolved = router.resolve(
      chartsLocation([
        placed('occupied', ''),
        placed('parking-forecast-rmse-30', 'min'),
      ])
    );
    expect(resolved.path).toBe('/charts');
    expect(decodeChartsState(resolved.query).panels).toEqual([
      { id: 'a', keys: [`${distribution}@${occupied}`] },
      { id: 'b', keys: [`${distribution}@${rmse}`] },
    ]);
  });

  it('says how many were sent when more than the charts hold', () => {
    const many = Array.from({ length: 20 }, (_, i) => ({
      key: seriesKey(ref(`t${i}`)),
      distribution: 'parking-stations.sbb.timeseries',
      kind: 'number' as const,
      unit: '',
    }));
    const resolved = router.resolve(chartsLocation(many));
    expect(resolved.query.of).toBe('20');
    expect(
      decodeChartsState(resolved.query).panels.flatMap((p) => p.keys)
    ).toHaveLength(16);
    expect(router.resolve(chartsLocation(many.slice(0, 16))).query.of).toBe(
      undefined
    );
  });

  it('keeps its address through the legacy route guard', async () => {
    const url = chartsUrl([{ id: 'a', keys: [occupied] }], '&t=5d');
    await router.push('/about');
    await router.push(url);
    expect(router.currentRoute.value.fullPath).toBe(url);
  });
});

describe('the charts page', () => {
  it('shows a card per series and a chart per panel, read from the address', async () => {
    const w = await openPage(
      chartsUrl([
        { id: 'a', keys: [occupied, free] },
        { id: 'b', keys: [rmse] },
      ])
    );
    await settle(ready);

    expect(cards(w)).toEqual([
      'P05 - Laurin / occupied / every 5 min Chart 1',
      'P05 - Laurin / free / every 5 min Chart 1',
      'P05 - Laurin / mean square error of 30 minutes forecasts / every 30 min Chart 2',
    ]);
    expect(
      w.findAll('[data-test="charts-panel"] h2').map((h) => h.text())
    ).toEqual(['Chart 1 · value', 'Chart 2 · value']);
    expect(w.findAll('[data-test="chart-legend-item"]')).toHaveLength(3);
    expect(w.find('[data-test="charts-empty"]').exists()).toBe(false);
  });

  it('opens the same view again from the same address', async () => {
    const url = chartsUrl([{ id: 'a', keys: [occupied] }], '&t=24h');
    const first = await openPage(url);
    await settle(ready);
    const before = {
      cards: cards(first),
      url: router.currentRoute.value.fullPath,
    };
    closePage();

    // Waiting moves the fake clock; a reload happens at the same moment
    vi.setSystemTime(NOW);
    const again = await openPage(url);
    await settle(ready);
    expect({
      cards: cards(again),
      url: router.currentRoute.value.fullPath,
    }).toEqual(before);
  });

  it('writes a removed series and a new chart to the address', async () => {
    const w = await openPage(chartsUrl([{ id: 'a', keys: [occupied, free] }]));
    await settle(ready);

    await w.findAll('[data-test="charts-series-menu"]')[1].trigger('click');
    await settle((w) => w.find('[data-test="charts-series-remove"]').exists());
    await w.find('[data-test="charts-series-remove"]').trigger('click');
    await settle(() => cards(w).length === 1);
    expect(decodeChartsState(router.currentRoute.value.query).panels).toEqual([
      { id: 'a', keys: [occupied] },
    ]);

    await w.find('[data-test="charts-add-chart"]').trigger('click');
    await settle(() => w.findAll('[data-test="charts-panel"]').length === 2);
    expect(decodeChartsState(router.currentRoute.value.query).panels).toEqual([
      { id: 'a', keys: [occupied] },
      { id: 'b', keys: [] },
    ]);
  });

  it('writes the range to the address', async () => {
    const w = await openPage(chartsUrl([{ id: 'a', keys: [occupied] }]));
    await settle(ready);
    await w.find('[data-test="range-preset-3d"]').trigger('click');
    await settle(() => router.currentRoute.value.query.t === '3d');
    expect(router.currentRoute.value.query.t).toBe('3d');
  });

  it('opens clamped and says so when the address asks for more than 5 days', async () => {
    const w = await openPage(
      chartsUrl(
        [{ id: 'a', keys: [occupied] }],
        '&t=2026-11-01T00:00Z~2026-11-26T00:00Z'
      )
    );
    await settle((w) => w.find('[data-test="charts-clamped"]').exists());
    expect(w.find('[data-test="charts-clamped"]').text()).toContain('5 days');
  });

  it('opens the picker from the address and keeps it there', async () => {
    const w = await openPage(
      `${chartsUrl([{ id: 'a', keys: [occupied] }])}&tb=add&a.d=parking-stations.latest&a.to=new`
    );
    await settle((w) => w.find('[data-test="charts-picker"]').exists());
    expect(decodePicker(router.currentRoute.value.query)).toEqual({
      distribution: 'parking-stations.latest',
      activeOnly: false,
      target: 'new',
      offset: 0,
    });
    expect(document.activeElement).toBe(
      w.find('[data-test="charts-picker"]').element
    );
    await w.find('[data-test="charts-picker"]').trigger('keydown', {
      key: 'Escape',
    });
    await settle((w) => !w.find('[data-test="charts-picker"]').exists());
    expect(decodePicker(router.currentRoute.value.query)).toBeUndefined();
  });

  it('closes the picker with its close button', async () => {
    const w = await openPage(
      `${chartsUrl([{ id: 'a', keys: [occupied] }])}&tb=add`
    );
    await settle((w) => w.find('[data-test="charts-picker"]').exists());
    await w.find('[data-test="charts-picker-close"]').trigger('click');
    await settle((w) => !w.find('[data-test="charts-picker"]').exists());
    expect(decodePicker(router.currentRoute.value.query)).toBeUndefined();
    expect(decodeChartsState(router.currentRoute.value.query).panels).toEqual([
      { id: 'a', keys: [occupied] },
    ]);
  });

  it('says it shows the first 16 of the series sent, until dismissed', async () => {
    const w = await openPage(
      `${chartsUrl([{ id: 'a', keys: [occupied] }])}&of=20`
    );
    await settle((w) => w.find('[data-test="charts-capped"]').exists());
    expect(w.find('[data-test="charts-capped"]').text()).toContain(
      'first 16 of the 20 series'
    );
    await w.find('[data-test="charts-capped"] button').trigger('click');
    await settle((w) => !w.find('[data-test="charts-capped"]').exists());
    expect(router.currentRoute.value.query.of).toBeUndefined();
  });

  it('keeps the values row setting in the address, off by default', async () => {
    const w = await openPage(chartsUrl([{ id: 'a', keys: [occupied] }]));
    await settle(ready);
    expect(router.currentRoute.value.query.vr).toBeUndefined();
    await w.find('[data-test="charts-value-row"] button').trigger('click');
    await settle(() => router.currentRoute.value.query.vr === '1');
    await w.find('[data-test="range-preset-3d"]').trigger('click');
    await settle(() => router.currentRoute.value.query.t === '3d');
    expect(router.currentRoute.value.query.vr).toBe('1');
  });

  it('says there is nothing yet without series', async () => {
    const w = await openPage('/charts');
    await settle((w) => w.find('[data-test="charts-empty"]').exists());
    expect(cards(w)).toEqual([]);
  });
});
