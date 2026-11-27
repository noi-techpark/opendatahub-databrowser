// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import gtfs from './__fixtures__/gtfs.json';
import {
  livePolicy,
  phoneSlowdown,
  pollInterval,
  type LargeFeedChoice,
} from './liveFeed';
import {
  createLivePoller,
  maxBackoff,
  retryAfterDelay,
  type LiveStatus,
} from './livePoller';

const feed = {
  layerId: 'one',
  url: 'https://example.org/feed',
  kind: 'gtfs-rt-json' as const,
};

const response = () => new Response(JSON.stringify(gtfs));

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(100_000);
});

afterEach(() => {
  vi.useRealTimers();
});

it('keeps the age of the last good read through a hidden tab and a failure', async () => {
  let hidden = false;
  const listeners = new EventTarget();
  const page = {
    get hidden() {
      return hidden;
    },
    addEventListener: listeners.addEventListener.bind(listeners),
    removeEventListener: listeners.removeEventListener.bind(listeners),
  };
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(response())
    .mockRejectedValue(new Error('offline'));
  const statuses: LiveStatus[] = [];
  const positions = vi.fn();
  const poller = createLivePoller({
    page,
    fetch: fetcher,
    onFeatures: positions,
    onStatus: (_, status) => statuses.push(status),
  });
  poller.setFeed(feed);
  await vi.advanceTimersByTimeAsync(0);
  expect(positions).toHaveBeenCalledTimes(1);
  hidden = true;
  listeners.dispatchEvent(new Event('visibilitychange'));
  await vi.advanceTimersByTimeAsync(40_000);
  expect(fetcher).toHaveBeenCalledTimes(1);
  hidden = false;
  listeners.dispatchEvent(new Event('visibilitychange'));
  await vi.advanceTimersByTimeAsync(0);
  expect(statuses.at(-1)?.state).toBe('error');
  expect(Date.now() - statuses.at(-1)!.updatedAt!).toBe(40_000);
  expect(positions).toHaveBeenCalledTimes(1);
  await vi.advanceTimersByTimeAsync(20_000);
  expect(fetcher).toHaveBeenCalledTimes(3);
  poller.stop();
});

it('keeps a large feed live on a desktop', async () => {
  const status = vi.fn();
  const features = vi.fn();
  const fetcher = vi.fn(async () => response());
  const poller = createLivePoller({
    policy: () => ({
      ...livePolicy(pollInterval, false, undefined),
      threshold: 10,
    }),
    fetch: fetcher,
    onStatus: status,
    onFeatures: features,
  });
  poller.setFeed(feed);
  await vi.advanceTimersByTimeAsync(0);
  expect(status.mock.lastCall?.[1]).toMatchObject({
    state: 'ok',
    size: { bytes: JSON.stringify(gtfs).length, large: true },
  });
  expect(features.mock.lastCall?.[1]).toHaveLength(3);
  await vi.advanceTimersByTimeAsync(pollInterval);
  expect(fetcher).toHaveBeenCalledTimes(2);
  poller.stop();
});

it('loads a large feed once on a phone until it is chosen live', async () => {
  const url: { refresh?: LargeFeedChoice } = {};
  const fetcher = vi.fn(async () => response());
  const poller = createLivePoller({
    policy: () => ({
      ...livePolicy(pollInterval, true, url.refresh),
      threshold: 10,
    }),
    fetch: fetcher,
    onStatus: vi.fn(),
    onFeatures: vi.fn(),
  });
  poller.setFeed(feed);
  await vi.advanceTimersByTimeAsync(10 * pollInterval);
  expect(fetcher).toHaveBeenCalledTimes(1);
  url.refresh = 'live';
  poller.reschedule();
  await vi.advanceTimersByTimeAsync(0);
  expect(fetcher).toHaveBeenCalledTimes(2);
  await vi.advanceTimersByTimeAsync(phoneSlowdown * pollInterval);
  expect(fetcher).toHaveBeenCalledTimes(3);
  poller.stop();
});

it('polls a phone more slowly', async () => {
  const fetcher = vi.fn(async () => response());
  const poller = createLivePoller({
    policy: () => livePolicy(pollInterval, true, undefined),
    fetch: fetcher,
    onStatus: vi.fn(),
    onFeatures: vi.fn(),
  });
  poller.setFeed(feed);
  await vi.advanceTimersByTimeAsync(phoneSlowdown * pollInterval - 1);
  expect(fetcher).toHaveBeenCalledTimes(1);
  await vi.advanceTimersByTimeAsync(1);
  expect(fetcher).toHaveBeenCalledTimes(2);
  poller.stop();
});

