// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { computed, Ref } from 'vue';

// `fill` makes the tab as high as the bar that holds it
export const useTabClasses = (
  active: Ref<boolean | undefined> | undefined,
  fill?: Ref<boolean | undefined>
) =>
  computed(() => [
    'relative flex',
    fill?.value ? 'h-full' : 'h-10',
    'items-center border-none px-3 font-semibold uppercase md:px-6',
    {
      'border-b-2 border-b-green-500 ': active?.value,
      'text-gray-500': !active?.value,
      'link-underlined': active?.value,
    },
  ]);
