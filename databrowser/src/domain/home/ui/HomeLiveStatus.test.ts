// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { mount } from '@vue/test-utils';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';
import { createI18n } from 'vue-i18n';
import en from '@/locales/en.json';
import { FeedError } from '../../live/liveFeed';
import type { LiveStatus } from '../../live/livePoller';
import type { LiveNotice } from '../useHome';
import HomeLiveStatus from './HomeLiveStatus.vue';

const now = 1_000_000;

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(now);
});

afterEach(() => {
  vi.useRealTimers();
});

const mountStatus = (
  status: LiveStatus | undefined,
  {
    paused = false,
    updatedAt,
    notice,
  }: { paused?: boolean; updatedAt?: number; notice?: LiveNotice } = {}
) =>
  mount(HomeLiveStatus, {
    props: { title: 'Buses', status, updatedAt, paused, notice },
    global: {
      plugins: [createI18n({ legacy: false, locale: 'en', messages: { en } })],
    },
  });

it('counts the vehicles and says how old the positions are', () => {
  const status = mountStatus(
    { state: 'ok', count: 12, updatedAt: now - 5000 },
    { updatedAt: now - 5000 }
  );
  expect(status.text()).toContain('Buses · 12 vehicles, updated 5 s ago');
});

it('says a reachable feed without vehicles is empty', () => {
  expect(
    mountStatus({ state: 'empty', count: 0, updatedAt: now }).text()
  ).toContain('the feed is reachable but reports no vehicle');
});

it('names the error of a feed that failed', () => {
  expect(
    mountStatus({ state: 'error', error: new FeedError('status', 503) }).text()
  ).toContain('the feed answered with an error 503');
});

it('says a feed is too large for the device', () => {
  expect(
    mountStatus({ state: 'too-large', error: new FeedError('size') }).text()
  ).toContain('the feed is too large to read on this device');
});

it('keeps the age of the last positions after a failure', () => {
  expect(
    mountStatus(
      { state: 'error', error: new FeedError('timeout') },
      { updatedAt: now - 30_000 }
    ).text()
  ).toContain('the feed did not answer in time, updated 30 s ago');
});

it('says it is loading before the first read', () => {
  expect(mountStatus(undefined).text()).toContain('Buses · loading');
});

it('pauses and resumes with a button that says what it does', async () => {
  const status = mountStatus({ state: 'loading' });
  const button = status.get('[data-test="home-live-pause"]');
  expect(button.text()).toBe('Pause');
  await button.trigger('click');
  expect(status.emitted('update:paused')).toEqual([[true]]);
  await status.setProps({ paused: true });
  expect(status.get('[data-test="home-live-status"]').text()).toContain(
    'paused'
  );
  expect(button.text()).toBe('Resume');
});

it('says which feed the new one replaced until dismissed', async () => {
  const status = mountStatus(undefined, { notice: { replaced: 'Trains' } });
  const notice = status.get('[data-test="home-live-notice"]');
  expect(notice.text()).toContain(
    'Only one live feed at a time: Buses replaced Trains.'
  );
  await notice.get('button').trigger('click');
  expect(status.emitted('dismiss')).toHaveLength(1);
});

it('says only one feed is shown when a second was left off', () => {
  expect(
    mountStatus(undefined, { notice: { refused: true } })
      .get('[data-test="home-live-notice"]')
      .text()
  ).toContain('Only one live feed at a time: Buses is shown.');
});

it('says a feed it could not reach is unreachable', () => {
  expect(
    mountStatus({ state: 'error', error: new FeedError('network') }).text()
  ).toContain('the feed could not be reached');
});

const announced = (status: ReturnType<typeof mountStatus>) =>
  status.get('[data-test="home-live-announcement"]').text();

it('mounts its live region empty and then announces the first state', async () => {
  const status = mountStatus({ state: 'loading' });
  expect(announced(status)).toBe('');
  await nextTick();
  await nextTick();
  expect(announced(status)).toBe('Buses is live on the map.');
});

it('announces a feed on the map once, not every read', async () => {
  const status = mountStatus({ state: 'loading' });
  await nextTick();
  await status.setProps({
    status: { state: 'ok', count: 12, updatedAt: now },
    updatedAt: now,
  });
  expect(announced(status)).toBe('Buses is live on the map.');
});

it('announces an empty feed', async () => {
  const status = mountStatus({ state: 'empty', count: 0, updatedAt: now });
  await nextTick();
  await nextTick();
  expect(announced(status)).toBe(
    'the feed is reachable but reports no vehicle'
  );
});

it('announces a failed feed', async () => {
  const status = mountStatus({
    state: 'error',
    error: new FeedError('timeout'),
  });
  await nextTick();
  await nextTick();
  expect(announced(status)).toBe('the feed did not answer in time');
});

it('keeps the ticking age out of the announcement', async () => {
  const status = mountStatus(
    { state: 'ok', count: 3, updatedAt: now },
    { updatedAt: now }
  );
  await vi.advanceTimersByTimeAsync(5000);
  expect(status.text()).toContain('updated 5 s ago');
  expect(announced(status)).not.toContain('updated');
});
