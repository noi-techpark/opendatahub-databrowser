// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Component } from 'vue';
import type { Viewer } from '../catalog/viewerContract';

// A body as an SFC exports it, whose instance names its props
type Body = Component & (abstract new (...args: never) => { $props: object });

type PropsOf<B extends Body> = InstanceType<B>['$props'];

/**
 * A viewer whose `props` are what its list and record bodies take: a prop
 * a body does not declare, a required one missing or a value of another type
 * fails the type check here, so the shell binds props the bodies accept.
 */
export const defineViewer = <L extends Body, R extends Body = L>(
  viewer: Omit<Viewer, 'body' | 'props'> & {
    body: { list: () => Promise<L>; record?: () => Promise<R> };
    props: PropsOf<L> & PropsOf<R>;
  }
): Viewer => viewer;
