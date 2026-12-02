// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { mount } from '@vue/test-utils';
import { expect, it } from 'vitest';
import { createI18n } from 'vue-i18n';
import en from '@/locales/en.json';
import type { DatasetMatch, DistributionOption } from '../datasetOptions';
import type { DistributionSummary } from '../types';
import DatasetChoiceCard from './DatasetChoiceCard.vue';

const option = (
  id: string,
  provider: string,
  nature = 'static',
  standard = 'opendatahub-timeseries'
): DistributionOption => ({
  id,
  title: `${id} title`,
  nature,
  deprecated: false,
  tools: [],
  summary: {
    id,
    standard: { name: standard },
    providers: [{ name: provider, closed: false }],
  } as DistributionSummary,
});

const match = (distributions: DistributionOption[]): DatasetMatch => ({
  dataset: {
    id: 'parking',
    title: 'Parking stations',
    categories: ['mobility'],
    distributions,
    openable: distributions,
  },
  distributions,
  matched: new Set(),
});

const eight = match(
  ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((p) =>
    option(`parking.${p}`, `Provider ${p.toUpperCase()}`)
  )
);

const mountCard = (props: { match: DatasetMatch; staged?: string }) =>
  mount(DatasetChoiceCard, {
    props: { words: [], ...props },
    global: {
      plugins: [createI18n({ legacy: false, locale: 'en', messages: { en } })],
    },
  });

const rows = (card: ReturnType<typeof mountCard>) =>
  card
    .findAll('[data-test^="choose-distribution-"]')
    .map((row) =>
      row.attributes('data-test')!.replace('choose-distribution-', '')
    );

it('names the count of its distributions and their natures under the title', () => {
  const card = mountCard({
    match: match([option('p.a', 'A'), option('p.b', 'B', 'realtime')]),
  });
  expect(card.get('h2').text()).toBe('Parking stations');
  expect(card.get('[data-test="choose-card-count"]').text()).toBe(
    '2 distributions · Static · Realtime'
  );
});

it('shows five rows and the rest behind "+N more", which expands in place', async () => {
  const card = mountCard({ match: eight });
  expect(rows(card)).toHaveLength(5);
  const more = card.get('[data-test="choose-card-more"]');
  expect(more.text()).toBe('+3 more');
  expect(more.attributes('aria-expanded')).toBe('false');
  await more.trigger('click');
  expect(rows(card)).toHaveLength(8);
  expect(more.text()).toBe('Show fewer');
  await more.trigger('click');
  expect(rows(card)).toHaveLength(5);
});

it('never folds the staged row away, and marks it and its card', () => {
  const card = mountCard({ match: eight, staged: 'parking.g' });
  expect(rows(card)).toEqual([
    'parking.a',
    'parking.b',
    'parking.c',
    'parking.d',
    'parking.e',
    'parking.g',
  ]);
  expect(card.get('[data-test="choose-card-more"]').text()).toBe('+2 more');
  const staged = card.get('[data-test="choose-distribution-parking.g"]');
  expect(staged.attributes('aria-pressed')).toBe('true');
  expect(staged.classes()).toContain('bg-ink');
  expect(card.classes()).toContain('border-ink');
  expect(mountCard({ match: eight }).classes()).not.toContain('border-ink');
});

it('has no "+N more" when every row fits', () => {
  const card = mountCard({ match: match([option('p.a', 'A')]) });
  expect(card.find('[data-test="choose-card-more"]').exists()).toBe(false);
});

it('names a row by its providers, its nature apart, and adds the format only where two would read the same', () => {
  const card = mountCard({
    match: match([
      option('p.static', 'STA'),
      option('p.realtime', 'STA', 'realtime'),
      option('p.gtfs', 'SASA', 'static', 'gtfs'),
      option('p.netex', 'SASA', 'static', 'netex'),
    ]),
  });
  const text = (id: string) =>
    card.get(`[data-test="choose-distribution-${id}"]`).text();
  expect(text('p.static')).toBe('STA, Static');
  expect(text('p.realtime')).toBe('STA, Realtime');
  expect(text('p.gtfs')).toBe('SASA · GTFS, Static');
  expect(text('p.netex')).toBe('SASA · NeTEx, Static');
});

it('stages a row on a press, unstages it on a second, and opens it on a double press', async () => {
  const card = mountCard({ match: eight });
  await card
    .get('[data-test="choose-distribution-parking.a"]')
    .trigger('click');
  expect(card.emitted('stage')).toEqual([['parking.a']]);
  await card.setProps({ staged: 'parking.a' });
  await card
    .get('[data-test="choose-distribution-parking.a"]')
    .trigger('click');
  expect(card.emitted('stage')?.[1]).toEqual([undefined]);
  await card
    .get('[data-test="choose-distribution-parking.b"]')
    .trigger('dblclick');
  expect(card.emitted('open')).toEqual([['parking.b']]);
});
