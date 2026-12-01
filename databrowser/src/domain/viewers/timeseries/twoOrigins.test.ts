// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { flushPromises, VueWrapper } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { router } from '@/routes';
import {
  closePage,
  dataRequests,
  openPage,
  settle,
  tableReady,
} from '../../../pages/__fixtures__/catalogPages';
import { catalog, http } from '../../../pages/__fixtures__/recordedHttp';
import { decodeChartsState } from '../../timeseries/chartsUrlState';
import { seriesKey } from '../../timeseries/seriesKey';
import { originDistributions } from './__fixtures__/twoOrigins';

// One station type cut to two origins (ADR 0042 of the catalog): every page
// reads within the fixed query of its distribution, and a series on the
// charts keeps the distribution that holds it

vi.mock('axios', async (importOriginal) => {
  const actual = await importOriginal<typeof import('axios')>();
  const { originAdapter } = await import('./__fixtures__/twoOrigins');
  actual.default.defaults.adapter = originAdapter(actual.AxiosError);
  return actual;
});

vi.mock('swagger-client', () => ({
  default: async () => ({ spec: { openapi: '3.0.1', paths: {} } }),
}));

vi.setConfig({ testTimeout: 20000 });

const NOW = Date.UTC(2026, 10, 26, 12);

const key = (scode: string, tname = 'free') =>
  seriesKey({ stype: 'ParkingStation', scode, tname, mperiod: 300 });

const B = 'parking-stations.b.timeseries';

const decoded = () => dataRequests().map(decodeURIComponent);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
  http.reset();
  http.distributions = [
    ...catalog.distributions.filter(({ id }) => !id.startsWith('parking-')),
    ...originDistributions,
  ];
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  localStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
  closePage();
});

const inspectHref = async (w: VueWrapper) => {
  await settle((w) => w.find('[data-test="charts-series-menu"]').exists());
  await w.find('[data-test="charts-series-menu"]').trigger('click');
  await settle((w) => w.find('[data-test="charts-series-inspect"]').exists());
  return w.find('[data-test="charts-series-inspect"]').attributes('href');
};

describe('two origins of one station type', () => {
  it('lists the series of its own origin only', async () => {
    const w = await openPage(`/catalog/distributions/${B}`);
    await settle(tableReady);
    expect(
      w
        .findAll('#dataset-table tbody tr')
        .every((tr) => tr.text().includes('900'))
    ).toBe(true);
    expect(decoded()).toEqual([
      expect.stringMatching(
        /^\/v2\/flat\/ParkingStation\/\*\/latest\?limit=\d+&where=sorigin\.eq\.B$/
      ),
    ]);
  });

  it('opens a series of its origin and says a series of the other is not one of its own', async () => {
    await openPage(
      `/catalog/distributions/${B}/records/${encodeURIComponent(key('900'))}`
    );
    await settle((w) => w.find('[data-test="series-page"]').exists());
    closePage();

    const other = await openPage(
      `/catalog/distributions/${B}/records/${encodeURIComponent(key('105'))}`
    );
    await settle((w) => w.find('[data-test="series-unknown"]').exists());
    expect(other.find('[data-test="series-page"]').exists()).toBe(false);
  });

  it('lists the stations of a chosen distribution and names their series with it', async () => {
    const w = await openPage(`/charts?tb=add&a.d=${B}`);
    await settle((w) => w.findAll('[data-test="station-item"]').length > 0);
    expect(
      decoded().some((url) =>
        url.includes('and(stype.eq."ParkingStation",sorigin.eq.B)')
      )
    ).toBe(true);
    await w.find('[data-test="station-item"]').trigger('click');
    await settle((w) => w.findAll('[data-test="series-row"]').length > 0);
    await w.find('[data-test="select-all"]').trigger('click');
    await w.find('[data-test="tray-add"]').trigger('click');
    await settle(
      () => decodeChartsState(router.currentRoute.value.query).panels.length > 0
    );
    const keys = decodeChartsState(
      router.currentRoute.value.query
    ).panels.flatMap((p) => p.keys);
    expect(keys.length).toBeGreaterThan(0);
    expect(keys.every((k) => k.startsWith(`${B}@ParkingStation~900~`))).toBe(
      true
    );
  });

  it('draws a series within the scope of its distribution and inspects it there', async () => {
    const w = await openPage(`/charts?v=1&p=a:${B}@${key('900')}`);
    expect(await inspectHref(w)).toBe(
      `/catalog/distributions/${B}/records/${encodeURIComponent(key('900'))}`
    );
    await flushPromises();
    expect(
      decoded().some(
        (url) =>
          url.startsWith('/v2/flat/ParkingStation/free/') &&
          url.includes('sorigin.eq.B')
      )
    ).toBe(true);
  });

  it('finds the distribution of a series in a link made before series named one', async () => {
    const w = await openPage(`/charts?v=1&p=a:${key('900')}`);
    expect(await inspectHref(w)).toBe(
      `/catalog/distributions/${B}/records/${encodeURIComponent(key('900'))}`
    );
    const probes = decoded().filter((url) => url.endsWith('&limit=1'));
    expect(probes).toEqual(
      expect.arrayContaining([
        '/v2/flat/ParkingStation/*/latest?where=and(sorigin.eq.A,scode.in.("900"))&limit=1',
        '/v2/flat/ParkingStation/*/latest?where=and(sorigin.eq.B,scode.in.("900"))&limit=1',
      ])
    );
  });

  // The recorded station list starts with station 105, which origin A holds
  it('charts a station of an inventory as series of the distribution that holds it', async () => {
    const w = await openPage(
      '/catalog/distributions/parking-stations.b.static'
    );
    await settle(tableReady);
    await w
      .findAll('#dataset-table [data-test="dataset-edit-link"] button')[0]
      .trigger('click');
    await flushPromises();
    await w.findAll('[data-test="row-action"]')[0].trigger('click');
    await settle(() => router.currentRoute.value.path === '/charts');
    const keys = decodeChartsState(
      router.currentRoute.value.query
    ).panels.flatMap((p) => p.keys);
    expect(keys.length).toBeGreaterThan(0);
    expect(
      keys.every((k) =>
        k.startsWith('parking-stations.a.timeseries@ParkingStation~105~')
      )
    ).toBe(true);
  });
});
