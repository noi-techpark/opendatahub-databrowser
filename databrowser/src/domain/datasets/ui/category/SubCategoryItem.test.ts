// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
// SPDX-License-Identifier: AGPL-3.0-or-later

import { mount } from '@vue/test-utils';
import { createPinia } from 'pinia';
import { createI18n } from 'vue-i18n';
import { describe, expect, it } from 'vitest';
import en from '@/locales/en.json';
import { router } from '@/routes';
import type { ReferenceInfo } from '../../config/types';
import SubCategoryItem from './SubCategoryItem.vue';
import { useGoToReferenceAttributeDialogStore } from '../common/dialogs/goToReferenceAttributeDialog/goToReferenceAttributeDialogStore';

const render = (url: string, label?: string) => {
  const pinia = createPinia();
  const referenceInfo: ReferenceInfo = {
    url,
    origin: '',
    from: 'source.field',
    label,
    referenceDetailViewUrls: [
      {
        url: `${window.location.origin}/catalog/distributions/example/records/123`,
        reference: '123',
      },
    ],
  };
  const wrapper = mount(SubCategoryItem, {
    props: { referenceInfo },
    global: {
      plugins: [
        pinia,
        router,
        createI18n({ legacy: false, locale: 'en', messages: { en } }),
      ],
    },
  });
  return { wrapper, store: useGoToReferenceAttributeDialogStore(pinia) };
};

describe('reference links', () => {
  it.each([
    '/catalog/distributions/example/records/123',
    '/dataset/detail/tourism/accommodation/123',
  ])('uses router links for app route %s', async (url) => {
    const { wrapper, store } = render(url, 'Target label');
    const links = wrapper.findAll('a');
    expect(wrapper.text()).toContain('This field references:');
    expect(wrapper.text()).not.toContain('source.field');
    expect(links[0].text()).toBe('Target label');
    expect(links[0].attributes('href')).toBe(url);
    expect(links[1].attributes('href')).toBe(
      '/catalog/distributions/example/records/123'
    );
    expect(links[1].text()).toContain('123');
    expect(wrapper.find('span.cursor-pointer').exists()).toBe(false);
    await links[1].trigger('click', { ctrlKey: true });
    expect(store.visible).toBe(false);
  });

  it('uses the external flow for a record that leaves the app', async () => {
    const { wrapper, store } = render('/about');
    await wrapper.setProps({
      referenceInfo: {
        url: '/about',
        origin: '',
        from: '',
        referenceDetailViewUrls: [{ url: '/unknown-route' }],
      },
    });
    await wrapper.get('span.cursor-pointer').trigger('click');
    expect(store.referenceUrl).toBe('/unknown-route');
  });

  it('falls back to the target path when no label is provided', () => {
    const url = '/catalog/distributions/example/records/123?foo=bar#details';
    const { wrapper } = render(url);
    expect(wrapper.get('a').text()).toBe(url);
    expect(wrapper.text()).not.toContain('source.field');
  });

  it.each([
    '/dataset-overview/x',
    '/v1/some-data',
    'https://example.org/data',
    '/unknown-route',
  ])('keeps the external flow for %s', async (url) => {
    const { wrapper, store } = render(url);
    expect(store.visible).toBe(false);
    expect(store.referenceUrl).toBe('');
    expect(wrapper.get('a').attributes('href')).toBe(url);
    expect(wrapper.text()).toContain(url);
    await wrapper.get('span.cursor-pointer').trigger('click');
    expect(store.visible).toBe(true);
    expect(store.referenceUrl).toBe(
      `${window.location.origin}/catalog/distributions/example/records/123`
    );
  });
});

describe('long values', () => {
  it('breaks a value without spaces at the width of the page instead of running past it', () => {
    const wrapper = mount(SubCategoryItem, {
      slots: { default: '0'.repeat(365) },
      global: {
        plugins: [
          createPinia(),
          router,
          createI18n({ legacy: false, locale: 'en', messages: { en } }),
        ],
      },
    });
    expect(wrapper.classes()).toContain('wrap-anywhere');
  });
});
