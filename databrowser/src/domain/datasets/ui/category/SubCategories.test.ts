// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
// SPDX-License-Identifier: AGPL-3.0-or-later

import { shallowMount } from '@vue/test-utils';
import { createPinia } from 'pinia';
import { describe, expect, it, vi } from 'vitest';
import SubCategories from './SubCategories.vue';
import SubCategoryItem from './SubCategoryItem.vue';

vi.mock('../../config/store/datasetBaseInfoStore', () => ({
  useDatasetBaseInfoStore: () => ({}),
}));
vi.mock('./usePropertyComputation', () => ({
  usePropertyComputation: () => ({
    computeProperties: (_data: unknown, properties: unknown) => properties,
  }),
}));

describe('reference record URLs', () => {
  it.each([[[]], [[{ url: '/supplied' }]]])(
    'preserves supplied URLs for an empty origin: %j',
    (urls) => {
      const referenceInfo = {
        url: '/about',
        origin: '',
        from: '',
        referenceDetailViewUrls: urls,
      };
      const wrapper = shallowMount(SubCategories, {
        props: {
          data: {},
          subCategories: [
            {
              name: 'test',
              properties: [
                { title: 'Reference', value: { value: '123' }, referenceInfo },
              ],
            },
          ] as never,
        },
        global: { plugins: [createPinia()] },
      });
      expect(
        wrapper.getComponent(SubCategoryItem).props('referenceInfo')
          ?.referenceDetailViewUrls
      ).toEqual(urls);
    }
  );
});
