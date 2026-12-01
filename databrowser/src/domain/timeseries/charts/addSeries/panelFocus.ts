// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import {
  inject,
  onBeforeUnmount,
  provide,
  watch,
  type InjectionKey,
  type ShallowRef,
} from 'vue';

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

/**
 * Hands the focus to the panel when the element goes while it holds the
 * focus, as a button does that a list replaces once its request is done.
 * Its component may go, or only the element: then the ref is cleared before
 * the element leaves the page, and a synchronous watch sees it still focused.
 */
export const useFocusHandoff = (
  element: Readonly<ShallowRef<HTMLElement | null>>
) => {
  const focusPanel = usePanelFocus();
  const handOff = (leaving: HTMLElement | null) => {
    if (leaving != null && document.activeElement === leaving) focusPanel();
  };
  watch(
    element,
    (now, before) => {
      if (now == null) handOff(before);
    },
    { flush: 'sync' }
  );
  onBeforeUnmount(() => handOff(element.value));
};
