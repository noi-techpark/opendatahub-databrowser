// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { flushPromises, mount } from '@vue/test-utils';
import { createPinia } from 'pinia';
import { computed, defineComponent, h, ref } from 'vue';
import { createI18n } from 'vue-i18n';
import { createMemoryHistory, createRouter } from 'vue-router';
import { describe, expect, it, vi } from 'vitest';
import en from '@/locales/en.json';
import { useHeaderAlert } from '@/layouts/useHeaderAlert';
import TableContent from './TableContent.vue';
import { Column, RowAction } from './types';
import { RecordValues } from './load/types';

vi.mock('./sort/useTableSort', () => ({
  useTableSortForPropertyPath: (path: { value?: string }) => ({
    canSort: computed(() => path.value != null),
    isCurrentSortAsc: ref(false),
    isCurrentSortDesc: ref(false),
  }),
}));

vi.mock('./filter/tableFilterStore', () => ({
  useTableFilterStore: () => ({
    canFilter: (path: { value?: string }) => computed(() => path.value != null),
    isFilterActive: () => computed(() => false),
  }),
}));

const TextCell = defineComponent({
  props: { text: { type: String, default: '' } },
  setup: (props) => () => h('span', props.text),
});

const column = (title: string, path: string, flags = {}): Column => ({
  title,
  component: 'TextCell',
  objectMapping: { text: path },
  firstPropertyPath: path,
  ...flags,
});

const rows: RecordValues[] = [
  { recordId: '105', data: { scode: '105' }, values: [{ text: 'Laurin' }] },
  { recordId: '106', data: { scode: '106' }, values: [{ text: 'Walther' }] },
];

const render = async (
  props: Partial<InstanceType<typeof TableContent>['$props']> = {},
  slots = {},
  errorHandler?: (error: unknown) => void
) => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:pathMatch(.*)*', component: { render: () => null } }],
  });
  await router.push('/table');
  const wrapper = mount(TableContent, {
    props: {
      rows,
      cols: [column('Name', 'sname')],
      showDetail: true,
      ...props,
    },
    slots,
    global: {
      plugins: [
        router,
        createPinia(),
        createI18n({ legacy: false, locale: 'en', messages: { en } }),
      ],
      components: { TextCell },
      stubs: { teleport: true },
      config: errorHandler == null ? {} : { errorHandler },
    },
  });
  return { wrapper, router };
};