it('measures a read by the Content-Length the server sends', async () => {
  const status = vi.fn();
  const poller = createLivePoller({
    fetch: vi.fn(
      async () =>
        new Response(JSON.stringify(gtfs), {
          headers: { 'Content-Length': '5000000' },
        })
    ),
    onStatus: status,
    onFeatures: vi.fn(),
  });
  poller.setFeed(feed);
  await vi.advanceTimersByTimeAsync(0);
  expect(status.mock.lastCall?.[1].size).toEqual({
    bytes: 5_000_000,
    large: true,
  });
  poller.stop();
});

it('times out a read that stops sending, not one that is slow but moving', async () => {
  const status = vi.fn();
  const text = JSON.stringify(gtfs);
  let sent = 0;
  const trickle = new ReadableStream<Uint8Array>({
    async pull(controller) {
      if (sent >= 3) return controller.close();
      await new Promise((resolve) => setTimeout(resolve, 10_000));
      sent += 1;
      controller.enqueue(
        new TextEncoder().encode(
          text.slice(((sent - 1) * text.length) / 3, (sent * text.length) / 3)
        )
      );
    },
  });
  const poller = createLivePoller({
    fetch: vi.fn(async () => new Response(trickle)),
    onStatus: status,
    onFeatures: vi.fn(),
  });
  poller.setFeed(feed);
  await vi.advanceTimersByTimeAsync(30_000);
  expect(status.mock.lastCall?.[1].state).toBe('ok');
  poller.stop();
});

it('keeps the age of the last good read through a timeout', async () => {
  const status = vi.fn();
  const features = vi.fn();
  let signal: AbortSignal | undefined;
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(response())
    .mockImplementation((_url, init) => {
      signal = init.signal;
      return new Promise(() => {});
    });
  const poller = createLivePoller({
    fetch: fetcher,
    onStatus: status,
    onFeatures: features,
  });
  poller.setFeed(feed);
  await vi.advanceTimersByTimeAsync(0);
  await vi.advanceTimersByTimeAsync(20_000);
  expect(status.mock.lastCall?.[1].state).toBe('loading');
  expect(Date.now() - status.mock.lastCall![1].updatedAt).toBe(20_000);
  await vi.advanceTimersByTimeAsync(15_000);
  expect(signal?.aborted).toBe(true);
  expect(status.mock.lastCall?.[1].error.reason).toBe('timeout');
  expect(Date.now() - status.mock.lastCall![1].updatedAt).toBe(35_000);
  expect(features).toHaveBeenCalledTimes(1);
  poller.stop();
});

it('backs off repeated failures of a feed set again unchanged', async () => {
  const fetcher = vi.fn().mockResolvedValue(new Response('', { status: 429 }));
  const poller = createLivePoller({
    fetch: fetcher,
    onStatus: vi.fn(),
    onFeatures: vi.fn(),
  });
  poller.setFeed(feed);
  await vi.advanceTimersByTimeAsync(0);
  poller.setFeed({ ...feed });
  expect(fetcher).toHaveBeenCalledTimes(1);
  await vi.advanceTimersByTimeAsync(20_000);
  expect(fetcher).toHaveBeenCalledTimes(2);
  await vi.advanceTimersByTimeAsync(39_999);
  expect(fetcher).toHaveBeenCalledTimes(2);
  await vi.advanceTimersByTimeAsync(1);
  expect(fetcher).toHaveBeenCalledTimes(3);
  poller.stop();
});

it('returns the replaced feed and aborts its pending request', () => {
  let signal: AbortSignal | undefined;
  const fetcher = vi.fn((_url: RequestInfo | URL, init?: RequestInit) => {
    signal = init?.signal ?? undefined;
    return new Promise<Response>(() => {});
  });
  const poller = createLivePoller({
    fetch: fetcher,
    onFeatures: vi.fn(),
    onStatus: vi.fn(),
  });
  poller.setFeed(feed);
  const first = signal;
  expect(poller.setFeed({ ...feed, layerId: 'two' })).toEqual(feed);
  expect(first?.aborted).toBe(true);
  poller.stop();
});

