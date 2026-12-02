// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { mount } from '@vue/test-utils';
import { createI18n } from 'vue-i18n';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import en from '@/locales/en.json';
import { resolvePreset } from '../ranges';
import ChartsPanel from './ChartsPanel.vue';
import type { PanelView } from './chartsPanels';

const state = vi.hoisted(() => ({ consoleUrl: '' }));

vi.mock('@/config/utils', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/config/utils')>()),
  get consoleUrl() {
    return state.consoleUrl;
  },
}));

const NOW = Date.UTC(2026, 10, 26, 12);

const pinnedSeries = (station: string) => ({
  distribution: 'parking-stations.sbb.timeseries',
  stationType: 'ParkingStation',
  station,
  dataType: 'occupied',
  period: 300,
});

const panel = (series = [pinnedSeries('105')]): PanelView => ({
  id: 'a',
  index: 0,
  units: [],
  series: [],
  hidden: [],
  showGaps: false,
  gaps: 'hold',
  csv: [],
  loading: false,
  retrying: false,
  failed: [],
  notDrawn: [],
  pinned: { series, labels: ['occupied'] },
});

const mountPanel = (view: PanelView) =>
  mount(ChartsPanel, {
    props: {
      panel: view,
      selection: { kind: 'preset', id: '24h' },
      range: resolvePreset('24h', NOW),
      first: true,
      last: true,
      valueRow: false,
    },
    global: {
      plugins: [createI18n({ legacy: false, locale: 'en', messages: { en } })],
    },
  });

const pinParams = (href: string) =>
  new URLSearchParams(new URL(href).hash.slice(1));

const decode = (href: string) => {
  const params = pinParams(href);
  const binary = atob(
    params.get('payload')!.replace(/-/g, '+').replace(/_/g, '/')
  );
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
};

beforeEach(() => {
  state.consoleUrl = 'https://console.opendatahub.com';
});

describe('the pin action of a chart', () => {
  it('opens the console to pin the chart with its series and range', () => {
    const pin = mountPanel(panel()).get('[data-test="charts-panel-pin"]');
    const href = pin.attributes('href')!;
    const url = new URL(href);

    expect(url.origin + url.pathname).toBe(
      'https://console.opendatahub.com/pin'
    );
    expect(pinParams(href).get('kind')).toBe('chart');
    expect(decode(href)).toEqual({
      title: 'occupied',
      range: { preset: '24h' },
      series: [pinnedSeries('105')],
    });
    expect(pin.attributes('target')).toBeUndefined();
    expect(pin.attributes('aria-disabled')).toBeUndefined();
    expect(pin.text()).toBe('Pin to console');
  });

  // The visible line beside the button, which describes it
  const reasonOf = (wrapper: ReturnType<typeof mountPanel>) => {
    const pin = wrapper.get('[data-test="charts-panel-pin"]');
    const reason = wrapper.get('[data-test="charts-panel-pin-reason"]');
    expect(pin.attributes('aria-describedby')).toBe(reason.attributes('id'));
    expect(reason.classes()).not.toContain('sr-only');
    return reason.text();
  };

  it('pins a chart of 300 series', () => {
    const many = Array.from({ length: 300 }, (_, i) =>
      pinnedSeries(String(1900 + i))
    );
    const wrapper = mountPanel(panel(many));
    expect(
      wrapper.get('[data-test="charts-panel-pin"]').attributes('href')
    ).toBeDefined();
    expect(wrapper.find('[data-test="charts-panel-pin-reason"]').exists()).toBe(
      false
    );
  });

  it('is disabled with a visible reason when the payload is too long', () => {
    const long = Array.from({ length: 400 }, (_, i) =>
      pinnedSeries(`station-${i}`.padEnd(40, 'x'))
    );
    const wrapper = mountPanel(panel(long));
    const pin = wrapper.get('[data-test="charts-panel-pin"]');

    expect(pin.attributes('href')).toBeUndefined();
    expect(pin.attributes('aria-disabled')).toBe('true');
    expect(reasonOf(wrapper)).toBe(en.timeseries.charts.pinTooLong);
  });

  it('is disabled with a visible reason when no series can be pinned', () => {
    const wrapper = mountPanel(panel([]));

    expect(
      wrapper.get('[data-test="charts-panel-pin"]').attributes('aria-disabled')
    ).toBe('true');
    expect(reasonOf(wrapper)).toBe(en.timeseries.charts.pinNothing);
  });

  it('is left out without a console', () => {
    state.consoleUrl = '';
    expect(
      mountPanel(panel()).find('[data-test="charts-panel-pin"]').exists()
    ).toBe(false);
  });
});

