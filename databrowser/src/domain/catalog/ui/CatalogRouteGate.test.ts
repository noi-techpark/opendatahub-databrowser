// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { mount } from '@vue/test-utils';
import { AxiosError, AxiosHeaders } from 'axios';
import { ref } from 'vue';
import { createI18n } from 'vue-i18n';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import en from '@/locales/en.json';
import { UnsupportedDistributionError } from '../distributionRoute';
import CatalogRouteGate from './CatalogRouteGate.vue';

const state = vi.hoisted(() => ({
  distributionError: undefined as Error | undefined,
  targetError: undefined as Error | undefined,
}));

vi.mock('../catalogContextStore', () => ({
  useCatalogContextStore: () => ({
    distributionId: ref('parking-stations.history'),
    distributionError: ref(state.distributionError),
    targetError: ref(state.targetError),
  }),
}));

vi.mock('../../../layouts/AppLayout.vue', () => ({
  default: { template: '<div data-test="gate"><slot /></div>' },
}));

const notFound = () => {
  const error = new AxiosError('Not Found');
  error.response = {
    status: 404,
    statusText: 'Not Found',
    data: {},
    headers: {},
    config: { headers: new AxiosHeaders() },
  };
  return error;
};

const render = () =>
  mount(CatalogRouteGate, {
    slots: { default: '<div data-test="page" />' },
    global: {
      plugins: [createI18n({ legacy: false, locale: 'en', messages: { en } })],
      stubs: { InternalLink: { template: '<a><slot /></a>' } },
    },
  });

describe('CatalogRouteGate', () => {
  beforeEach(() => {
    state.distributionError = undefined;
    state.targetError = undefined;
  });

  it('renders the page of a distribution it can show', () => {
    const wrapper = render();
    expect(wrapper.find('[data-test="page"]').exists()).toBe(true);
    expect(wrapper.find('[data-test="gate"]').exists()).toBe(false);
  });

  it('says when the catalog has no such distribution', () => {
    state.distributionError = notFound();
    const wrapper = render();
    expect(wrapper.find('[data-test="page"]').exists()).toBe(false);
    expect(wrapper.text()).toContain(
      'The catalog has no distribution parking-stations.history'
    );
    expect(wrapper.find('[data-test="open-in-catalog"]').exists()).toBe(false);
  });

  it('says when the databrowser does not show the standard', () => {
    state.targetError = new UnsupportedDistributionError({
      kind: 'unsupported-standard',
      standard: 'gtfs',
    });
    const wrapper = render();
    expect(wrapper.text()).toContain(
      'The databrowser does not show gtfs distributions'
    );
    expect(wrapper.find('[data-test="open-in-catalog"]').exists()).toBe(true);
  });

  it('says when the databrowser does not show the nature yet', () => {
    state.targetError = new UnsupportedDistributionError({
      kind: 'unsupported-nature',
      standard: 'opendatahub-timeseries',
      nature: 'archive',
    });
    const wrapper = render();
    expect(wrapper.text()).toContain(
      'The databrowser does not show archive opendatahub-timeseries distributions yet'
    );
    expect(wrapper.find('[data-test="open-in-catalog"]').exists()).toBe(true);
  });
});