describe('TableContent', () => {
  it('highlights the row selected from outside, and none for null', async () => {
    const { wrapper } = await render({ selectedRecordId: '106' });
    const highlighted = () =>
      wrapper
        .findAll('tbody tr')
        .map((row) => row.classes().includes('bg-green-400/10'));
    expect(highlighted()).toEqual([false, true]);
    await wrapper.setProps({ selectedRecordId: null });
    expect(highlighted()).toEqual([false, false]);
  });

  it('emits the record of a row chosen by click or keyboard', async () => {
    const { wrapper } = await render({ selectedRecordId: null });
    const [first, second] = wrapper.findAll('tbody tr');
    await first.trigger('click');
    expect(second.attributes('tabindex')).toBe('0');
    await second.trigger('keydown', { key: 'Enter' });
    expect(wrapper.emitted('select')).toEqual([['105'], ['106']]);
  });

  it('keeps rows out of the tab order when it owns the selection', async () => {
    const { wrapper } = await render();
    expect(wrapper.find('tbody tr').attributes('tabindex')).toBeUndefined();
  });

  it('links every row to the location of its record', async () => {
    const { wrapper } = await render({
      recordLocation: (id) => `/records/${id}`,
    });
    expect(
      wrapper
        .findAll('[data-test="dataset-detail-link"]')
        .map((link) => link.attributes('href'))
    ).toEqual(['/records/105', '/records/106']);
  });

  it('offers no detail link without record locations, and still runs row actions', async () => {
    const run = vi.fn<RowAction['run']>(async () => '/charts');
    const { wrapper, router } = await render({
      rowActions: [{ labelKey: 'datasets.listView.colDetail', run }],
    });
    expect(wrapper.find('[data-test="dataset-detail-link"]').exists()).toBe(
      false
    );
    await wrapper
      .findAll('[data-test="dataset-edit-link"] button')[0]
      .trigger('click');
    await flushPromises();
    await wrapper.find('[data-test="row-action"]').trigger('click');
    await flushPromises();
    expect(run).toHaveBeenCalledWith(rows[0].data, {
      recordLocation: undefined,
    });
    expect(router.currentRoute.value.path).toBe('/charts');
  });

  it('opens a record on double click', async () => {
    const { wrapper, router } = await render({
      recordLocation: (id) => `/records/${id}`,
    });
    await wrapper.findAll('tbody tr')[1].trigger('dblclick');
    await flushPromises();
    expect(router.currentRoute.value.path).toBe('/records/106');
  });

  it('runs a row action and goes where it leads', async () => {
    const run = vi.fn<RowAction['run']>(async (row, { recordLocation }) => ({
      path: `${recordLocation!((row as { scode: string }).scode) as string}`,
      hash: '#measurements',
    }));
    const { wrapper, router } = await render({
      recordLocation: (id) => `/records/${id}`,
      rowActions: [{ labelKey: 'datasets.listView.colDetail', run }],
    });
    await wrapper
      .findAll('[data-test="dataset-edit-link"] button')[0]
      .trigger('click');
    await flushPromises();
    const action = wrapper.find('[data-test="row-action"]');
    expect(action.text()).toBe(en.datasets.listView.colDetail);
    await action.trigger('click');
    await flushPromises();
    expect(run).toHaveBeenCalledWith(rows[0].data, expect.anything());
    expect(router.currentRoute.value.fullPath).toBe(
      '/records/105#measurements'
    );
  });

  it('reports a row action that fails and hands the error to the page', async () => {
    const errors: unknown[] = [];
    const { wrapper, router } = await render(
      {
        recordLocation: (id) => `/records/${id}`,
        rowActions: [
          {
            labelKey: 'datasets.listView.colDetail',
            run: async () => {
              throw new Error('series not readable');
            },
          },
        ],
      },
      {},
      (error) => errors.push(error)
    );
    await wrapper
      .findAll('[data-test="dataset-edit-link"] button')[0]
      .trigger('click');
    await flushPromises();
    await wrapper.find('[data-test="row-action"]').trigger('click');
    await flushPromises();
    expect(useHeaderAlert().options.value).toEqual({
      title: `${en.datasets.listView.colDetail} failed`,
      content: 'series not readable',
    });
    expect(errors).toEqual([new Error('series not readable')]);
    expect(router.currentRoute.value.path).toBe('/table');
  });

  it('emits the fixed row actions with the row', async () => {
    const { wrapper } = await render({ showDuplicate: true });
    await wrapper
      .findAll('[data-test="dataset-edit-link"] button')[1]
      .trigger('click');
    await flushPromises();
    const duplicate = wrapper
      .findAll('[data-test="dataset-edit-link"] div')
      .find(
        (item) => item.text() === en.datasets.listView.viewLinks.duplicate.short
      )!;
    await duplicate.trigger('click');
    expect(wrapper.emitted('duplicate')).toEqual([[rows[1].data]]);
  });

  it('offers sorting and filtering only on the columns that allow them', async () => {
    const { wrapper } = await render({
      cols: [
        column('Name', 'sname'),
        column('Last 24 h', 'stype', { sortable: false, filterable: false }),
        column('Code', 'scode', { sortable: false }),
      ],
    });
    const headers = wrapper.findAll('thead th');
    expect(headers.map((th) => th.find('button').exists())).toEqual([
      true,
      false,
      true,
      false,
    ]);
  });

  it('renders the cells of the row-start slot and the rows of the row-after slot', async () => {
    const { wrapper } = await render(
      {},
      {
        'row-start': ({ row }: { row: RecordValues }) =>
          h('input', { type: 'checkbox', value: row.recordId }),
        'row-after': ({
          row,
          colspan,
        }: {
          row: RecordValues;
          colspan: number;
        }) =>
          h('tr', { class: 'leaf' }, [
            h('td', { colspan }, `leaves of ${row.recordId}`),
          ]),
      }
    );
    expect(wrapper.findAll('colgroup col')).toHaveLength(3);
    expect(wrapper.findAll('thead th')).toHaveLength(3);
    expect(wrapper.findAll('tbody tr').map((tr) => tr.classes('leaf'))).toEqual(
      [false, true, false, true]
    );
    expect(wrapper.find('tbody tr td input').attributes('value')).toBe('105');
    expect(wrapper.find('tr.leaf td').attributes('colspan')).toBe('3');
    expect(wrapper.find('tr.leaf').text()).toBe('leaves of 105');
  });
});
