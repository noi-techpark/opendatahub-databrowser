// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { inject, provide, type InjectionKey } from 'vue';

const panelFocusKey: InjectionKey<() => void> = Symbol('panel-focus');

/**
 * Where the focus goes when the element holding it leaves the panel, so it
 * never falls to the page, where Esc no longer reaches the panel.
 */
export const providePanelFocus = (focusPanel: () => void) =>
  provide(panelFocusKey, focusPanel);

/** Puts the focus back into the panel; does nothing outside one. */
export const usePanelFocus = (): (() => void) =>
  inject(panelFocusKey, () => undefined);
