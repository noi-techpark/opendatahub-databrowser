// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { mount } from '@vue/test-utils';
import { createI18n } from 'vue-i18n';
import { describe, expect, it, vi } from 'vitest';
import en from '@/locales/en.json';
import { Pagination } from '../../pagination/types';
import TableFooter from './TableFooter.vue';

const pagination: Pagination = {
  totalItems: 120,
  pageCount: 8,
  pageSize: 15,
  currentPage: 2,
  hasPrevious: true,
  hasNext: true,
  hasPagination: true,
};

const unknownTotal: Pagination = { ...pagination, totalItems: undefined };

const render = (props: Partial<InstanceType<typeof TableFooter>['$props']>) => {
  const navigation = { goToPage: vi.fn(), changePageSize: vi.fn() };
  const wrapper = mount(TableFooter, {
    props: { pagination, navigation, ...props },
    global: {
      plugins: [createI18n({ legacy: false, locale: 'en', messages: { en } })],
    },
  });
  return { wrapper, navigation };
};

const text = (wrapper: ReturnType<typeof render>['wrapper']) =>
  wrapper.text().replace(/\s+/g, ' ');

describe('TableFooter', () => {
  it('counts the records shown out of the larger of total and catalog count', () => {
    expect(text(render({ recordCount: 927 }).wrapper)).toContain(
      '16 - 30 out of 927 are shown'
    );
    expect(text(render({}).wrapper)).toContain('16 - 30 out of 120 are shown');
  });

  it('groups digits in the locale when asked', () => {
    const big = { ...pagination, totalItems: 26939 };
    expect(
      text(render({ pagination: big, groupDigits: true }).wrapper)
    ).toContain('16 - 30 out of 26,939');
  });

  it('prints bare digits by default', () => {
    const big = { ...pagination, totalItems: 26939 };
    expect(text(render({ pagination: big }).wrapper)).toContain(
      '16 - 30 out of 26939'
    );
  });

  it('pages with the paginator when the total is known', () => {
    const { wrapper } = render({});
    expect(
      wrapper.find('[data-test="dataset-table-paginator-next-page"]').exists()
    ).toBe(true);
    expect(wrapper.find('[data-test="dataset-table-next-page"]').exists()).toBe(
      false
    );
  });

  it('pages with Previous and Next page and counts nothing without a total', async () => {
    const { wrapper, navigation } = render({
      pagination: unknownTotal,
      recordCount: 927,
    });
    expect(text(wrapper)).not.toContain(en.datasets.listView.outOf);
    expect(wrapper.find('[data-test="dataset-table-range"]').text()).toBe(
      '16 - 30'
    );
    expect(
      wrapper.find('[data-test="dataset-table-paginator-next-page"]').exists()
    ).toBe(false);
    const next = wrapper.find('[data-test="dataset-table-next-page"]');
    expect(next.text()).toBe(en.datasets.listView.nextPage);
    await next.trigger('click');
    await wrapper
      .find('[data-test="dataset-table-previous-page"]')
      .trigger('click');
    expect(navigation.goToPage.mock.calls).toEqual([[3], [1]]);
  });

  it('keeps the page box and hides the total when any page can be asked for', () => {
    const { wrapper } = render({
      pagination: { ...unknownTotal, pageCount: Infinity },
      recordCount: 927,
    });
    expect(text(wrapper)).not.toContain(en.datasets.listView.outOf);
    expect(wrapper.find('[data-test="dataset-table-range"]').text()).toBe(
      '16 - 30'
    );
    expect(
      wrapper.find('[data-test="dataset-table-paginator-next-page"]').exists()
    ).toBe(true);
    expect(text(wrapper)).toContain(en.datasets.listView.ofUnknown);
  });

  it('cannot go past the last page without a total', () => {
    const { wrapper } = render({
      pagination: { ...unknownTotal, hasNext: false },
    });
    expect(
      wrapper
        .find('[data-test="dataset-table-next-page"]')
        .attributes('disabled')
    ).toBeDefined();
  });

  it('steps a keyset list back and forth and ends its range at the rows of the page', () => {
    const { wrapper } = render({ rowsOnPage: 7 });
    expect(text(wrapper)).toContain('16 - 22 out of 120 are shown');
    expect(
      wrapper.find('[data-test="dataset-table-paginator-next-page"]').exists()
    ).toBe(false);
    expect(wrapper.find('[data-test="dataset-table-next-page"]').exists()).toBe(
      true
    );
  });

  it('says a total is an estimate', () => {
    expect(text(render({ totalEstimated: true }).wrapper)).toContain(
      '16 - 30 out of about 120 are shown'
    );
  });
});
