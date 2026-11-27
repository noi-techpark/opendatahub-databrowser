// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { mount } from '@vue/test-utils';
import { createPinia } from 'pinia';
import { describe, expect, it, vi } from 'vitest';
import { computed, defineComponent, h, type Component } from 'vue';
import FilterPopoverContent from './filter/FilterPopoverContent.vue';
import SortPopoverContent from './sort/SortPopoverContent.vue';
import {
  provideTableQueryBinding,
  type TableQueryBinding,
} from './tableQueryBinding';

// The dataset stores of the configured tables, as the fallback sees them
const store = vi.hoisted(() => ({
  addFilter: vi.fn(),
  removeFilterByPropertyPath: vi.fn(),
  isFilterActive: vi.fn(),
  canFilter: vi.fn(),
}));

vi.mock('./filter/tableFilterStore', () => ({
  useTableFilterStore: () => store,
}));

// A body that owns its query: sorted by name descending, filtered by name
const bodyBinding = (): TableQueryBinding => ({
  sortFor: (path) => ({
    canSort: computed(() => true),
    isCurrentSortAsc: computed(() => false),
    isCurrentSortDesc: computed(() => path.value === 'name'),
    setSort: vi.fn(),
  }),
  canFilter: () => computed(() => true),
  isFilterActive: (path) => computed(() => path.value === 'name'),
  addFilter: vi.fn(),
  removeFilter: vi.fn(),
});

const mountBound = (
  component: Component,
  props: Record<string, unknown>,
  binding: TableQueryBinding
) =>
  mount(
    defineComponent({
      setup() {
        provideTableQueryBinding(binding);
        return () => h(component, props);
      },
    }),
    { global: { plugins: [createPinia()] } }
  );

describe('a table query binding', () => {
  it('drives the sort popover of a column', async () => {
    const binding = bodyBinding();
    const sort = binding.sortFor;
    const setSort = vi.fn();
    binding.sortFor = (path) => ({ ...sort(path), setSort });
    const wrapper = mountBound(
      SortPopoverContent,
      { propertyPath: 'name' },
      binding
    );
    const [ascending, descending] = wrapper.findAll('button');
    expect(descending.text()).toContain('Descending');
    await descending.trigger('click');
    await ascending.trigger('click');
    expect(setSort.mock.calls).toEqual([['none'], ['asc']]);
  });

  it('drives the filter popover of a column', async () => {
    const binding = bodyBinding();
    const wrapper = mountBound(
      FilterPopoverContent,
      { title: 'Name', propertyPath: 'name' },
      binding
    );
    const [add, reset] = wrapper.findAll('button');
    await add.trigger('click');
    await reset.trigger('click');
    expect(binding.addFilter).toHaveBeenCalledWith('Name', 'name');
    expect(binding.removeFilter).toHaveBeenCalledWith('name');
  });

  it('falls back to the dataset stores when no body provides one', async () => {
    store.isFilterActive.mockReturnValue(computed(() => true));
    const wrapper = mount(FilterPopoverContent, {
      props: { title: 'Name', propertyPath: 'name' },
      global: { plugins: [createPinia()] },
    });
    const [add, reset] = wrapper.findAll('button');
    await add.trigger('click');
    await reset.trigger('click');
    expect(store.addFilter).toHaveBeenCalledWith('Name', 'name');
    expect(store.removeFilterByPropertyPath).toHaveBeenCalledWith('name');
  });
});
