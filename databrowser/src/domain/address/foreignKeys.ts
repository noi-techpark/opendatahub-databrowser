// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { LocationQuery, LocationQueryRaw } from 'vue-router';

/**
 * `next`, the query a view writes from its own state, with the parameters of
 * `current` the view does not own kept, as the url-state views keep them: a
 * key of another feature (a guided tour, a campaign) survives the view's writes.
 */
export const withForeignKeys = (
  current: LocationQuery,
  owns: (key: string) => boolean,
  next: LocationQueryRaw
): LocationQueryRaw => ({
  ...Object.fromEntries(Object.entries(current).filter(([key]) => !owns(key))),
  ...next,
});
