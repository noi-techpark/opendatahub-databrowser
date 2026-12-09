// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { defineStore } from 'pinia';
import { ref } from 'vue';
import type { RouteLocationRaw } from 'vue-router';
import { CatalogPage } from '../catalog/routeNames';
import { withoutTourKeys } from 'opendatahub-vue-design';
import { tourKeys } from '../address/appKeys';
import { ChartsPageName } from '../timeseries/chartsRoute';

export type SwitchView = 'map' | 'charts' | 'table';

// The last address of each view of the Map | Charts | Table switch, so
// switching back returns to the view as it was left. A tour's keys are not
// part of the view: a remembered address must not bring back a stale step
export const useViewSwitchStore = defineStore('viewSwitch', () => {
  const last = ref<Record<SwitchView, RouteLocationRaw>>({
    map: '/',
    charts: { name: ChartsPageName },
    table: { name: CatalogPage.PICK },
  });

  const remember = (view: SwitchView, fullPath: string) => {
    last.value[view] = withoutTourKeys(fullPath, tourKeys);
  };

  return { last, remember };
});
