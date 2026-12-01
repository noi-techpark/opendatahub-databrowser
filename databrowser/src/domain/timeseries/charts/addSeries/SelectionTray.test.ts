// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import type { ChartPanel } from '../../chartsUrlState';
import SelectionTray from './SelectionTray.vue';
import { pickables, row } from './__fixtures__/series';
import { i18n } from './__fixtures__/mountPanel';

const [temp, no2, state] = pickables([
  row({ stype: 'MeteoStation', scode: 'M1' }),
  row({
    stype: 'EnvironmentStation',
    scode: 'E1',
    sorigin: 'APPABZ',
    tname: 'NO2',
    tunit: 'µg/m³',
    mvalue: 32.8,
  }),
  row({
    stype: 'MeteoStation',
    scode: 'M2',
    tname: 'state',
    tdescription: 'State',
    tunit: '',
    mvalue: 'ok',
  }),
]);

const onChart = 'weather.siag.timeseries@MeteoStation~M9~air-temperature~600';

const mountTray = (panels: ChartPanel[], series = [temp, no2, state]) =>
  mount(SelectionTray, {
    props: {
      series,
      panels,
      unitOf: (key: string) => (key === onChart ? '°C' : undefined),
      target: 'auto' as const,
    },
    global: { plugins: [i18n()] },
  });

describe('SelectionTray', () => {
  it('says where each unit goes before anything is added, text joining the last chart', async () => {
    const tray = mountTray([{ id: 'a', keys: [onChart] }]);
    expect(tray.get('[data-test="tray-units"]').text()).toBe(
      '°C 1 · µg/m³ 1 · text 1 → 2 charts'
    );
    await tray.get('[data-test="tray-toggle"]').trigger('click');
    expect(
      tray.findAll('h4').map((h) => h.text().replace(/\s+/g, ' '))
    ).toEqual([
      '°C · 1 goes to Chart 1',
      'µg/m³ · 1 goes to a new chart, Chart 2',
      'text · 1 goes to a new chart, Chart 2',
    ]);
  });

  it('says which series do not fit on full charts', async () => {
    const full = Array.from({ length: 8 }, (_, i) => `k${i}`);
    const tray = mountTray(
      [
        { id: 'a', keys: full },
        { id: 'b', keys: full.map((k) => `${k}b`) },
      ],
      [no2]
    );
    expect(tray.get('[data-test="tray-units"]').text()).toBe(
      'µg/m³ 1 → no chart'
    );
    await tray.get('[data-test="tray-toggle"]').trigger('click');
    expect(tray.get('h4').text()).toContain(
      'does not fit, the charts hold 16 series'
    );
  });

  it('offers its own chart, each chart and a new one, and the count on Add', () => {
    const tray = mountTray([{ id: 'a', keys: [onChart] }]);
    expect(tray.get('[data-test="tray-add"]').text()).toBe('Add 3 series');
    expect(tray.get('[data-test="tray-target"]').text()).toContain(
      'The chart of its unit'
    );
  });

  it('is empty and cannot add without a selection', () => {
    const tray = mountTray([], []);
    expect(tray.find('[data-test="tray-empty"]').exists()).toBe(true);
    expect(
      tray.get('[data-test="tray-add"]').attributes('disabled')
    ).toBeDefined();
  });
});
