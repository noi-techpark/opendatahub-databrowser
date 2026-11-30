// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { mount } from '@vue/test-utils';
import { defineComponent, h, ref } from 'vue';
import { createI18n } from 'vue-i18n';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import en from '@/locales/en.json';
import { seriesStyle } from './seriesStyle';
import TimeseriesChart from './TimeseriesChart.vue';
import type { ChartSeries, NumberSeries, StringSeries } from './types';
import { provideChartCursor } from './useChartCursor';

// happy-dom lays nothing out: the chart is given its width, as a page would
const WIDTH = 960;
// Whether the screen is at least md wide; a phone unless a test says so
const media = vi.hoisted(() => ({ desktop: false }));
vi.mock('@vueuse/core', async (importOriginal) => {
  const { shallowRef } = await import('vue');
  return {
    ...(await importOriginal<typeof import('@vueuse/core')>()),
    useMediaQuery: () => shallowRef(media.desktop),
    useElementSize: () => ({
      width: shallowRef(WIDTH),
      height: shallowRef(300),
      stop: () => {},
    }),
  };
});

const i18n = () =>
  createI18n({ legacy: false, locale: 'en', messages: { en } });

const MIN = 60_000;
const from = Date.UTC(2026, 10, 24, 12);
const range = { from, to: from + 24 * 60 * MIN };

const line = (key: string, unit: string, start = 40): NumberSeries => ({
  key,
  kind: 'number',
  label: key,
  unit,
  period: 300,
  points: Array.from({ length: 289 }, (_, i) => ({
    t: from + i * 5 * MIN,
    value: start + (i % 20),
  })),
});

const band: StringSeries = {
  key: 'level',
  kind: 'string',
  label: 'Estimated occupancy level',
  period: 1800,
  points: Array.from({ length: 49 }, (_, i) => ({
    t: from + i * 30 * MIN,
    value: i < 24 ? 'MEDIUM' : 'LOW',
  })),
};

const mountChart = (props: {
  series: ChartSeries[];
  loading?: boolean;
  error?: string;
  now?: number;
}) =>
  mount(TimeseriesChart, {
    props: { range, ...props },
    global: { plugins: [i18n()] },
    attachTo: document.body,
  });

type Wrapper = ReturnType<typeof mountChart>;

const plot = (wrapper: Wrapper) =>
  wrapper.get('[data-test="timeseries-chart-plot"]');

const cursorOf = (wrapper: Wrapper) =>
  Number(plot(wrapper).attributes('aria-valuenow'));

describe('TimeseriesChart states', () => {
  it('shows the error instead of the chart', () => {
    const wrapper = mountChart({
      series: [line('a', '%')],
      error: 'The range is too long',
    });
    expect(wrapper.get('[role="alert"]').text()).toBe('The range is too long');
    expect(wrapper.find('svg').exists()).toBe(false);
  });

  it('says when it has no series', () => {
    const wrapper = mountChart({ series: [] });
    expect(wrapper.text()).toContain(en.components.chart.noSeries);
  });

  it('keeps the legend while the first values load', () => {
    const wrapper = mountChart({
      series: [{ ...line('a', '%'), points: [] }],
      loading: true,
    });
    expect(wrapper.get('[role="status"]').text()).toBe(
      en.components.chart.loading
    );
    expect(wrapper.findAll('[data-test="chart-legend-item"]')).toHaveLength(1);
    expect(wrapper.find('[data-test="chart-readout"]').exists()).toBe(false);
    expect(wrapper.attributes('aria-busy')).toBe('true');
  });

  it('says when the range holds no value', () => {
    const wrapper = mountChart({ series: [{ ...line('a', '%'), points: [] }] });
    expect(wrapper.text()).toContain(en.components.chart.noValues);
    expect(wrapper.find('svg[role="slider"]').exists()).toBe(false);
  });

  it('treats values that cannot be drawn as none', () => {
    const wrapper = mountChart({
      series: [
        {
          ...line('a', '%'),
          points: [{ t: from, value: Number.NaN }],
        },
      ],
    });
    expect(wrapper.attributes('data-state')).toBe('empty');
  });
});

