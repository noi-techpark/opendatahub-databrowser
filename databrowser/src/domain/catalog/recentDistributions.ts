// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { useStorage } from '@vueuse/core';

// Picks the selector remembers, the latest first
export const RECENT_COUNT = 3;

const KEY = 'databrowser.recentDistributions';

/**
 * The distributions this browser opened last from the selector. They are a
 * convenience of one browser, kept in its storage; without storage there are
 * none.
 */
export const useRecentDistributions = () => {
  const ids = useStorage<string[]>(KEY, []);
  return {
    ids,
    remember: (id: string) => {
      ids.value = [id, ...ids.value.filter((known) => known !== id)].slice(
        0,
        RECENT_COUNT + 1
      );
    },
  };
};
