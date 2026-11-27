// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { createI18n } from 'vue-i18n';
import { loadLocaleMessages, loadViewerMessages } from './i18n';

describe('loadViewerMessages', () => {
  const files = {
    './domain/viewers/gtfs/en.json': async () => ({ title: 'Timetable' }),
    './domain/viewers/gtfs/de.json': async () => ({ title: 'Fahrplan' }),
    './domain/viewers/timeseries/en.json': async () => ({
      add: 'Add to chart',
    }),
  };

  it('merges the strings of every viewer folder under its folder name', async () => {
    expect(await loadViewerMessages(files, 'en')).toEqual({
      gtfs: { title: 'Timetable' },
      timeseries: { add: 'Add to chart' },
    });
  });

  it('takes only the files of the locale', async () => {
    expect(await loadViewerMessages(files, 'de')).toEqual({
      gtfs: { title: 'Fahrplan' },
    });
  });
});

describe('loadLocaleMessages', () => {
  it('keeps the app strings next to the strings of every viewer folder', async () => {
    const i18n = createI18n({ legacy: false, locale: 'en' });
    await loadLocaleMessages(i18n, 'en');
    const messages = i18n.global.getLocaleMessage('en') as Record<
      string,
      unknown
    >;
    expect(messages.datasets).toBeDefined();
    expect(Object.keys(messages.viewers as object)).toEqual([
      'gbfs',
      'realtime',
      'timeseries',
      'transit',
    ]);
    expect(messages.viewers).toMatchObject({
      timeseries: { series: { addToChart: 'Add to chart' } },
    });
  });
});