describe('TimeseriesChart drawing', () => {
  it('draws a line per series and names each axis', () => {
    const wrapper = mountChart({
      series: [line('a', '%'), line('b', '%'), line('c', '', 1000)],
    });
    expect(wrapper.findAll('[data-test="timeseries-chart-line"]')).toHaveLength(
      3
    );
    expect(
      wrapper
        .findAll('[data-test="timeseries-chart-unit"]')
        .map((u) => u.text())
    ).toEqual(['%', 'value']);
    expect(wrapper.get('[data-test="timeseries-chart-count"]').text()).toBe(
      '867 values'
    );
  });

  it('puts the unit in each legend entry', () => {
    const wrapper = mountChart({ series: [line('a', '%'), band] });
    const items = wrapper.findAll('[data-test="chart-legend-item"]');
    expect(items[0].get('b').text()).toBe('a');
    expect(items[0].get('[data-test="chart-legend-unit"]').text()).toBe('· %');
    expect(items[0].attributes('title')).toBe('a, in %');
    expect(items[1].text()).toBe('Estimated occupancy level');
  });

  it('places the right ticks on the gridlines of the left axis', () => {
    const wrapper = mountChart({
      series: [line('a', '%'), line('b', 'kW', 1000)],
    });
    const gridY = wrapper
      .findAll('[data-test="timeseries-chart-gridline"]')
      .map((l) => l.attributes('y1'));
    const tickY = (anchor: string) =>
      wrapper
        .findAll(`text[text-anchor="${anchor}"].fill-gray-700`)
        .map((t) => String(Number(t.attributes('y')) - 4));
    expect(tickY('end')).toEqual(gridY);
    expect(tickY('start')).toEqual(gridY);
  });

  it('draws decimated when the plot is narrower than the values', () => {
    const long: NumberSeries = {
      ...line('a', '%'),
      points: Array.from({ length: 1441 }, (_, i) => ({
        t: from + i * MIN,
        value: i % 37,
      })),
    };
    const wrapper = mountChart({ series: [long] });
    expect(wrapper.get('[data-test="timeseries-chart-count"]').text()).toBe(
      '1,441 values, drawn decimated'
    );
  });

  it('sees values appended in place to the same array', async () => {
    const live = line('a', '%');
    const points = live.points as { t: number; value: number }[];
    const wrapper = mountChart({ series: [live] });
    points.push({ t: range.to, value: 99 });
    await wrapper.setProps({ series: [{ ...live }] });
    expect(wrapper.get('[data-test="timeseries-chart-count"]').text()).toBe(
      '290 values'
    );
  });

  it('names the series of a third unit it leaves out', () => {
    const wrapper = mountChart({
      series: [line('a', '%'), line('b', '°C'), line('c', 'µg/m³')],
    });
    expect(wrapper.findAll('[data-test="timeseries-chart-line"]')).toHaveLength(
      2
    );
    expect(wrapper.get('[data-test="timeseries-chart-hidden"]').text()).toBe(
      'Not drawn, a chart shows at most two units: c'
    );
  });

  it('keeps the look a page gives a series with styleIndex', () => {
    const wrapper = mountChart({
      series: [{ ...line('a', '%'), styleIndex: 9 }],
    });
    const path = wrapper.get('[data-test="timeseries-chart-line"]');
    expect(path.classes()).toContain(seriesStyle(9).stroke);
    expect(path.attributes('stroke-dasharray')).toBe(seriesStyle(9).dash);
  });

  it('draws a text series as a band with a labelled segment per state', () => {
    const wrapper = mountChart({ series: [band] });
    const segments = wrapper.findAll(
      '[data-test="timeseries-chart-band-segment"]'
    );
    expect(segments.map((s) => s.find('text').text())).toEqual([
      'MEDIUM',
      'LOW',
    ]);
    expect(segments[0].get('title').text()).toMatch(/^MEDIUM, /);
  });

  it('marks now and shades what follows only when now is in the range', () => {
    const inside = mountChart({
      series: [line('a', '%')],
      now: from + 12 * 60 * MIN,
    });
    expect(inside.find('[data-test="timeseries-chart-now"]').exists()).toBe(
      true
    );
    const after = mountChart({ series: [line('a', '%')], now: range.to + 1 });
    expect(after.find('[data-test="timeseries-chart-now"]').exists()).toBe(
      false
    );
  });

  it('has a hidden table with one row per series', () => {
    const wrapper = mountChart({ series: [line('a', '%'), band] });
    const rows = wrapper.findAll('[data-test="chart-summary"] tbody tr');
    expect(rows.map((r) => r.get('th').text())).toEqual([
      'a',
      'Estimated occupancy level',
    ]);
    expect(rows[0].findAll('td')[1].text()).toBe('40 % to 59 %');
    expect(rows[1].findAll('td')[1].text()).toBe('LOW, MEDIUM');
  });
});

