// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import {
  defineUrlSchema,
  flag,
  int,
  layerIds,
  list,
  mapView,
  oneOf,
  selection,
  text,
} from 'opendatahub-vue-design/url-state';
import { useUrlState } from 'opendatahub-vue-design/url-state/vue';
import { useRouter } from 'vue-router';
import { largeFeedChoices } from '../../live/liveFeed';

// The keys of the realtime bodies (GTFS-RT and SIRI):
//   tab       view | feed, the Feed view of the same distribution
//   mode      list | map, which half a phone shows; a desktop shows both
//   pause     1 stops reading; the page shows the last read
//   refresh   live | once | manual, how a large feed is refreshed
//   sel       the selected vehicle as the map writes it, `vehicles:<id>`
//   map       the map's view; layers the layers switched on
//   line      lines (route ids), comma-separated
//   delay     trips delayed by at least this many minutes
//   active    alerts active now
//   lang      language of the alert texts, one the feed has
//   sort      order of the rows
export const realtimeSchema = defineUrlSchema({
  tab: oneOf(['view', 'feed'] as const, { default: 'view', history: 'push' }),
  mode: oneOf(['list', 'map'] as const, { default: 'list', history: 'push' }),
  pause: flag({ history: 'push' }),
  refresh: oneOf(largeFeedChoices, { history: 'push' }),
  sel: selection({ history: 'push' }),
  map: mapView(),
  layers: layerIds(),
  line: list(text({ maxLength: 80 }), { history: 'push' }),
  delay: int({ min: 1, max: 600, history: 'push' }),
  active: flag({ history: 'push' }),
  lang: text({ maxLength: 8, history: 'push' }),
  sort: oneOf(['feed', 'delay', 'route', 'age'] as const, {
    default: 'feed',
    history: 'push',
  }),
});

export const useRealtimeUrl = () =>
  useUrlState(realtimeSchema, { router: useRouter() });

export type RealtimeUrl = ReturnType<typeof useRealtimeUrl>;
