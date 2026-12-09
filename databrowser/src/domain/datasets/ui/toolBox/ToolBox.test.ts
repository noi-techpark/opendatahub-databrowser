// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { h } from 'vue';
import ToolBox from './ToolBox.vue';
import ToolBoxSection from './ToolBoxSection.vue';
import { useToolBoxStore } from './toolBoxStore';
import { ToolBoxSectionKey } from './types';

const onScreen = (wide: boolean) =>
  vi.stubGlobal(
    'matchMedia',
    vi.fn((media: string) =>
      Object.assign(new EventTarget(), { matches: wide, media })
    )
  );

const render = () =>
  mount(ToolBox, {
    slots: {
      default: () =>
        h(
          ToolBoxSection,
          { sectionKey: ToolBoxSectionKey.FILTERS, title: 'Filters' },
          () => h('p', { 'data-test': 'filters-content' }, 'content')
        ),
    },
  });

const hiddenAncestor = (el: Element) => el.closest('.hidden') != null;

beforeEach(() => {
  setActivePinia(createPinia());
  useToolBoxStore().setToolBoxSectionKey(ToolBoxSectionKey.FILTERS);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('the tool box', () => {
  it('shows a section already open when it mounts on a phone, with its close control', () => {
    onScreen(false);
    const w = render();
    const content = w.find('[data-test="filters-content"]');
    const close = w.find('[data-test="mobile-close-toolBox"]');
    expect(content.exists() && hiddenAncestor(content.element)).toBe(false);
    expect(close.exists() && hiddenAncestor(close.element)).toBe(false);
  });

  it('closes its section when its view goes away on a phone', () => {
    onScreen(false);
    render().unmount();
    expect(useToolBoxStore().activeSectionKey).toBe(ToolBoxSectionKey.NONE);
  });

  it('keeps its section open for the next view on a wide screen', () => {
    onScreen(true);
    render().unmount();
    expect(useToolBoxStore().activeSectionKey).toBe(ToolBoxSectionKey.FILTERS);
  });
});
