// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import {
  toQueryRecord,
  type Fields,
  type UrlSchema,
  type UrlStateOf,
} from 'opendatahub-vue-design/url-state';
import { useRoute } from 'vue-router';

/**
 * Where a link of a page's sub-bar leads: the current address with the
 * given keys of the page's state changed, as a tab switches its view. The
 * hash belongs to the view being left, so the link carries none.
 */
export const useStateLocation = <F extends Fields>(schema: UrlSchema<F>) => {
  const route = useRoute();
  return (patch: Partial<UrlStateOf<F>>) => ({
    query: toQueryRecord(schema.write(patch, route.query)),
  });
};
