// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { storeToRefs } from 'pinia';
import { computed } from 'vue';
import { useCatalogContextStore } from '../../../catalog/catalogContextStore';
import type { HeaderCapabilities } from '../../../catalog/viewerContract';

// While the viewer is not known, and on a path route of a domain without an
// API family, the page offers what a configured table offers
const untilKnown: HeaderCapabilities = {
  export: true,
  edit: false,
  languages: false,
  search: true,
  filters: true,
  columns: true,
  pin: false,
};

/** The header controls of the body the page renders, as the catalog context resolves it. */
export const useHeaderCapabilities = () => {
  const { capabilities } = storeToRefs(useCatalogContextStore());
  return computed<HeaderCapabilities>(() => capabilities.value ?? untilKnown);
};