describe('the legend of a chart of many series', () => {
  const temperatures = (count: number): PanelView['series'] =>
    Array.from({ length: count }, (_, i) => ({
      key: `air-temperature-${i}`,
      kind: 'number',
      label: 'air-temperature',
      detail: `Station ${i + 1}`,
      unit: '°C',
      period: 600,
      points: [{ t: NOW - 3_600_000, value: 10 + (i % 7) }],
    }));

  const many = () =>
    mountPanel({ ...panel(), units: ['°C'], series: temperatures(99) });
  const entries = (wrapper: ReturnType<typeof mountPanel>) =>
    wrapper.findAll('[data-testid="chart-legend-item"]');

  it('scrolls and finds a series with the databrowser messages', async () => {
    const wrapper = many();
    const legend = wrapper.get('[data-testid="chart-legend"]');
    expect(legend.classes()).toContain('overflow-y-auto');
    expect(legend.attributes('aria-label')).toBe(
      en.components.chart.legend.label
    );

    const search = wrapper.get('[data-testid="chart-legend-filter"]');
    expect(search.attributes('aria-label')).toBe('Find a series');
    await search.setValue('station 42');
    expect(entries(wrapper)).toHaveLength(1);
    expect(entries(wrapper)[0]!.text()).toContain('Station 42');
  });

  it('hides the series of the panel and reports what the legend hides', async () => {
    const series = temperatures(99);
    const wrapper = mountPanel({
      ...panel(),
      units: ['°C'],
      series,
      hidden: [series[1]!.key],
    });
    const toggle = (i: number) =>
      entries(wrapper)[i]!.get('[data-testid="chart-legend-toggle"]');
    expect(toggle(1).attributes('aria-pressed')).toBe('false');
    await toggle(4).trigger('click');
    expect(wrapper.emitted('hide')).toEqual([
      [[series[1]!.key, series[4]!.key]],
    ]);
  });

  it('counts the hidden series and asks to show them all', async () => {
    const series = temperatures(99);
    const wrapper = mountPanel({
      ...panel(),
      units: ['°C'],
      series,
      hidden: [series[0]!.key],
    });
    expect(wrapper.get('[data-testid="chart-legend-shown"]').text()).toContain(
      '98 of 99 series shown'
    );
    await wrapper.get('[data-testid="chart-legend-show-all"]').trigger('click');
    expect(wrapper.emitted('hide')).toEqual([[[]]]);
  });
});

describe('the gaps of a chart', () => {
  const chartOf = (wrapper: ReturnType<typeof mountPanel>) =>
    wrapper.findComponent({ name: 'SeriesChart' });

  it('holds each value until the next one unless the gaps are shown', () => {
    expect(chartOf(mountPanel(panel())).props('gaps')).toBe('hold');
    expect(
      chartOf(mountPanel({ ...panel(), showGaps: true, gaps: 'break' })).props(
        'gaps'
      )
    ).toBe('break');
  });

  it('asks to show the gaps from the toggle in its header', async () => {
    const wrapper = mountPanel(panel());
    const toggle = wrapper.get('[data-test="charts-panel-gaps"]');
    expect(toggle.text()).toBe('Show gaps');
    await toggle.get('button').trigger('click');
    expect(wrapper.emitted('showGaps')).toEqual([[true]]);
  });
});
