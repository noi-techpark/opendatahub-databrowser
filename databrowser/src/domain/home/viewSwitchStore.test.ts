// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';
import { useViewSwitchStore } from './viewSwitchStore';

describe('the remembered address of a view', () => {
  beforeEach(() => setActivePinia(createPinia()));

  it.each([
    [
      '/charts?v=2&p=a:x&tour=whats-new&step=charts-result&tl=it#y',
      '/charts?v=2&p=a:x#y',
    ],
    [
      '/catalog/datasets?tour=whats-new&step=picker-search-sbb',
      '/catalog/datasets',
    ],
    ['/?layers=a.b,c.d&tl=de', '/?layers=a.b,c.d'],
    ['/?layers=a.b%2Cc', '/?layers=a.b%2Cc'],
  ])('leaves out the keys of a guided tour: %s', (fullPath, remembered) => {
    const store = useViewSwitchStore();
    store.remember('map', fullPath);
    expect(store.last.map).toBe(remembered);
  });
});
