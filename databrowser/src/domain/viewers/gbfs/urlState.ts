// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import {
  defineUrlSchema,
  flag,
  layerIds,
  mapView,
  oneOf,
  selection,
  text,
} from 'opendatahub-vue-design/url-state';
import { useUrlState } from 'opendatahub-vue-design/url-state/vue';
import { useRouter } from 'vue-router';
import { largeFeedChoices } from '../../live/liveFeed';

// The keys of the GBFS body:
//   tab      stations | vehicles | system | feed: parts of the one system; the
//            Feeds part names the feed whose answer it shows in the hash
//   mode     list | map, which half a phone shows
//   pause    1 stops reading
//   refresh  live | once | manual, how a large system is refreshed
//   sel      the selected station or vehicle, `stations:<id>`, `vehicles:<id>`
//   map      the map's view; layers the layers switched on
//   region   stations of one region
//   renting  stations that rent now
export const gbfsSchema = defineUrlSchema({
  tab: oneOf(['stations', 'vehicles', 'system', 'feed'] as const, {
    default: 'stations',
    history: 'push',
  }),
  mode: oneOf(['list', 'map'] as const, { default: 'list', history: 'push' }),
  pause: flag({ history: 'push' }),
  refresh: oneOf(largeFeedChoices, { history: 'push' }),
  sel: selection({ history: 'push' }),
  map: mapView(),
  layers: layerIds(),
  region: text({ maxLength: 80, history: 'push' }),
  renting: flag({ history: 'push' }),
});

export const useGbfsUrl = () =>
  useUrlState(gbfsSchema, { router: useRouter() });

export type GbfsUrl = ReturnType<typeof useGbfsUrl>;
