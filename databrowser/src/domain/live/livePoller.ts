// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { MapFeatureInput } from '@odh/design-system/map';
import { decodeGtfsRtJson, decodeSiriVm } from './liveDecode';
import {
  FeedError,
  maxFeedBytes,
  pollInterval,
  readCapped,
  type LiveFeedSpec,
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

export type LiveStatus =
  | { state: 'loading'; updatedAt?: number }
  | { state: 'ok' | 'empty'; updatedAt: number; count: number }
  | { state: 'too-large' | 'error'; error: FeedError; updatedAt?: number };

export interface LivePollerOptions {
  onFeatures: (id: string, features: MapFeatureInput[]) => void;
  onStatus: (id: string, status: LiveStatus) => void;
  /** Read before every request, so a page that turns narrow takes the smaller cap from its next read. */
  maxBytes?: () => number;
  fetch?: typeof fetch;
  now?: () => number;
  page?: Pick<Document, 'hidden' | 'addEventListener' | 'removeEventListener'>;
}

export function createLivePoller(options: LivePollerOptions) {
  const page =
    options.page ?? (typeof document === 'undefined' ? undefined : document);
  const fetcher = options.fetch ?? fetch;
  const now = options.now ?? Date.now;
  let active: LiveFeedSpec | undefined;
  let controller: AbortController | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let deadline: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;
  let updatedAt: number | undefined;
  let failures = 0;
  // An aborted reader must not publish or schedule
  function cancel() {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
    if (deadline !== undefined) clearTimeout(deadline);
    deadline = undefined;
    controller?.abort();
    controller = undefined;
  }
  async function read() {
    if (!active || stopped || page?.hidden) return;
    cancel();
    const feed = active;
    const request = new AbortController();
    controller = request;
    options.onStatus(feed.layerId, { state: 'loading', updatedAt });
    let asked: number | undefined;
    try {
      const load = async () => {
        const response = await fetcher(feed.url, {
          signal: request.signal,
          credentials: 'omit',
          headers: {
            Accept:
              feed.kind === 'gtfs-rt-json'
                ? 'application/json'
                : 'application/xml, text/xml',
          },
        });
        if (!response.ok) {
          if (response.status === 429)
            asked = retryAfterDelay(response.headers.get('Retry-After'), now());
          throw new FeedError('status', response.status);
        }
        const text = await readCapped(
          response,
          options.maxBytes?.() ?? maxFeedBytes
        );
        return feed.kind === 'gtfs-rt-json'
          ? decodeGtfsRtJson(text)
          : decodeSiriVm(text);
      };
      const features = await Promise.race([
        load(),
        new Promise<never>((_, reject) => {
          deadline = setTimeout(() => {
            reject(new FeedError('timeout'));
            request.abort();
          }, requestTimeout);
        }),
      ]);
      if (request.signal.aborted) return;
      failures = 0;
      updatedAt = now();
      options.onFeatures(feed.layerId, features);
      options.onStatus(feed.layerId, {
        state: features.length ? 'ok' : 'empty',
        updatedAt,
        count: features.length,
      });
    } catch (err) {
      if (
        request.signal.aborted &&
        !(err instanceof FeedError && err.reason === 'timeout')
      )
        return;
      failures += 1;
      // fetch rejects, rather than answering, when the browser is offline or
      // the feed refuses the page's origin
      const error = err instanceof FeedError ? err : new FeedError('network');
      options.onStatus(feed.layerId, {
        state: error.reason === 'size' ? 'too-large' : 'error',
        error,
        updatedAt,
      });
    } finally {
      if (controller === request) {
        if (deadline !== undefined) clearTimeout(deadline);
        deadline = undefined;
        controller = undefined;
        // Retry-After may lengthen the backoff, never shorten it
        if (!stopped && !page?.hidden && active === feed)
          timer = setTimeout(
            () => void read(),
            Math.min(
              Math.max(
                asked ?? 0,
                pollInterval * 2 ** Math.max(0, failures - 1)
              ),
              maxBackoff
            )
          );
      }
    }
  }
  const visibility = () => {
    if (page?.hidden) cancel();
    else void read();
  };
  page?.addEventListener('visibilitychange', visibility);
  return {
    setFeed(feed?: LiveFeedSpec) {
      if (stopped) return undefined;
      if (
        feed &&
        active &&
        feed.layerId === active.layerId &&
        feed.url === active.url &&
        feed.kind === active.kind
      )
        return undefined;
      const replaced =
        active && active.layerId !== feed?.layerId ? active : undefined;
      cancel();
      if (active?.layerId !== feed?.layerId || active?.url !== feed?.url) {
        updatedAt = undefined;
        failures = 0;
      }
      active = feed;
      if (feed) void read();
      return replaced;
    },
    refresh: read,
    stop() {
      stopped = true;
      cancel();
      active = undefined;
      page?.removeEventListener('visibilitychange', visibility);
    },
  };
}
