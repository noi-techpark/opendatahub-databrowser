// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import BrowseFiltersBox from './BrowseFiltersBox.vue';
import { emptyAddSeries, type BrowseFilters } from './addSeriesUrlState';
import { seriesSourcesOf } from './seriesSources';
import { i18n } from './__fixtures__/mountPanel';
import { summary } from './__fixtures__/summaries';

const sources = seriesSourcesOf(
  [
    summary('parking.sbb.timeseries', 'ParkingStation', 'sorigin.eq.SBB', {
      providers: ['Swiss Federal Railways (SBB)'],
    }),
    summary('parking.a22.timeseries', 'ParkingStation', 'sorigin.eq.A22', {
      providers: ['A22'],
    }),
    summary('air.a22.timeseries', 'EnvironmentStation', 'sorigin.eq.A22', {
      providers: ['A22'],
    }),
  ],
  'en'
);

let wrapper: ReturnType<typeof mountBox>;

const mountBox = (patch: Partial<BrowseFilters> = {}) =>
  mount(BrowseFiltersBox, {
    attachTo: document.body,
    props: { filters: { ...emptyAddSeries().filters, ...patch }, sources },
    global: { plugins: [i18n()] },
  });

afterEach(() => wrapper.unmount());

const updates = () =>
  (wrapper.emitted('update') ?? []).map(([f]) => f as BrowseFilters);

describe('BrowseFiltersBox', () => {
  it('keeps the filters behind a disclosure that counts the ones set', async () => {
    wrapper = mountBox({
      freshOnly: true,
      catalogDatasets: ['air.a22.timeseries'],
    });
    const toggle = wrapper.get('[data-test="filters-toggle"]');
    expect(toggle.attributes('aria-expanded')).toBe('false');
    expect(toggle.text()).toContain('Filters 1');
    await toggle.trigger('click');
    expect(toggle.attributes('aria-expanded')).toBe('true');
  });

  it('shows Fresh only as a choice for inside a station or timeseries, never as a chip of the list', async () => {
    wrapper = mountBox({ freshOnly: true });
    expect(wrapper.find('[data-test="filter-chip"]').exists()).toBe(false);
    expect(wrapper.get('[data-test="filters-toggle"]').text()).toBe('Filters');
    expect(wrapper.get('[data-test="fresh-filter"]').text()).toContain(
      'applies inside a station or timeseries'
    );
  });

  it('shows a chip per filter set, each removing only itself', async () => {
    wrapper = mountBox({
      stype: 'ParkingStation',
      catalogDatasets: ['parking.sbb.timeseries'],
      showInactive: true,
    });
    const chips = wrapper.findAll('[data-test="filter-chip"]');
    expect(chips.map((c) => c.text())).toEqual([
      'Station type: ParkingStation',
      'Dataset: parking.sbb.timeseries title',
      'Including not active stations',
    ]);
    await chips[1].get('button').trigger('click');
    expect(updates()).toEqual([
      {
        stype: 'ParkingStation',
        catalogDatasets: [],
        freshOnly: false,
        showInactive: true,
      },
    ]);
  });

  it('searches the datasets, grouped by station type, and chooses several', async () => {
    wrapper = mountBox({ catalogDatasets: ['air.a22.timeseries'] });
    await wrapper.get('[data-test="filters-toggle"]').trigger('click');
    await wrapper.get('[data-test="catalog-dataset-filter"]').trigger('click');
    const options = () =>
      wrapper.get('[data-test="catalog-dataset-filter-options"]');
    expect(
      options()
        .findAll('legend')
        .map((l) => l.text())
    ).toEqual(['EnvironmentStation', 'ParkingStation']);
    await options().get('input[type="search"]').setValue('sbb');
    expect(
      options()
        .findAll('legend')
        .map((l) => l.text())
    ).toEqual(['ParkingStation']);
    await options()
      .get('[data-test="catalog-dataset-option-parking.sbb.timeseries"]')
      .setValue(true);
    expect(updates().at(-1)?.catalogDatasets).toEqual([
      'air.a22.timeseries',
      'parking.sbb.timeseries',
    ]);
  });

  it('offers only the datasets of the chosen station type', async () => {
    wrapper = mountBox({ stype: 'EnvironmentStation' });
    await wrapper.get('[data-test="filters-toggle"]').trigger('click');
    await wrapper.get('[data-test="catalog-dataset-filter"]').trigger('click');
    expect(
      wrapper
        .findAll('[data-test^="catalog-dataset-option-"]')
        .map((o) => o.attributes('data-test'))
    ).toEqual(['catalog-dataset-option-air.a22.timeseries']);
  });

  it('closes the dataset list on Escape without closing the panel', async () => {
    wrapper = mountBox();
    await wrapper.get('[data-test="filters-toggle"]').trigger('click');
    await wrapper.get('[data-test="catalog-dataset-filter"]').trigger('click');
    const escape = new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
    });
    let reachedPanel = false;
    document.body.addEventListener('keydown', () => (reachedPanel = true), {
      once: true,
    });
    wrapper
      .get('[data-test="catalog-dataset-filter-options"]')
      .element.dispatchEvent(escape);
    await wrapper.vm.$nextTick();
    expect(
      wrapper.find('[data-test="catalog-dataset-filter-options"]').exists()
    ).toBe(false);
    expect(reachedPanel).toBe(false);
    expect(document.activeElement).toBe(
      wrapper.get('[data-test="catalog-dataset-filter"]').element
    );
  });

  it('hands the focus back to its button on Done', async () => {
    wrapper = mountBox();
    await wrapper.get('[data-test="filters-toggle"]').trigger('click');
    await wrapper.get('[data-test="catalog-dataset-filter"]').trigger('click');
    await wrapper.vm.$nextTick();
    expect(document.activeElement).toBe(
      wrapper.get('input[type="search"]').element
    );
    await wrapper
      .get('[data-test="catalog-dataset-filter-done"]')
      .trigger('click');
    expect(document.activeElement).toBe(
      wrapper.get('[data-test="catalog-dataset-filter"]').element
    );
  });
});
