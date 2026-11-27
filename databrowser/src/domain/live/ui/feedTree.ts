// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { InjectionKey } from 'vue';

/** The nodes of a Feed tree a person opened or closed, by path. */
export const openedNodes: InjectionKey<Map<string, boolean>> =
  Symbol('openedNodes');
