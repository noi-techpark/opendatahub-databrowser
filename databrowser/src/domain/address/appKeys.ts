// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { TourKeys } from 'opendatahub-vue-design';

// Query keys that belong to the app on every page, not to one view: views
// keep them through their own writes, and no data API is ever sent them

// A guided tour's keys, spelled as discovery and the console spell them, so a
// tour crosses the three apps
export const tourKeys: TourKeys = {
  tour: 'tour',
  step: 'step',
  language: 'tl',
  handoff: 'th',
};

export const appQueryKeys: readonly string[] = Object.values(tourKeys);
