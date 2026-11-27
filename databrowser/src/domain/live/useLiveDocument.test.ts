// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { effectScope, nextTick, ref } from 'vue';
import { largeFeedBytes, pollInterval } from './liveFeed';
import { useLiveDocument } from './useLiveDocument';

const page = {
  hidden: false,
  addEventListener: () => undefined,
  removeEventListener: () => undefined,
};

const start = (
  fetcher: typeof fetch,
  { phone = false, url = 'https://example.org/feed', pause = false } = {}
) => {
  const paused = ref(pause);
  const address = ref(url);
  const scope = effectScope();
  const live = scope.run(() =>
    useLiveDocument<string>({
      source: () => ({
        key: address.value,
        url: address.value,
        accept: 'text/plain',
        decode: (body) => new Response(body).text(),
        count: (text) => text.length,
      }),
      interval: pollInterval,
      paused: () => paused.value,
      chosen: () => undefined,
      phone: ref(phone),
      fetch: fetcher,
      page,
    })
  )!;
  return { live, paused, address, scope };
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(100_000);
});

afterEach(() => {
  vi.useRealTimers();
});

it('keeps the last read on the page while the next one loads', async () => {
  let release: (response: Response) => void = () => undefined;
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(new Response('first'))
    .mockReturnValueOnce(new Promise((resolve) => (release = resolve)));
  const { live, scope } = start(fetcher);
  await vi.advanceTimersByTimeAsync(pollInterval);
  expect(live.doc.value).toBe('first');
  expect(live.status.value.state).toBe('ok');
  expect(live.reading.value).toBe(true);
  release(new Response('second'));
  await vi.advanceTimersByTimeAsync(0);
  expect(live.doc.value).toBe('second');
  expect(live.reading.value).toBe(false);
  scope.stop();
});

it('reads nothing while paused', async () => {
  const fetcher = vi.fn(async () => new Response('feed'));
  const { live, paused, scope } = start(fetcher);
  await vi.advanceTimersByTimeAsync(0);
  paused.value = true;
  await vi.advanceTimersByTimeAsync(5 * pollInterval);
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(live.doc.value).toBe('feed');
  scope.stop();
});

it('reads at once when resumed', async () => {
  const fetcher = vi.fn(async () => new Response('feed'));
  const { paused, scope } = start(fetcher, { pause: true });
  await vi.advanceTimersByTimeAsync(pollInterval);
  paused.value = false;
  await vi.advanceTimersByTimeAsync(0);
  expect(fetcher).toHaveBeenCalledTimes(2);
  scope.stop();
});

it('starts over for another feed', async () => {
  const fetcher = vi.fn(async () => new Response('feed'));
  const { live, address, scope } = start(fetcher);
  await vi.advanceTimersByTimeAsync(0);
  address.value = 'https://example.org/other';
  await nextTick();
  expect(live.doc.value).toBeUndefined();
  expect(live.status.value.state).toBe('loading');
  scope.stop();
});

it('loads a large feed once on a phone', async () => {
  const fetcher = vi.fn(async () => new Response('x'.repeat(largeFeedBytes)));
  const { live, scope } = start(fetcher, { phone: true });
  await vi.advanceTimersByTimeAsync(10 * pollInterval);
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(live.nextAt.value).toBeUndefined();
  scope.stop();
});

it('says how large a feed is per read', async () => {
  const fetcher = vi.fn(async () => new Response('x'.repeat(largeFeedBytes)));
  const { live, scope } = start(fetcher, { phone: true });
  await vi.advanceTimersByTimeAsync(0);
  expect(live.size.value).toEqual({ bytes: largeFeedBytes, large: true });
  scope.stop();
});

it('reads a link that is paused once', async () => {
  const fetcher = vi.fn(async () => new Response('feed'));
  const { live, scope } = start(fetcher, { pause: true });
  await vi.advanceTimersByTimeAsync(5 * pollInterval);
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(live.doc.value).toBe('feed');
  expect(live.nextAt.value).toBeUndefined();
  scope.stop();
});
