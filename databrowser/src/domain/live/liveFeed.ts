// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Distribution } from '../catalog/types';

export const pollInterval = 20_000;

export const maxFeedBytes = 3_000_000;

// A phone on a metered connection pays for every poll
export const maxPhoneFeedBytes = 1_000_000;

export type LiveKind = 'gtfs-rt-json' | 'siri-vm-xml';

export interface LiveFeed {
  url: string;
  kind: LiveKind;
}

export interface LiveFeedSpec extends LiveFeed {
  layerId: string;
}

// Only vehicle positions in a browser-readable format can be displayed on the map.
export function liveFeed(
  d: Pick<Distribution, 'standard' | 'mediaType' | 'nature' | 'accessURL'>
): LiveFeed | undefined {
  if (d.nature !== 'realtime') return undefined;
  let url: URL;
  try {
    url = new URL(d.accessURL);
  } catch {
    return undefined;
  }
  if (!['http:', 'https:'].includes(url.protocol)) return undefined;
  const media = d.mediaType.split(';')[0].trim().toLowerCase();
  if (
    d.standard.name === 'gtfs-rt' &&
    d.standard.entity === 'VehiclePosition' &&
    media === 'application/json'
  )
    return { url: url.href, kind: 'gtfs-rt-json' };
  if (
    d.standard.name === 'siri' &&
    ['VM', 'VehicleMonitoring'].includes(d.standard.entity ?? '') &&
    ['application/xml', 'text/xml'].includes(media)
  )
    return { url: url.href, kind: 'siri-vm-xml' };
  return undefined;
}

export type FeedFailure =
  'status' | 'size' | 'format' | 'url' | 'timeout' | 'network';

export class FeedError extends Error {
  constructor(
    readonly reason: FeedFailure,
    readonly status?: number
  ) {
    super(reason);
    this.name = 'FeedError';
  }
}

/** The body as text, read in pieces and given up on as soon as it passes the cap, whatever the headers said. */
export async function readCapped(response: Response, cap: number) {
  if (!response.body) {
    const text = await response.text();
    if (new TextEncoder().encode(text).length > cap)
      throw new FeedError('size');
    return text;
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let received = 0;
  let text = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    received += value.byteLength;
    if (received > cap) {
      await reader.cancel();
      throw new FeedError('size');
    }
    text += decoder.decode(value, { stream: true });
  }
  return text + decoder.decode();
}
