// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { storeToRefs } from 'pinia';
import { computed, defineAsyncComponent } from 'vue';
import { useCatalogContextStore } from '../../catalog/catalogContextStore';
import { Viewer } from '../../catalog/viewerContract';

/**
 * The body the viewer of the current distribution renders on a page, with
 * the props the viewer declares; one async component per viewer so a route
 * change within it keeps the body.
 */
export const useViewerBody = (page: keyof Viewer['body']) => {
  const { viewer } = storeToRefs(useCatalogContextStore());
  return {
    body: computed(() => {
      const load = viewer.value?.body[page];
      return load == null ? undefined : defineAsyncComponent(load);
    }),
    props: computed(() => viewer.value?.props ?? {}),
  };
};
