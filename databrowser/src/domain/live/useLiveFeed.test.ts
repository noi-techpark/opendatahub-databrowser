// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { effectScope, nextTick, ref } from 'vue';
import gtfsEmpty from './__fixtures__/gtfs-empty.json';
import gtfs from './__fixtures__/gtfs.json';
import { pollInterval, type LiveFeedSpec } from './liveFeed';
import { useLiveFeed } from './useLiveFeed';

const bus: LiveFeedSpec = {
  layerId: 'bus',
  url: 'https://example.org/bus',
  kind: 'gtfs-rt-json',
};

const train: LiveFeedSpec = {
  ...bus,
  layerId: 'train',
  url: 'https://example.org/train',
};

const page = {
  hidden: false,
  addEventListener: () => undefined,
  removeEventListener: () => undefined,
};

function start(fetcher: typeof fetch, initial: LiveFeedSpec | undefined = bus) {
  const feed = ref<LiveFeedSpec | undefined>(initial);
  const scope = effectScope();
  const live = scope.run(() => useLiveFeed(feed, { fetch: fetcher, page }))!;
  return { feed, scope, live };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(100_000);
});

afterEach(() => {
  vi.useRealTimers();
});

it('draws the vehicles of the feed and says when it read them', async () => {
  const { live, scope } = start(
    vi.fn().mockResolvedValue(new Response(JSON.stringify(gtfs)))
  );
  await vi.advanceTimersByTimeAsync(0);
  expect(live.features.value.length).toBeGreaterThan(0);
  expect(live.status.value?.state).toBe('ok');
  expect(live.updatedAt.value).toBe(100_000);
  scope.stop();
});

it('says a reachable feed with no vehicles is empty', async () => {
  const { live, scope } = start(
    vi.fn().mockResolvedValue(new Response(JSON.stringify(gtfsEmpty)))
  );
  await vi.advanceTimersByTimeAsync(0);
  expect(live.status.value).toMatchObject({ state: 'empty', count: 0 });
  scope.stop();
});

it('reports a feed that answers with an error', async () => {
  const { live, scope } = start(
    vi.fn().mockResolvedValue(new Response('', { status: 503 }))
  );
  await vi.advanceTimersByTimeAsync(0);
  expect(live.status.value).toMatchObject({ state: 'error' });
  scope.stop();
});

it('stops polling while paused and keeps the age of the last read', async () => {
  const fetcher = vi
    .fn()
    .mockImplementation(() =>
      Promise.resolve(new Response(JSON.stringify(gtfs)))
    );
  const { live, scope } = start(fetcher);
  await vi.advanceTimersByTimeAsync(0);
  live.paused.value = true;
  await nextTick();
  await vi.advanceTimersByTimeAsync(pollInterval * 3);
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(live.updatedAt.value).toBe(100_000);
  live.paused.value = false;
  await nextTick();
  await vi.advanceTimersByTimeAsync(0);
  expect(fetcher).toHaveBeenCalledTimes(2);
  scope.stop();
});

it('starts a new feed empty and unpaused', async () => {
  const { live, feed, scope } = start(
    vi
      .fn()
      .mockImplementation(() =>
        Promise.resolve(new Response(JSON.stringify(gtfs)))
      )
  );
  await vi.advanceTimersByTimeAsync(0);
  live.paused.value = true;
  feed.value = train;
  await nextTick();
  expect(live.paused.value).toBe(false);
  expect(live.features.value).toEqual([]);
  expect(live.updatedAt.value).toBeUndefined();
  scope.stop();
});

it('aborts the request in flight when the feed is switched off', async () => {
  let signal: AbortSignal | undefined;
  const { feed, scope } = start(
    vi.fn().mockImplementation((_, init: RequestInit) => {
      signal = init.signal!;
      return new Promise(() => undefined);
    })
  );
  feed.value = undefined;
  await nextTick();
  expect(signal?.aborted).toBe(true);
  scope.stop();
});

it('aborts the request in flight when the page goes away', () => {
  let signal: AbortSignal | undefined;
  const { scope } = start(
    vi.fn().mockImplementation((_, init: RequestInit) => {
      signal = init.signal!;
      return new Promise(() => undefined);
    })
  );
  scope.stop();
  expect(signal?.aborted).toBe(true);
});
