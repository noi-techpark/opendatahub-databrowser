// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { mount } from '@vue/test-utils';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createI18n } from 'vue-i18n';
import { createMemoryHistory, createRouter } from 'vue-router';
import en from '@/locales/en.json';
import { FeedError } from '../liveFeed';
import type { LiveStatus } from '../livePoller';
import LiveBar from './LiveBar.vue';

const now = 1_000_000;

const small = { bytes: 40_000, large: false };

const large = { bytes: 4_200_000, large: true };

const ok: LiveStatus = {
  state: 'ok',
  count: 3,
  updatedAt: now - 5000,
  size: small,
};

const mountBar = (props: Partial<InstanceType<typeof LiveBar>['$props']>) =>
  mount(LiveBar, {
    props: {
      tabs: [{ id: 'view', label: 'Vehicles', to: '/' }],
      active: 'view',
      status: ok,
      reading: false,
      updatedAt: now - 5000,
      nextAt: now + 15_000,
      size: small,
      choice: 'live',
      paused: false,
      summary: '3 vehicles',
      ...props,
    },
    global: {
      plugins: [
        createI18n({ legacy: false, locale: 'en', messages: { en } }),
        createRouter({
          history: createMemoryHistory(),
          routes: [{ path: '/', component: {} }],
        }),
      ],
    },
  });

const status = (bar: ReturnType<typeof mountBar>) =>
  bar.get('[data-test="live-status"]').text();

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(now);
});

afterEach(() => {
  vi.useRealTimers();
});

it('says what the last read held, how old it is and when the next comes', () => {
  expect(status(mountBar({}))).toContain(
    '3 vehicles · read 5 s ago · next in 15 s'
  );
});

it('says a read failed and when it is tried again', () => {
  const bar = mountBar({
    status: {
      state: 'error',
      error: new FeedError('timeout'),
      updatedAt: now - 5000,
    },
  });
  expect(status(bar)).toContain(
    'Last read failed · read 5 s ago · retry in 15 s'
  );
});

it('offers no choice for a feed below the threshold', () => {
  expect(mountBar({}).find('[data-test="live-large"]').exists()).toBe(false);
});

it('says a large feed was loaded once and what it costs', () => {
  const bar = mountBar({ size: large, choice: 'once', nextAt: undefined });
  expect(status(bar)).toContain('read 5 s ago · loaded once');
  expect(bar.text()).toContain('This feed is 4.2 MB per refresh.');
});

it('offers neither pause nor read now for a feed loaded once', () => {
  const bar = mountBar({ size: large, choice: 'once', nextAt: undefined });
  expect(bar.find('[data-test="live-pause"]').exists()).toBe(false);
  expect(bar.find('[data-test="live-refresh"]').exists()).toBe(false);
});

it('reads a large feed on request when it is refreshed manually', async () => {
  const bar = mountBar({ size: large, choice: 'manual', nextAt: undefined });
  await bar.get('[data-test="live-refresh"]').trigger('click');
  expect(bar.emitted('refresh')).toHaveLength(1);
});

it('asks for the refresh a person chooses for a large feed', async () => {
  const bar = mountBar({ size: large, choice: 'manual', nextAt: undefined });
  await bar.get('[data-test="live-large-live"]').trigger('click');
  expect(bar.emitted('choose')).toEqual([['live']]);
});

it('pauses with a button that says it is pressed', async () => {
  const bar = mountBar({ paused: true });
  expect(status(bar)).toContain('Paused · read 5 s ago');
  const pause = bar.get('[data-test="live-pause"]');
  expect(pause.attributes('aria-pressed')).toBe('true');
  await pause.trigger('click');
  expect(bar.emitted('pause')).toEqual([[false]]);
});