describe('TimeseriesChart keyboard and screen reader', () => {
  it('reads every series at the cursor moved with the keyboard', async () => {
    const wrapper = mountChart({ series: [line('a', '%'), band] });
    expect(plot(wrapper).attributes('aria-label')).toBe(
      en.components.chart.cursorLabel
    );
    await plot(wrapper).trigger('keydown', { key: 'Home' });
    expect(
      wrapper.findAll('[data-test="chart-readout-value"]').map((v) => v.text())
    ).toEqual(['40 %', 'MEDIUM']);
    expect(plot(wrapper).attributes('aria-valuetext')).toMatch(
      /, a: 40 %; Estimated occupancy level: MEDIUM$/
    );
    // The slider carries it all, so the live region does not repeat it
    expect(wrapper.get('[data-test="timeseries-chart-live"]').text()).toBe('');
  });

  it('keeps the slider to the time with more than three series', async () => {
    const wrapper = mountChart({
      series: [line('a', '%'), line('b', '%'), line('c', '%'), band],
    });
    await plot(wrapper).trigger('keydown', { key: 'End' });
    expect(plot(wrapper).attributes('aria-valuetext')).toMatch(
      /^\d\d\.\d\d\.\d{4} \d\d:\d\d$/
    );
    expect(wrapper.get('[data-test="timeseries-chart-live"]').text()).toMatch(
      /c: \d+ %; Estimated occupancy level: LOW$/
    );
  });

  it('steps later with ArrowUp and earlier with ArrowDown', async () => {
    const wrapper = mountChart({ series: [line('a', '%')] });
    await plot(wrapper).trigger('keydown', { key: 'Home' });
    await plot(wrapper).trigger('keydown', { key: 'ArrowUp' });
    expect(cursorOf(wrapper)).toBe(from + (range.to - from) / 100);
    await plot(wrapper).trigger('keydown', { key: 'ArrowDown' });
    expect(cursorOf(wrapper)).toBe(from);
  });

  it('clears with Escape, and leaves Escape alone without a cursor', async () => {
    const wrapper = mountChart({ series: [line('a', '%')] });
    const idle = new KeyboardEvent('keydown', {
      key: 'Escape',
      cancelable: true,
    });
    plot(wrapper).element.dispatchEvent(idle);
    expect(idle.defaultPrevented).toBe(false);
    await plot(wrapper).trigger('keydown', { key: 'End' });
    expect(wrapper.find('[data-test="timeseries-chart-cursor"]').exists()).toBe(
      true
    );
    const clear = new KeyboardEvent('keydown', {
      key: 'Escape',
      cancelable: true,
    });
    plot(wrapper).element.dispatchEvent(clear);
    await wrapper.vm.$nextTick();
    expect(clear.defaultPrevented).toBe(true);
    expect(wrapper.find('[data-test="timeseries-chart-cursor"]').exists()).toBe(
      false
    );
  });

  it('keeps aria-valuenow inside the range', () => {
    const shared = ref<number>(range.to + 60 * MIN);
    const Page = defineComponent({
      setup() {
        provideChartCursor(shared);
        return () => h(TimeseriesChart, { series: [line('a', '%')], range });
      },
    });
    const wrapper = mount(Page, { global: { plugins: [i18n()] } });
    expect(
      Number(
        wrapper
          .get('[data-test="timeseries-chart-plot"]')
          .attributes('aria-valuenow')
      )
    ).toBe(range.to);
  });
});

