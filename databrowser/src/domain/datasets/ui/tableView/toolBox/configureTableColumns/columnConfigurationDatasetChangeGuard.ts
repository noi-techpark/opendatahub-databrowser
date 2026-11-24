// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { Ref } from 'vue';
import {
  NavigationGuard,
  RouteLocationNormalized,
  RouteLocationNormalizedLoaded,
} from 'vue-router';
import { computeRouteViewSettingsKey } from '../../../../location/routeViewKey';

export const useColumnConfigurationDatasetChangeGuard = (
  mode: Ref<'tableColumns' | 'columnSettings'>
) => {
  const datasetChangeGuard: NavigationGuard = async (
    to: RouteLocationNormalized,
    from: RouteLocationNormalizedLoaded
  ) => {
    // If we stay in the same dataset's table view, just navigate
    // Otherwise, switch back to tableColumns mode, showing the list of columns
    if (computeRouteViewSettingsKey(to) !== computeRouteViewSettingsKey(from)) {
      mode.value = 'tableColumns';
    }
  };

  return {
    datasetChangeGuard,
  };
};
