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
import {
  useAddSeriesSession,
  type AddSeriesSession,
} from '../addSeriesSession';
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
 * back a tick after every update as the router does, its session outlives
 * it, and Add and Close are recorded.
 */
export const mountPanel = async (
  initial: Partial<AddSeriesState> = {},
  page: {
    panels?: ChartPanel[];
    shown?: string[];
    session?: AddSeriesSession;
    opener?: HTMLElement;
  } = {}
) => {
  const state = ref<AddSeriesState>({ ...emptyAddSeries(), ...initial });
  const session = page.session ?? useAddSeriesSession();
  const added: [PlacedSeries[], PlacementTarget][] = [];
  let closed = 0;
  const Harness = defineComponent({
    setup: () => () =>
      h(AddSeriesPanel, {
        state: state.value,
        panels: page.panels ?? [],
        shown: page.shown ?? [],
        unitOf: () => undefined,
        session,
        opener: page.opener,
        onUpdate: (next: AddSeriesState) => {
          void Promise.resolve().then(() => {
            state.value = next;
          });
        },
        onClose: () => {
          closed += 1;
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
  return { wrapper, state, added, session, closed: () => closed };
};
