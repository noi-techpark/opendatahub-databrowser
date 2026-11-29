// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { MapFeatureInput } from 'opendatahub-vue-design/map';
import { decodeGtfsRtJson, decodeSiriVm } from './liveDecode';
import {
  FeedError,
  livePolicy,
  pollInterval,
  type LiveFeedSpec,
  type LivePolicy,
} from './liveFeed';

export const requestTimeout = 15_000;

export const maxBackoff = 300_000;

export function retryAfterDelay(
  value: string | null,
  now: number
): number | undefined {
  if (value == null) return undefined;
  const text = value.trim();
  if (/^\d+$/.test(text)) return Number(text) * 1000;
  const date = Date.parse(text);
  return Number.isNaN(date) ? undefined : Math.max(0, date - now);
}

/** What one read cost, and whether that makes the feed large on this device. */
export interface LiveSize {
  bytes: number;
  large: boolean;
}

export type LiveStatus =
  | { state: 'loading'; updatedAt?: number }
  | { state: 'ok' | 'empty'; updatedAt: number; count: number; size: LiveSize }
  | { state: 'error'; error: FeedError; updatedAt?: number };

/** A body being read, and what it has cost so far: its Content-Length, else the bytes streamed. */
export interface LiveBody {
  body: ReadableStream<Uint8Array>;
  bytes: () => number;
}

/** Opens another file of the same feed within the same read, such as the feeds a GBFS discovery file lists. */
export type LiveOpen = (url: string, accept: string) => Promise<LiveBody>;

/** One feed as a reader takes it: where it is, and how its body becomes a value. */
export interface LiveSource<T> {
  url: string;
  accept: string;
  decode: (body: ReadableStream<Uint8Array>, open: LiveOpen) => Promise<T>;
  count: (value: T) => number;
}

export interface LiveReaderOptions<T> {
  onValue: (value: T) => void;
  onStatus: (status: LiveStatus) => void;
  /** When the next read is due; undefined while none is planned. */
  onSchedule?: (nextAt: number | undefined) => void;
  /** Asked after every read, so a page that turns narrow follows a phone's rules from its next read. */
  policy: () => LivePolicy;
  /** Paused, the first read still happens; no read follows it. */
  paused?: () => boolean;
  fetch?: typeof fetch;
  now?: () => number;
  page?: Pick<Document, 'hidden' | 'addEventListener' | 'removeEventListener'>;
}

const noBody = () => new Blob([]).stream();

// The bytes of a body as they pass, without holding them
function counted(
  body: ReadableStream<Uint8Array>,
  onChunk: (bytes: number) => void
): ReadableStream<Uint8Array> {
  const reader = body.getReader();
  return new ReadableStream({
    async pull(controller) {
      const { done, value } = await reader.read();
      if (done) controller.close();
      else {
        onChunk(value.byteLength);
        controller.enqueue(value);
      }
    },
    cancel: (reason) => reader.cancel(reason),
  });
}

/**
 * Reads one feed again and again by the rules of every live page: the first
 * read always happens and is never cut short; a large feed is polled only
 * when the policy says so; a hidden page reads nothing; a failure backs off
 * up to five minutes and honours Retry-After; a read that receives nothing
 * for 15 s times out.
 */
