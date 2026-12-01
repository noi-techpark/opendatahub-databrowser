// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import {
  QueryClient,
  VueQueryPlugin,
  type VueQueryPluginOptions,
} from '@tanstack/vue-query';
import { flushPromises, mount } from '@vue/test-utils';
import { defineComponent, h, ref } from 'vue';
import { createI18n } from 'vue-i18n';
import en from '@/locales/en.json';
import type { ChartPanel } from '../../../chartsUrlState';
import type { PlacedSeries, PlacementTarget } from '../../../placement';
import AddSeriesPanel from '../AddSeriesPanel.vue';
import { emptyAddSeries, type AddSeriesState } from '../addSeriesUrlState';

export const i18n = () =>
  createI18n({ legacy: false, locale: 'en', messages: { en } });

export const queryPlugin = (): [
  typeof VueQueryPlugin,
  VueQueryPluginOptions,
] => [
  VueQueryPlugin,
  {
    queryClient: new QueryClient({
      defaultOptions: { queries: { retry: false } },
    }),
  },
];

/**
 * The panel as the charts page holds it: its state is the address, written
 * back on every update, and Add is recorded.
 */
export const mountPanel = async (
  initial: Partial<AddSeriesState> = {},
  page: { panels?: ChartPanel[]; shown?: string[] } = {}
) => {
  const state = ref<AddSeriesState>({ ...emptyAddSeries(), ...initial });
  const added: [PlacedSeries[], PlacementTarget][] = [];
  const Harness = defineComponent({
    setup: () => () =>
      h(AddSeriesPanel, {
        state: state.value,
        panels: page.panels ?? [],
        shown: page.shown ?? [],
        unitOf: () => undefined,
        onUpdate: (next: AddSeriesState) => {
          state.value = next;
        },
        onAdd: (series: PlacedSeries[], target: PlacementTarget) => {
          added.push([series, target]);
        },
      }),
  });
  const wrapper = mount(Harness, {
    attachTo: document.body,
    global: { plugins: [i18n(), queryPlugin()] },
  });
  await flushPromises();
  return { wrapper, state, added };
};