describe('TimeseriesChart pointer', () => {
  const pointer = (pointerType: string, clientX: number, clientY = 50) => ({
    pointerType,
    pointerId: 1,
    clientX,
    clientY,
  });

  const withCapture = (wrapper: Wrapper) => {
    const capture = vi.fn();
    (plot(wrapper).element as SVGElement).setPointerCapture = capture;
    return capture;
  };

  it('follows a mouse without a press and captures a pressed one', async () => {
    const wrapper = mountChart({ series: [line('a', '%')] });
    const capture = withCapture(wrapper);
    await plot(wrapper).trigger('pointermove', pointer('mouse', 300));
    const hovered = cursorOf(wrapper);
    expect(hovered).toBeGreaterThan(from);
    expect(capture).not.toHaveBeenCalled();
    await plot(wrapper).trigger('pointerdown', pointer('mouse', 500));
    expect(capture).toHaveBeenCalledWith(1);
    expect(cursorOf(wrapper)).toBeGreaterThan(hovered);
  });

  it('leaves the cursor alone while a finger scrolls the page', async () => {
    const wrapper = mountChart({ series: [line('a', '%')] });
    await plot(wrapper).trigger('pointerdown', pointer('touch', 300, 50));
    await plot(wrapper).trigger('pointermove', pointer('touch', 302, 90));
    await plot(wrapper).trigger('pointerup', pointer('touch', 302, 120));
    expect(wrapper.find('[data-test="timeseries-chart-cursor"]').exists()).toBe(
      false
    );
  });

  it('reads the moment a finger taps', async () => {
    const wrapper = mountChart({ series: [line('a', '%')] });
    const capture = withCapture(wrapper);
    await plot(wrapper).trigger('pointerdown', pointer('touch', 300));
    expect(wrapper.find('[data-test="timeseries-chart-cursor"]').exists()).toBe(
      false
    );
    await plot(wrapper).trigger('pointerup', pointer('touch', 301));
    expect(wrapper.find('[data-test="timeseries-chart-cursor"]').exists()).toBe(
      true
    );
    expect(capture).not.toHaveBeenCalled();
  });

  it('forgets a touch the browser cancels', async () => {
    const wrapper = mountChart({ series: [line('a', '%')] });
    await plot(wrapper).trigger('pointerdown', pointer('touch', 300));
    await plot(wrapper).trigger('pointercancel', pointer('touch', 300));
    await plot(wrapper).trigger('pointerup', pointer('touch', 300));
    expect(wrapper.find('[data-test="timeseries-chart-cursor"]').exists()).toBe(
      false
    );
  });

  it('follows a finger that drags sideways, with capture', async () => {
    const wrapper = mountChart({ series: [line('a', '%')] });
    const capture = withCapture(wrapper);
    await plot(wrapper).trigger('pointerdown', pointer('touch', 300));
    await plot(wrapper).trigger('pointermove', pointer('touch', 340, 52));
    expect(capture).toHaveBeenCalledWith(1);
    const first = cursorOf(wrapper);
    await plot(wrapper).trigger('pointermove', pointer('touch', 600, 70));
    expect(cursorOf(wrapper)).toBeGreaterThan(first);
  });
});

describe('TimeseriesChart shared cursor', () => {
  it('shares the cursor between charts under one provider', async () => {
    const shared = ref<number>();
    const Page = defineComponent({
      setup() {
        provideChartCursor(shared);
        return () => [
          h(TimeseriesChart, { series: [line('a', '%')], range }),
          h(TimeseriesChart, { series: [band], range }),
        ];
      },
    });
    const wrapper = mount(Page, { global: { plugins: [i18n()] } });
    const [first, second] = wrapper.findAll(
      '[data-test="timeseries-chart-plot"]'
    );
    await first.trigger('keydown', { key: 'End' });
    expect(shared.value).toBe(range.to);
    expect(second.attributes('aria-valuetext')).toMatch(/LOW$/);
  });

  it('keeps its own cursor without a provider', async () => {
    const first = mountChart({ series: [line('a', '%')] });
    const second = mountChart({ series: [line('b', '%')] });
    await plot(first).trigger('keydown', { key: 'End' });
    expect(plot(second).attributes('aria-valuetext')).toBe(
      en.components.chart.hint
    );
  });
});

