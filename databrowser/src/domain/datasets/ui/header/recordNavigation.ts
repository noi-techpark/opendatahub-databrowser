// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { storeToRefs } from 'pinia';
import { computed } from 'vue';
import { useCatalogContextStore } from '../../../catalog/catalogContextStore';

/** Whether the record of the route brings its own sub-bar, as its viewer declares. */
export const useOwnRecordNavigation = () => {
  const { viewer, recordId } = storeToRefs(useCatalogContextStore());
  return computed(
    () => recordId.value != null && viewer.value?.ownsRecordNavigation === true
  );
};