it('does not restart an identical in-flight feed', () => {
  let signal: AbortSignal | undefined;
  const fetcher = vi.fn((_url: RequestInfo | URL, init?: RequestInit) => {
    signal = init?.signal ?? undefined;
    return new Promise<Response>(() => {});
  });
  const poller = createLivePoller({
    fetch: fetcher,
    onStatus: vi.fn(),
    onFeatures: vi.fn(),
  });
  poller.setFeed(feed);
  poller.setFeed({ ...feed });
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(signal?.aborted).toBe(false);
  poller.stop();
  expect(signal?.aborted).toBe(true);
});

it('reports a reachable feed with no entities as empty', async () => {
  const statuses = vi.fn();
  const poller = createLivePoller({
    fetch: vi
      .fn()
      .mockResolvedValue(new Response('{"header":{},"entity":null}')),
    onStatus: statuses,
    onFeatures: vi.fn(),
  });
  poller.setFeed(feed);
  await vi.advanceTimersByTimeAsync(0);
  expect(statuses.mock.lastCall?.[1]).toMatchObject({
    state: 'empty',
    count: 0,
  });
  poller.stop();
});

it('reads immediately and every 20 seconds without credentials', async () => {
  const fetcher = vi.fn(async () => response());
  const features = vi.fn();
  const poller = createLivePoller({
    fetch: fetcher,
    onFeatures: features,
    onStatus: vi.fn(),
  });
  poller.setFeed(feed);
  await vi.advanceTimersByTimeAsync(0);
  expect(fetcher).toHaveBeenCalledWith(
    feed.url,
    expect.objectContaining({ credentials: 'omit' })
  );
  await vi.advanceTimersByTimeAsync(20_000);
  expect(fetcher).toHaveBeenCalledTimes(2);
  expect(features).toHaveBeenCalledTimes(2);
  expect(features.mock.calls.map(([, positions]) => positions.length)).toEqual([
    3, 3,
  ]);
  poller.stop();
});

it('does not start in a hidden tab and reads once when visible', async () => {
  const events = new EventTarget();
  let hidden = true;
  const page = {
    get hidden() {
      return hidden;
    },
    addEventListener: events.addEventListener.bind(events),
    removeEventListener: events.removeEventListener.bind(events),
  };
  const fetcher = vi.fn(async () => response());
  const poller = createLivePoller({
    page,
    fetch: fetcher,
    onFeatures: vi.fn(),
    onStatus: vi.fn(),
  });
  poller.setFeed(feed);
  await vi.advanceTimersByTimeAsync(60_000);
  expect(fetcher).not.toHaveBeenCalled();
  hidden = false;
  events.dispatchEvent(new Event('visibilitychange'));
  await vi.advanceTimersByTimeAsync(0);
  expect(fetcher).toHaveBeenCalledTimes(1);
  poller.stop();
});

it('backs off to five minutes while retaining the last positions', async () => {
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(response())
    .mockImplementation(async () => new Response('', { status: 503 }));
  const features = vi.fn();
  const poller = createLivePoller({
    fetch: fetcher,
    onFeatures: features,
    onStatus: vi.fn(),
  });
  poller.setFeed(feed);
  await vi.advanceTimersByTimeAsync(0);
  for (const [delay, calls] of [
    [20_000, 2],
    [20_000, 3],
    [40_000, 4],
    [80_000, 5],
    [160_000, 6],
    [300_000, 7],
    [300_000, 8],
  ]) {
    await vi.advanceTimersByTimeAsync(delay - 1);
    expect(fetcher).toHaveBeenCalledTimes(calls - 1);
    await vi.advanceTimersByTimeAsync(1);
    expect(fetcher).toHaveBeenCalledTimes(calls);
  }
  expect(features).toHaveBeenCalledTimes(1);
  poller.stop();
});

it('resets the backoff after a successful read', async () => {
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(new Response('', { status: 503 }))
    .mockImplementation(async () => response());
  const poller = createLivePoller({
    fetch: fetcher,
    onFeatures: vi.fn(),
    onStatus: vi.fn(),
  });
  poller.setFeed(feed);
  await vi.advanceTimersByTimeAsync(40_000);
  expect(fetcher).toHaveBeenCalledTimes(3);
  poller.stop();
});

