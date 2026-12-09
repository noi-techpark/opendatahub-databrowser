// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { createPinia } from 'pinia';
import { expect, it } from 'vitest';
import { useToolBoxStore } from './toolBoxStore';
import { ToolBoxSectionKey } from './types';

it('starts every pinia with its own tool box state', () => {
  const first = useToolBoxStore(createPinia());
  first.setToolBoxSectionKey(ToolBoxSectionKey.FILTERS);
  first.settings.showDeprecated = true;

  const second = useToolBoxStore(createPinia());
  expect(second.activeSectionKey).toBe(ToolBoxSectionKey.NONE);
  expect(second.settings.showDeprecated).toBe(false);
});
