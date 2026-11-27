// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import {
  defineUrlSchema,
  layerFilter,
  list,
  mapView,
  selection,
  text,
  type Codec,
} from '@odh/design-system/url-state';

const catalogId = text({ pattern: /^[^\s,]+$/, maxLength: 200 });

const maxQueryLength = 500;

// The search field echoes this value back while the person types, so a
// trailing space must survive the round trip; `text()` would trim it
const untrimmedText: Codec<string> = {
  default: '',
  history: 'replace',
  parse: ([value = '']) => (value.length > maxQueryLength ? undefined : value),
  format: (value) => [value],
};

// Absent is no distribution on: the home opens empty, unlike the shared
// `layerIds()`, where absent means every layer
export const homeUrl = defineUrlSchema({
  layers: list(catalogId, { history: 'replace' }),
  map: mapView(),
  sel: selection(),
  filter: layerFilter(),
  category: text({ pattern: /^[a-z][a-z-]*$/, maxLength: 40, history: 'push' }),
  open: list(catalogId, { history: 'replace' }),
  q: untrimmedText,
});

export const homeMapFields = {
  layers: 'layers',
  view: 'map',
  selection: 'sel',
} as const;
