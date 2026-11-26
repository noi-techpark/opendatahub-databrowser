// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { mount } from '@vue/test-utils';
import { createI18n } from 'vue-i18n';
import { describe, expect, it } from 'vitest';
import en from '@/locales/en.json';
import TimeseriesSparkline from './TimeseriesSparkline.vue';

const range = { from: 0, to: 3_600_000 };

const mountSparkline = (
  points?: { t: number; value: number }[],
  failed = false
) =>
  mount(TimeseriesSparkline, {
    props: {
      points,
      range,
      period: 1800,
      label: 'Occupancy',
      unit: '%',
      failed,
    },
    global: {
      plugins: [createI18n({ legacy: false, locale: 'en', messages: { en } })],
    },
  });

describe('TimeseriesSparkline', () => {
  it('waits without a line until the values are there', () => {
    const wrapper = mountSparkline();
    expect(wrapper.attributes('data-state')).toBe('pending');
    expect(wrapper.find('svg').exists()).toBe(false);
  });

  it('shows a dash without values', () => {
    const wrapper = mountSparkline([]);
    expect(wrapper.attributes('data-state')).toBe('empty');
    expect(wrapper.text()).toContain('–');
    expect(wrapper.get('.sr-only').text()).toBe(
      en.components.chart.sparklineEmpty
    );
    expect(wrapper.find('[title]').exists()).toBe(false);
  });

  it('says why when the values could not be loaded', () => {
    const wrapper = mountSparkline(undefined, true);
    expect(wrapper.attributes('data-state')).toBe('failed');
    expect(wrapper.get('[title]').attributes('title')).toBe(
      en.components.chart.sparklineFailed
    );
    expect(wrapper.get('.sr-only').text()).toBe(
      en.components.chart.sparklineFailed
    );
  });

  it('draws the line inside its box and describes it', () => {
    const wrapper = mountSparkline([
      { t: 0, value: 12 },
      { t: 1_800_000, value: 80 },
      { t: 3_600_000, value: 41 },
    ]);
    const svg = wrapper.get('svg');
    expect(svg.attributes('role')).toBe('img');
    expect(svg.classes()).not.toContain('overflow-visible');
    expect(svg.attributes('aria-label')).toBe(
      'Occupancy: 12 % to 80 %, latest 41 %'
    );
    expect(svg.get('path').attributes('d')).toBe(
      'M0.00 22.00L50.00 2.00L100.00 13.47'
    );
  });
});
