// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { storeToRefs } from 'pinia';
import { computed } from 'vue';
import { useCatalogContextStore } from '../../../catalog/catalogContextStore';

/** The controls of the header a body offers; a viewer declares them. */
export interface HeaderCapabilities {
  export: boolean; // Export panel
  edit: boolean; // Edit, New, Duplicate, Delete (with a token)
  languages: boolean; // language picker and the `language` key
  search: boolean; // header search box
  filters: boolean; // Filters toolbox section and filter chips
  columns: boolean; // View (authored/generated) and Attributes
}

// While the viewer is not known, and on a path route of a domain without an
// API family, the page offers what a configured table offers
const untilKnown: HeaderCapabilities = {
  export: true,
  edit: false,
  languages: false,
  search: true,
  filters: true,
  columns: true,
};

/** The header controls of the body the page renders, as the catalog context resolves it. */
export const useHeaderCapabilities = () => {
  const { capabilities } = storeToRefs(useCatalogContextStore());
  return computed<HeaderCapabilities>(() => capabilities.value ?? untilKnown);
};
