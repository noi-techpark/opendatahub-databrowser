// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
// SPDX-License-Identifier: AGPL-3.0-or-later

import { afterEach, expect, it, vi } from 'vitest';
import { closePage, openPage, settle } from './__fixtures__/catalogPages';
import { http } from './__fixtures__/recordedHttp';

vi.mock('@/components/dialog/DialogCustom.vue', () => ({
  default: {
    props: ['isOpen'],
    template:
      '<div v-if="isOpen" role="dialog"><slot name="title" /><slot name="description" /></div>',
  },
}));

vi.mock('axios', async (importOriginal) => {
  const actual = await importOriginal<typeof import('axios')>();
  const { recordedAdapter } = await import('./__fixtures__/recordedHttp');
  actual.default.defaults.adapter = recordedAdapter(actual.AxiosError);
  return actual;
});
vi.mock('@/domain/auth/keycloak', () => ({
  keycloak: { createAccountUrl: () => '' },
}));
vi.mock('swagger-client', () => ({
  default: async () => ({ spec: { openapi: '3.0.1', paths: {} } }),
}));
vi.mock('@/domain/datasets/ui/common/MainAndSubCategories.vue', async () => {
  const { defineComponent, h } = await import('vue');
  const { default: SubCategoryItem } =
    await import('@/domain/datasets/ui/category/SubCategoryItem.vue');
  return {
    default: defineComponent({
      render: () =>
        h(SubCategoryItem, {
          referenceInfo: {
            origin: 'Municipality',
            url: 'https://example.org/api',
            referenceDetailViewUrls: [{ url: 'https://example.org/detail' }],
          },
        }),
    }),
  };
});

afterEach(() => closePage());

it('opens the reference dialog on a content record', async () => {
  http.reset();
  const wrapper = await openPage(
    '/catalog/distributions/accommodation.accommodations/records/0D502BB9-5856-4D77-8C13-D2533602B2E7'
  );
  await settle((w) => w.find('span.cursor-pointer').exists());
  await wrapper.get('span.cursor-pointer').trigger('click');
  await vi.waitFor(() => {
    expect(document.body.textContent).toContain(
      'You’re about to leave this dataset'
    );
  });
});
