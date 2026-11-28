// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { storeToRefs } from 'pinia';
import { computed } from 'vue';
import { adapterForDomain } from '../../catalog/adapters';
import { useCatalogContextStore } from '../../catalog/catalogContextStore';
import { useDatasetBaseInfoStore } from '../../datasets/config/store/datasetBaseInfoStore';
import { familyViewers } from '../registry';
import { Capabilities } from '../types';

// While the viewer is not known, and on a path route of a domain without an
// API family, the page offers what a configured table offers
const untilKnown: Capabilities = {
  export: true,
  edit: false,
  languages: false,
  search: true,
  filters: true,
  columns: true,
  charts: 'none',
  feed: false,
};

/**
 * The capabilities of the viewer the page renders. A path route that no
 * distribution matched renders the configured body of its domain's family.
 */
export const useViewerCapabilities = () => {
  const { viewer } = storeToRefs(useCatalogContextStore());
  const { datasetDomain } = storeToRefs(useDatasetBaseInfoStore());

  return computed<Capabilities>(() => {
    if (viewer.value != null) {
      return viewer.value.capabilities;
    }
    const family = adapterForDomain(datasetDomain.value)?.id;
    return (
      (family == null ? undefined : familyViewers[family].capabilities) ??
      untilKnown
    );
  });
};
