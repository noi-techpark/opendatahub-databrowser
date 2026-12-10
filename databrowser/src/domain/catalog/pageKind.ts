// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { RouteLocationNormalized } from 'vue-router';
import type { Capabilities, Viewer } from './viewerContract';

/**
 * What a dataset route shows: the list of a dataset, or one record of it
 * (detail, edit, raw, new). Each route of the routing table declares it in
 * `meta.page`.
 */
export type PageKind = 'list' | 'record';

declare module 'vue-router' {
  interface RouteMeta {
    page?: PageKind;
  }
}

export const pageKindOf = (
  route: Pick<RouteLocationNormalized, 'meta'>
): PageKind | undefined => route.meta.page;

/**
 * The header controls of a viewer on a page. Only a list page has the
 * viewer's `capabilities` as they are; a page whose kind is not declared as
 * a list takes the record overrides too, so a control offered only on lists
 * is never offered on a page that is not one.
 */
export const pageCapabilities = (
  viewer: Pick<Viewer, 'capabilities' | 'recordCapabilities'>,
  page: PageKind | undefined
): Capabilities =>
  page === 'list'
    ? viewer.capabilities
    : { ...viewer.capabilities, ...viewer.recordCapabilities };
