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

  it('says that all the series go to one new chart when asked', () => {
    const many = pickables(
      Array.from({ length: 99 }, (_, i) =>
        row({ stype: 'MeteoStation', scode: `M${i}` })
      )
    );
    const tray = mount(SelectionTray, {
      props: {
        series: many,
        panels: [],
        unitOf: () => undefined,
        target: 'new',
      },
      global: { plugins: [i18n()] },
    });
    expect(tray.get('[data-test="tray-units"]').text()).toBe(
      '99 series → a new chart, Chart 1'
    );
    expect(tray.get('[data-test="tray-add"]').text()).toBe('Add 99 series');
  });

  it('says how many series are on a chart already and are not added again', async () => {
    const tray = mountTray([{ id: 'a', keys: [temp.key] }], [temp, no2]);
    expect(tray.get('[data-test="tray-shown"]').text()).toBe(
      '1 series on a chart already is not added again'
    );
    await tray.get('[data-test="tray-toggle"]').trigger('click');
    expect(tray.findAll('h4')[0].text()).toContain(
      'already on a chart, not added again'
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
