// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import {
  createTourRunner,
  installTourRouter,
  type TourRunner,
} from 'opendatahub-vue-design';
import type { InjectionKey } from 'vue';
import { inject } from 'vue';
import type { Router } from 'vue-router';
import { tourLanguages } from './messages';
import { tourKeys } from './tourKeys';
import { whatsNew } from './whatsNew';

export interface TourOrigins {
  discovery: string;
  console?: string;
}

/**
 * The runner of this app's tours. The Databrowser has no UI language: the
 * tour's comes from the address (`tl`, written by the app handing over), else
 * from the browser.
 */
export const createDatabrowserTour = (
  router: Router,
  origins: TourOrigins
): TourRunner => {
  const runner = createTourRunner({
    app: 'databrowser',
    origins: {
      discovery: origins.discovery,
      ...(origins.console ? { console: origins.console } : {}),
      databrowser: window.location.origin,
    },
    keys: tourKeys,
    languages: tourLanguages,
    storageKey: 'opendatahub-tour',
    tours: [whatsNew],
    appsWithoutLanguage: ['databrowser'],
    navigate: (href) => void router.push(href),
    replace: (href) => void router.replace(href),
  });
  installTourRouter(router, runner);
  return runner;
};

export const tourRunnerKey: InjectionKey<TourRunner> = Symbol('tourRunner');

/** The app's tour runner; undefined in a build without tours. */
export const useTourRunner = (): TourRunner | undefined =>
  inject(tourRunnerKey, undefined);
