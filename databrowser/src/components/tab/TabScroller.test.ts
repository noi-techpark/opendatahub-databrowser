// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, expect, it, vi } from 'vitest';
import TabScroller from './TabScroller.vue';

// happy-dom has no layout: the bar shows 300 px of 900 px of tabs
const sized = (scrollLeft: number) => {
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(300);
  vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(900);
  vi.spyOn(HTMLElement.prototype, 'scrollLeft', 'get').mockReturnValue(
    scrollLeft
  );
};

const mountBar = async () => {
  const wrapper = mount(TabScroller, {
    props: { startLabel: 'Previous', endLabel: 'Next' },
    slots: { default: '<a href="#a">A</a>' },
    attachTo: document.body,
  });
  await flushPromises();
  return wrapper;
};

afterEach(() => {
  vi.restoreAllMocks();
});

it('offers only the button toward the tabs that are out of view', async () => {
  sized(0);
  const wrapper = await mountBar();
  expect(wrapper.find('[data-test=tab-scroll-start]').exists()).toBe(false);
  expect(
    wrapper.get('[data-test=tab-scroll-end]').attributes('aria-label')
  ).toBe('Next');
});

it('offers both buttons in the middle of the row', async () => {
  sized(300);
  const wrapper = await mountBar();
  expect(wrapper.find('[data-test=tab-scroll-start]').exists()).toBe(true);
  expect(wrapper.find('[data-test=tab-scroll-end]').exists()).toBe(true);
});

it('offers no button when the tabs fit', async () => {
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(900);
  vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(900);
  const wrapper = await mountBar();
  expect(wrapper.findAll('button')).toHaveLength(0);
});

it('scrolls most of a page toward the end', async () => {
  sized(0);
  const wrapper = await mountBar();
  const scrollBy = vi.fn();
  wrapper.get<HTMLElement>('.overflow-x-auto').element.scrollBy = scrollBy;
  await wrapper.get('[data-test=tab-scroll-end]').trigger('click');
  expect(scrollBy).toHaveBeenCalledWith({ left: 240, behavior: 'smooth' });
});
