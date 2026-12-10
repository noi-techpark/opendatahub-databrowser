// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { breakpointsTailwind, useBreakpoints } from '@vueuse/core';
import { useToolBoxStore } from './toolBoxStore';
import { ToolBoxSectionKey } from './types';

/**
 * On a phone the open tool box covers the whole view; on a wider screen it
 * sits beside it. `closeOnPhone` closes it only where it covers the view.
 */
export const useCloseOnPhone = () => {
  const toolBoxStore = useToolBoxStore();
  const wide = useBreakpoints(breakpointsTailwind).greater('md');
  const closeOnPhone = () => {
    if (!wide.value) toolBoxStore.setToolBoxSectionKey(ToolBoxSectionKey.NONE);
  };
  return { wide, closeOnPhone };
};