it('reports malformed bodies and failed requests without publishing positions', async () => {
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(new Response('<html></html>'))
    .mockRejectedValue(new TypeError('network'));
  const status = vi.fn();
  const features = vi.fn();
  const poller = createLivePoller({
    fetch: fetcher,
    onStatus: status,
    onFeatures: features,
  });
  poller.setFeed(feed);
  await vi.advanceTimersByTimeAsync(0);
  expect(status.mock.lastCall?.[1]).toMatchObject({
    state: 'error',
    error: { reason: 'format' },
  });
  await vi.advanceTimersByTimeAsync(20_000);
  expect(status.mock.lastCall?.[1]).toMatchObject({ state: 'error' });
  expect(features).not.toHaveBeenCalled();
  poller.stop();
});

it('refreshes on demand and stays silent after stop', async () => {
  const fetcher = vi.fn(async () => response());
  const status = vi.fn();
  const poller = createLivePoller({
    fetch: fetcher,
    onFeatures: vi.fn(),
    onStatus: status,
  });
  poller.setFeed(feed);
  await vi.advanceTimersByTimeAsync(0);
  await poller.refresh();
  expect(fetcher).toHaveBeenCalledTimes(2);
  poller.stop();
  const calls = status.mock.calls.length;
  await poller.refresh();
  await vi.advanceTimersByTimeAsync(120_000);
  expect(fetcher).toHaveBeenCalledTimes(2);
  expect(status).toHaveBeenCalledTimes(calls);
});

it('retries after a timeout and stops a dropped hanging feed', async () => {
  const signals: AbortSignal[] = [];
  const fetcher = vi.fn((_url: RequestInfo | URL, init?: RequestInit) => {
    signals.push(init!.signal as AbortSignal);
    return new Promise<Response>(() => {});
  });
  const status = vi.fn();
  const poller = createLivePoller({
    fetch: fetcher,
    onFeatures: vi.fn(),
    onStatus: status,
  });
  poller.setFeed(feed);
  await vi.advanceTimersByTimeAsync(15_000);
  expect(status.mock.lastCall?.[1]).toMatchObject({
    state: 'error',
    error: { reason: 'timeout' },
  });
  await vi.advanceTimersByTimeAsync(20_000);
  expect(fetcher).toHaveBeenCalledTimes(2);
  poller.setFeed();
  expect(signals[1].aborted).toBe(true);
  const calls = status.mock.calls.length;
  await vi.advanceTimersByTimeAsync(600_000);
  expect(fetcher).toHaveBeenCalledTimes(2);
  expect(status).toHaveBeenCalledTimes(calls);
  poller.stop();
});

it('replaces a changed address during a hanging read without keeping the old schedule', async () => {
  const old = feed.url;
  const next = 'https://example.org/new';
  let oldSignal: AbortSignal | undefined;
  const fetcher = vi.fn((url: RequestInfo | URL, init?: RequestInit) => {
    if (url === old) {
      oldSignal = init?.signal ?? undefined;
      return new Promise<Response>(() => {});
    }
    return Promise.resolve(response());
  });
  const poller = createLivePoller({
    fetch: fetcher,
    onFeatures: vi.fn(),
    onStatus: vi.fn(),
  });
  poller.setFeed(feed);
  await vi.advanceTimersByTimeAsync(5_000);
  poller.setFeed({ ...feed, url: next });
  await vi.advanceTimersByTimeAsync(0);
  expect(oldSignal?.aborted).toBe(true);
  await vi.advanceTimersByTimeAsync(60_000);
  expect(fetcher.mock.calls.filter(([url]) => url === old)).toHaveLength(1);
  expect(fetcher.mock.calls.filter(([url]) => url === next)).toHaveLength(4);
  poller.stop();
});

it('refresh replaces a hanging read and publishes only the new result', async () => {
  let signal: AbortSignal | undefined;
  const fetcher = vi
    .fn()
    .mockImplementationOnce((_url: RequestInfo | URL, init?: RequestInit) => {
      signal = init?.signal ?? undefined;
      return new Promise<Response>(() => {});
    })
    .mockImplementation(async () => response());
  const features = vi.fn();
  const poller = createLivePoller({
    fetch: fetcher,
    onFeatures: features,
    onStatus: vi.fn(),
  });
  poller.setFeed(feed);
  await vi.advanceTimersByTimeAsync(1_000);
  await poller.refresh();
  expect(signal?.aborted).toBe(true);
  expect(features).toHaveBeenCalledTimes(1);
  await vi.advanceTimersByTimeAsync(20_000);
  expect(fetcher).toHaveBeenCalledTimes(3);
  poller.stop();
});

const throttled = (retryAfter: string) =>
  new Response('', { status: 429, headers: { 'Retry-After': retryAfter } });