describe('TimeseriesChart legend and tooltip', () => {
  const pointer = (pointerType: string, clientX: number) => ({
    pointerType,
    pointerId: 1,
    clientX,
    clientY: 50,
  });

  const withStations = (): ChartSeries[] => [
    { ...line('occ', '%'), label: 'Occupied', detail: 'Parcheggio Via Dante' },
    { ...band, label: 'Occupancy level', detail: 'Rüthi SG' },
  ];

  const tooltip = (wrapper: Wrapper) =>
    wrapper.find('[data-test="chart-tooltip"]');

  beforeEach(() => {
    media.desktop = true;
  });

  afterEach(() => {
    media.desktop = false;
  });

  it('names the station of each series apart from its data type', () => {
    const wrapper = mountChart({ series: withStations() });
    const items = wrapper.findAll('[data-test="chart-legend-item"]');
    expect(items.map((i) => i.get('b').text())).toEqual([
      'Occupied',
      'Occupancy level',
    ]);
    expect(
      items.map((i) => i.get('[data-test="chart-legend-detail"]').text())
    ).toEqual(['· Parcheggio Via Dante', '· Rüthi SG']);
    // Nothing is cut: a long entry wraps inside its own line
    expect(items[0].classes()).toContain('flex-wrap');
    expect(items[0].get('b').classes()).toContain('wrap-break-word');
    expect(items[0].get('b').classes()).not.toContain('truncate');
  });

  it('holds the summary table in a block that clips it, away from the legend', () => {
    const wrapper = mountChart({ series: [line('a', '%')] });
    const table = wrapper.get('[data-test="chart-summary"]');
    expect(table.element.parentElement?.classList).toContain('sr-only');
    expect(table.classes()).not.toContain('sr-only');
  });

  it('lists every series with its station and value beside a hovering mouse', async () => {
    const wrapper = mountChart({ series: withStations() });
    expect(tooltip(wrapper).exists()).toBe(false);
    await plot(wrapper).trigger('pointerenter', pointer('mouse', 200));
    await plot(wrapper).trigger('pointermove', pointer('mouse', 200));
    expect(
      tooltip(wrapper)
        .findAll('[data-test="chart-tooltip-reading"]')
        .map((r) => r.text())
    ).toEqual([
      expect.stringMatching(/^Occupied · Parcheggio Via Dante: \d+ %$/),
      'Occupancy level · Rüthi SG: MEDIUM',
    ]);
    expect(tooltip(wrapper).attributes('aria-hidden')).toBe('true');
    await plot(wrapper).trigger('pointerleave', pointer('mouse', 200));
    expect(tooltip(wrapper).exists()).toBe(false);
  });

  it('sits on the side of the cursor with more room', async () => {
    const wrapper = mountChart({ series: withStations() });
    await plot(wrapper).trigger('pointerenter', pointer('mouse', 100));
    await plot(wrapper).trigger('pointermove', pointer('mouse', 100));
    expect(tooltip(wrapper).attributes('data-side')).toBe('right');
    expect(tooltip(wrapper).attributes('style')).toContain('left:');
    await plot(wrapper).trigger('pointermove', pointer('mouse', 900));
    expect(tooltip(wrapper).attributes('data-side')).toBe('left');
    expect(tooltip(wrapper).attributes('style')).toContain('right:');
  });

  it('shows none for a finger, and keeps the line under the legend', async () => {
    const wrapper = mountChart({ series: withStations() });
    await plot(wrapper).trigger('pointerenter', pointer('touch', 300));
    await plot(wrapper).trigger('pointerdown', pointer('touch', 300));
    await plot(wrapper).trigger('pointerup', pointer('touch', 301));
    expect(tooltip(wrapper).exists()).toBe(false);
    expect(wrapper.find('[data-test="chart-readout"]').exists()).toBe(true);
  });

  it('shows none on a narrow screen, where the line under the legend reads', async () => {
    media.desktop = false;
    const wrapper = mountChart({ series: withStations() });
    await plot(wrapper).trigger('pointerenter', pointer('mouse', 200));
    await plot(wrapper).trigger('pointermove', pointer('mouse', 200));
    expect(tooltip(wrapper).exists()).toBe(false);
    expect(wrapper.findAll('[data-test="chart-readout-value"]')).toHaveLength(
      2
    );
  });

  it('keeps the line under the legend beside the tooltip when asked to', async () => {
    const wrapper = mount(TimeseriesChart, {
      props: { range, series: withStations(), valueRow: true },
      global: { plugins: [i18n()] },
      attachTo: document.body,
    });
    await plot(wrapper).trigger('pointerenter', pointer('mouse', 200));
    await plot(wrapper).trigger('pointermove', pointer('mouse', 200));
    expect(tooltip(wrapper).exists()).toBe(true);
    expect(wrapper.find('[data-test="chart-readout"]').exists()).toBe(true);
  });

  it('replaces the line under the legend on a desktop, and Escape dismisses it', async () => {
    const wrapper = mountChart({ series: withStations() });
    expect(wrapper.find('[data-test="chart-readout"]').exists()).toBe(false);
    await plot(wrapper).trigger('pointerenter', pointer('mouse', 200));
    await plot(wrapper).trigger('pointermove', pointer('mouse', 200));
    expect(tooltip(wrapper).exists()).toBe(true);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await wrapper.vm.$nextTick();
    expect(tooltip(wrapper).exists()).toBe(false);
  });

  it('shows on keyboard focus and keeps the live region', async () => {
    const wrapper = mountChart({
      series: [...withStations(), line('b', '%'), line('c', '%')],
    });
    await plot(wrapper).trigger('focus');
    await plot(wrapper).trigger('keydown', { key: 'Home' });
    expect(tooltip(wrapper).exists()).toBe(true);
    expect(wrapper.get('[data-test="timeseries-chart-live"]').text()).toContain(
      'Occupancy level · Rüthi SG: MEDIUM'
    );
  });
});
