// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { nextTick } from 'vue';

interface Focusable {
  focus: (options?: FocusOptions) => void;
}

/**
 * The entries of a level 1 list by key, so a step back puts the focus on the
 * one it came from. Says whether that entry is listed.
 */
export const useDrillItems = () => {
  const items = new Map<string, Focusable>();
  return {
    // For a function ref, called with null when the entry goes
    remember: (key: string, item: unknown) => {
      if (item == null) items.delete(key);
      else items.set(key, item as Focusable);
    },
    focus: async (key: string, options?: FocusOptions): Promise<boolean> => {
      await nextTick();
      const item = items.get(key);
      item?.focus(options);
      return item != null;
    },
  };
};
