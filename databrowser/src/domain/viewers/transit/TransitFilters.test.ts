// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createI18n } from 'vue-i18n';
import en from '@/locales/en.json';
import { recorded } from './__fixtures__/querifyHttp';
import type { Filter, GraphVersion, TypeDescriptor } from './api/types';
import { useToolBoxStore } from '../../datasets/ui/toolBox/toolBoxStore';
import { ToolBoxSectionKey } from '../../datasets/ui/toolBox/types';
import messages from './en.json';
import TransitFilters from './TransitFilters.vue';

const routes = recorded<GraphVersion>('graph').types.find(
  (type) => type.name === 'routes'
) as TypeDescriptor;

const render = (filters: Filter[], draft?: Filter) =>
  mount(TransitFilters, {
    props: { filters, type: routes, estimated: false, draft },
    global: {
      plugins: [
        createI18n({
          legacy: false,
          locale: 'en',
          messages: { en: { ...en, viewers: { transit: messages } } },
        }),
      ],
    },
  });

const draft: Filter = { column: 'route_id', operator: 'eq', value: '' };

const onScreen = (wide: boolean) =>
  vi.stubGlobal(
    'matchMedia',
    vi.fn((media: string) =>
      Object.assign(new EventTarget(), { matches: wide, media })
    )
  );

beforeEach(() => {
  setActivePinia(createPinia());
  useToolBoxStore().setToolBoxSectionKey(ToolBoxSectionKey.FILTERS);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('the Filters panel', () => {
  it('adds a filter as a draft, out of the address', async () => {
    const w = render([]);
    await w.find('[data-test="transit-filter-add"]').trigger('click');
    expect(w.emitted('update:draft')).toEqual([[draft]]);
    expect(w.emitted('update')).toBeUndefined();
  });

  it('adds no second draft while one is being written', () => {
    const w = render([], draft);
    expect(
      w.find('[data-test="transit-filter-add"]').attributes('disabled')
    ).toBeDefined();
  });

  it('applies a draft once it has a value, and keeps an empty one', async () => {
    const applied = {
      column: 'route_type',
      operator: 'eq' as const,
      value: '3',
    };
    const w = render([applied], draft);
    await w.find('form').trigger('submit');
    expect(w.emitted('update')).toEqual([[[applied]]]);
    expect(w.emitted('update:draft')).toBeUndefined();
    await w.setProps({ draft: { ...draft, value: '1-110-26a-1' } });
    await w.find('form').trigger('submit');
    expect(w.emitted('update')?.[1]).toEqual([
      [applied, { ...draft, value: '1-110-26a-1' }],
    ]);
    expect(w.emitted('update:draft')).toEqual([[undefined]]);
  });

  it('closes on Filter on a phone, where it covers the list', async () => {
    onScreen(false);
    const w = render([], { ...draft, value: '1-110-26a-1' });
    await w.find('form').trigger('submit');
    expect(useToolBoxStore().activeSectionKey).toBe(ToolBoxSectionKey.NONE);
  });

  it('stays open on Filter on a wide screen, beside the list', async () => {
    onScreen(true);
    const w = render([], { ...draft, value: '1-110-26a-1' });
    await w.find('form').trigger('submit');
    expect(useToolBoxStore().activeSectionKey).toBe(ToolBoxSectionKey.FILTERS);
  });
});