const pollAfter = async (retryAfter: string) => {
  const fetcher = vi.fn().mockResolvedValue(throttled(retryAfter));
  const poller = createLivePoller({
    fetch: fetcher,
    onStatus: vi.fn(),
    onFeatures: vi.fn(),
  });
  poller.setFeed(feed);
  await vi.advanceTimersByTimeAsync(0);
  return { fetcher, poller };
};

it('waits the seconds a 429 asks for in Retry-After', async () => {
  const { fetcher, poller } = await pollAfter('90');
  await vi.advanceTimersByTimeAsync(89_999);
  expect(fetcher).toHaveBeenCalledTimes(1);
  await vi.advanceTimersByTimeAsync(1);
  expect(fetcher).toHaveBeenCalledTimes(2);
  poller.stop();
});

it('waits until the HTTP date a 429 asks for in Retry-After', async () => {
  const { fetcher, poller } = await pollAfter(
    new Date(Date.now() + 60_000).toUTCString()
  );
  await vi.advanceTimersByTimeAsync(59_999);
  expect(fetcher).toHaveBeenCalledTimes(1);
  await vi.advanceTimersByTimeAsync(1);
  expect(fetcher).toHaveBeenCalledTimes(2);
  poller.stop();
});

it.each(['0', 'Thu, 01 Jan 1970 00:00:00 GMT'])(
  'never polls faster than the interval on a 429 with Retry-After %s',
  async (value) => {
    const { fetcher, poller } = await pollAfter(value);
    await vi.advanceTimersByTimeAsync(pollInterval - 1);
    expect(fetcher).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(fetcher).toHaveBeenCalledTimes(2);
    poller.stop();
  }
);

it('caps the Retry-After of a 429 at the backoff maximum', async () => {
  const { fetcher, poller } = await pollAfter('3600');
  await vi.advanceTimersByTimeAsync(maxBackoff);
  expect(fetcher).toHaveBeenCalledTimes(2);
  poller.stop();
});

it.each([
  ['120', 120_000],
  ['Thu, 01 Jan 1970 00:01:40 GMT', 0],
  ['Thu, 01 Jan 1970 00:03:20 GMT', 100_000],
  ['soon', undefined],
  [null, undefined],
])('reads Retry-After %s as %s ms', (value, delay) => {
  expect(retryAfterDelay(value, 100_000)).toBe(delay);
});

it('tells a feed it could not reach from one that answered with an error', async () => {
  const status = vi.fn();
  const poller = createLivePoller({
    fetch: vi.fn().mockRejectedValue(new TypeError('Failed to fetch')),
    onStatus: status,
    onFeatures: vi.fn(),
  });
  poller.setFeed(feed);
  await vi.advanceTimersByTimeAsync(0);
  expect(status.mock.lastCall?.[1].error.reason).toBe('network');
  poller.stop();
});

it('waits out the Retry-After of a 429 when the tab comes back', async () => {
  let hidden = false;
  const listeners = new EventTarget();
  const page = {
    get hidden() {
      return hidden;
    },
    addEventListener: listeners.addEventListener.bind(listeners),
    removeEventListener: listeners.removeEventListener.bind(listeners),
  };
  const fetcher = vi.fn().mockResolvedValue(throttled('90'));
  const poller = createLivePoller({
    page,
    fetch: fetcher,
    onStatus: vi.fn(),
    onFeatures: vi.fn(),
  });
  poller.setFeed(feed);
  await vi.advanceTimersByTimeAsync(0);
  hidden = true;
  listeners.dispatchEvent(new Event('visibilitychange'));
  await vi.advanceTimersByTimeAsync(10_000);
  hidden = false;
  listeners.dispatchEvent(new Event('visibilitychange'));
  await vi.advanceTimersByTimeAsync(79_999);
  expect(fetcher).toHaveBeenCalledTimes(1);
  await vi.advanceTimersByTimeAsync(1);
  expect(fetcher).toHaveBeenCalledTimes(2);
  poller.stop();
});

it('stops downloading a body that does not decode', async () => {
  let signal: AbortSignal | undefined;
  const poller = createLivePoller({
    fetch: vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) => {
      signal = init?.signal ?? undefined;
      return new Response('not json');
    }),
    onStatus: vi.fn(),
    onFeatures: vi.fn(),
  });
  poller.setFeed(feed);
  await vi.advanceTimersByTimeAsync(0);
  expect(signal?.aborted).toBe(true);
  poller.stop();
});
