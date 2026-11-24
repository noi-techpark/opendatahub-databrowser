// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { until } from '@vueuse/core';
import { ref, Ref } from 'vue';
import {
  NavigationGuard,
  RouteLocationNormalized,
  RouteLocationNormalizedLoaded,
} from 'vue-router';
import { CatalogPage } from '../../../../../catalog/routeNames';
import { DatasetPage } from '../../../../../../routes';
import { UserSettingsGuard } from '../../../../../user/types';
import { computeRouteViewSettingsKey } from '../../../../location/routeViewKey';

export const useColumnConfigurationNavigationGuard = (
  viewSettingsKey: Ref<string | undefined>,
  isSaveSuccess: Ref<boolean>,
  hasUnsavedChanges: Ref<boolean>,
  emit: (event: 'saveChanges' | 'discardChanges') => void
) => {
  const leaveSectionDialogResult = ref<'save' | 'discard' | 'cancel'>();
  const leaveSectionDialogVisible = ref(false);

  // Handle the dialog logic
  const handleDialog = async () => {
    // Reset result variable and show dialog
    leaveSectionDialogResult.value = undefined;
    leaveSectionDialogVisible.value = true;

    // Wait until the dialog returns a result
    await until(leaveSectionDialogResult).not.toBeUndefined();

    // Hide dialog
    leaveSectionDialogVisible.value = false;

    // On cancel do nothing
    if (leaveSectionDialogResult.value === 'cancel') {
      return false;
    }

    // On discard just continue navigate
    if (leaveSectionDialogResult.value === 'discard') {
      emit('discardChanges');
      return true;
    }

    // On save do data save and then continue navigation
    if (leaveSectionDialogResult.value === 'save') {
      emit('saveChanges');
      await until(isSaveSuccess).toBe(true);
      return true;
    }

    throw new Error(
      'Could not determine leave-section dialog result - this should not happen and is a bug. Please contact help@opendatahub.com'
    );
  };

  // Guard for a change of the view choice of the current dataset
  const viewChoiceGuard: UserSettingsGuard = async (next, previous) => {
    // If there are no changes, just navigate
    if (!hasUnsavedChanges.value) {
      return true;
    }

    // If the view choice is not changing, just navigate
    const key = viewSettingsKey.value;
    if (key == null || next.views.active[key] === previous.views.active[key]) {
      return true;
    }

    return handleDialog();
  };

  // Guard for route changes
  const routeGuard: NavigationGuard = async (
    to: RouteLocationNormalized,
    from: RouteLocationNormalizedLoaded
  ) => {
    // If there are no changes, just navigate
    if (!hasUnsavedChanges.value) {
      return true;
    }

    // Check if we are navigating to the table view of a dataset
    const isToTableView =
      to.name === DatasetPage.TABLE || to.name === CatalogPage.TABLE;

    // If we stay in the same dataset's table view, just navigate
    if (
      isToTableView &&
      computeRouteViewSettingsKey(to) === computeRouteViewSettingsKey(from)
    ) {
      return true;
    }

    return handleDialog();
  };

  return {
    leaveSectionDialogResult,
    leaveSectionDialogVisible,
    viewChoiceGuard,
    routeGuard,
  };
};
