// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { TourRunner } from 'opendatahub-vue-design';
import { inject, type InjectionKey } from 'vue';

export const tourRunnerKey: InjectionKey<TourRunner> = Symbol('tourRunner');

/** The app's tour runner; undefined in a build without tours. */
export const useTourRunner = (): TourRunner | undefined =>
  inject(tourRunnerKey, undefined);
