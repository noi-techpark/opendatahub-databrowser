// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { useEventListener } from '@vueuse/core';
import { ref } from 'vue';

// Tailwind's `md`, where the home's rail turns into a sheet
export const narrowScreen = '(max-width: 767px)';

/**
 * Whether the screen is a phone's, read when called: the first render must
 * already be the phone's, or the map starts with the desktop's choices.
 */
export function useNarrowScreen() {
  const media = window.matchMedia(narrowScreen);
  const narrow = ref(media.matches);
  useEventListener(media, 'change', (event: MediaQueryListEvent) => {
    narrow.value = event.matches;
  });
  return narrow;
}