export function createLiveReader<T>(options: LiveReaderOptions<T>) {
  const page =
    options.page ?? (typeof document === 'undefined' ? undefined : document);
  const fetcher = options.fetch ?? fetch;
  const now = options.now ?? Date.now;
  let source: LiveSource<T> | undefined;
  let key: string | undefined;
  let controller: AbortController | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let deadline: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;
  let updatedAt: number | undefined;
  let endedAt: number | undefined;
  let bytes: number | undefined;
  let failures = 0;
  let asked: number | undefined;

  function clearTimer() {
    if (timer === undefined) return;
    clearTimeout(timer);
    timer = undefined;
    options.onSchedule?.(undefined);
  }

  // An aborted reader must not publish or schedule
  function cancel() {
    clearTimer();
    if (deadline !== undefined) clearTimeout(deadline);
    deadline = undefined;
    controller?.abort();
    controller = undefined;
  }

  // Retry-After may lengthen the backoff, never shorten it
  function wait(): number | undefined {
    const policy = options.policy();
    if (failures > 0)
      return Math.min(
        Math.max(asked ?? 0, policy.interval * 2 ** (failures - 1)),
        maxBackoff
      );
    const large = bytes !== undefined && bytes > policy.threshold;
    return large && policy.large !== 'live' ? undefined : policy.interval;
  }

  function schedule() {
    clearTimer();
    if (!source || stopped || page?.hidden || controller) return;
    if (options.paused?.()) return;
    const delay = wait();
    if (delay === undefined) return;
    const at = (endedAt ?? now()) + delay;
    timer = setTimeout(() => void read(), Math.max(0, at - now()));
    options.onSchedule?.(at);
  }

  async function read() {
    if (!source || stopped || page?.hidden) return;
    cancel();
    const feed = source;
    const request = new AbortController();
    controller = request;
    options.onStatus({ state: 'loading', updatedAt });
    asked = undefined;
    let expire: (error: FeedError) => void = () => undefined;
    const expired = new Promise<never>((_, reject) => (expire = reject));
    const arm = () => {
      if (deadline !== undefined) clearTimeout(deadline);
      deadline = setTimeout(() => {
        expire(new FeedError('timeout'));
        request.abort();
      }, requestTimeout);
    };
    arm();
    try {
      const bodies: LiveBody[] = [];
      const open: LiveOpen = async (url, accept) => {
        const response = await fetcher(url, {
          signal: request.signal,
          credentials: 'omit',
          headers: { Accept: accept },
        });
        if (!response.ok) {
          if (response.status === 429)
            asked = retryAfterDelay(response.headers.get('Retry-After'), now());
          throw new FeedError('status', response.status);
        }
        const length = Number(response.headers.get('Content-Length'));
        let streamed = 0;
        const body = counted(response.body ?? noBody(), (chunk) => {
          streamed += chunk;
          arm();
        });
        const read = { body, bytes: () => (length > 0 ? length : streamed) };
        bodies.push(read);
        return read;
      };
      const load = async () => {
        const { body } = await open(feed.url, feed.accept);
        const value = await feed.decode(body, open);
        return {
          value,
          bytes: bodies.reduce((sum, read) => sum + read.bytes(), 0),
        };
      };
      const result = await Promise.race([load(), expired]);
      if (request.signal.aborted) return;
      failures = 0;
      updatedAt = now();
      bytes = result.bytes;
      options.onValue(result.value);
      const count = feed.count(result.value);
      options.onStatus({
        state: count ? 'ok' : 'empty',
        updatedAt,
        count,
        size: { bytes, large: bytes > options.policy().threshold },
      });
    } catch (err) {
      if (
        request.signal.aborted &&
        !(err instanceof FeedError && err.reason === 'timeout')
      )
        return;
      failures += 1;
      // A body that does not decode is not read to its end
      request.abort();
      // fetch rejects, rather than answering, when the browser is offline or
      // the feed refuses the page's origin
      const error = err instanceof FeedError ? err : new FeedError('network');
      options.onStatus({ state: 'error', error, updatedAt });
    } finally {
      if (controller === request) {
        if (deadline !== undefined) clearTimeout(deadline);
        deadline = undefined;
        controller = undefined;
        endedAt = now();
        schedule();
      }
    }
  }

  // Back on the page, a feed reads when it is due by its plan, backoff and
  // Retry-After included; one loaded once does not read again
  const visibility = () => {
    if (page?.hidden) cancel();
    else if (endedAt === undefined) void read();
    else schedule();
  };
  page?.addEventListener('visibilitychange', visibility);

  return {
    /** A new key starts over: no age, no backoff, a first read at once. The same key changes nothing. */
    setSource(next?: LiveSource<T>, nextKey?: string) {
      if (stopped || (next && source && nextKey === key)) return;
      cancel();
      if (nextKey !== key) {
        updatedAt = undefined;
        endedAt = undefined;
        bytes = undefined;
        failures = 0;
      }
      source = next;
      key = nextKey;
      if (next) void read();
    },
    refresh: read,
    /** Plans the next read again after the policy changed. */
    reschedule() {
      if (controller === undefined) schedule();
    },
    stop() {
      stopped = true;
      cancel();
      source = undefined;
      page?.removeEventListener('visibilitychange', visibility);
    },
  };
}

export interface LivePollerOptions extends Pick<
  LiveReaderOptions<MapFeatureInput[]>,
  'fetch' | 'now' | 'page'
> {
  onFeatures: (id: string, features: MapFeatureInput[]) => void;
  onStatus: (id: string, status: LiveStatus) => void;
  policy?: () => LivePolicy;
}

const sources: Record<
  LiveFeedSpec['kind'],
  Omit<LiveSource<MapFeatureInput[]>, 'url'>
> = {
  'gtfs-rt-json': {
    accept: 'application/json',
    decode: decodeGtfsRtJson,
    count: (features) => features.length,
  },
  'siri-vm-xml': {
    accept: 'application/xml, text/xml',
    decode: decodeSiriVm,
    count: (features) => features.length,
  },
};

/** The map-feature mode of the home: one vehicle feed at a time, its positions as features of its layer. */
export function createLivePoller(options: LivePollerOptions) {
  let active: LiveFeedSpec | undefined;
  const reader = createLiveReader<MapFeatureInput[]>({
    ...options,
    policy:
      options.policy ?? (() => livePolicy(pollInterval, false, undefined)),
    onValue: (features) => options.onFeatures(active!.layerId, features),
    onStatus: (status) => options.onStatus(active!.layerId, status),
  });
  let stopped = false;
  return {
    setFeed(feed?: LiveFeedSpec) {
      if (stopped) return undefined;
      const replaced =
        active && active.layerId !== feed?.layerId ? active : undefined;
      const same =
        feed &&
        active &&
        feed.layerId === active.layerId &&
        feed.url === active.url &&
        feed.kind === active.kind;
      if (same) return undefined;
      active = feed;
      reader.setSource(
        feed && { url: feed.url, ...sources[feed.kind] },
        feed && `${feed.layerId} ${feed.kind} ${feed.url}`
      );
      return replaced;
    },
    refresh: reader.refresh,
    reschedule: reader.reschedule,
    stop() {
      stopped = true;
      reader.stop();
    },
  };
}
