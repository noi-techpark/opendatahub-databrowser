// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import {
  defaultSeriesChartLabels,
  defaultSeriesSparklineLabels,
} from 'opendatahub-vue-design';
import { describe, expect, it } from 'vitest';
import { createApp, defineComponent, h } from 'vue';
import { createI18n } from 'vue-i18n';
import en from '@/locales/en.json';
import { useSeriesChartText } from './useSeriesChartText';
import { useSparklineText } from './useSparklineText';

const inApp = <T>(use: () => T): T => {
  let result: T;
  const app = createApp(
    defineComponent({
      setup() {
        result = use();
        return () => h('div');
      },
    })
  );
  app.use(createI18n({ legacy: false, locale: 'en', messages: { en } }));
  app.mount(document.createElement('div'));
  return result!;
};

describe('useSeriesChartText', () => {
  it('has the message of every label of the chart, placeholders left for it', () => {
    const { labels, locale } = inApp(useSeriesChartText).value;
    expect(locale).toBe('en');
    expect(Object.keys(labels).sort()).toEqual(
      Object.keys(defaultSeriesChartLabels).sort()
    );
    expect(labels.cursorValue).toContain('{time}');
    expect(labels.legendUnit).toContain('{unit}');
    expect(labels.legendShown).toBe('{shown} of {count} series shown');
    expect(labels.tooltipMore).toBe('and {count} more');
  });
});

describe('useSparklineText', () => {
  it('has the message of every label of the sparkline, placeholders left for it', () => {
    const { labels, locale } = inApp(useSparklineText).value;
    expect(locale).toBe('en');
    expect(Object.keys(labels).sort()).toEqual(
      Object.keys(defaultSeriesSparklineLabels).sort()
    );
    expect(labels.description).toBe('{label}: {min} to {max}, latest {latest}');
    expect(labels.failed).toBe(en.components.chart.sparklineFailed);
  });
});
