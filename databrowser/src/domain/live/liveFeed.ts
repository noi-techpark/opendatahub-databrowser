// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Distribution } from '../catalog/types';

export const pollInterval = 20_000;

// A phone on a metered connection pays for every poll: it polls this many
// times slower, and above its smaller threshold it loads a feed once
export const phoneSlowdown = 3;

/** Above this many bytes per read a feed is large: the page says so and offers how to refresh it. */
export const largeFeedBytes = 3_000_000;

export const largePhoneFeedBytes = 1_000_000;

/** How a large feed is refreshed: polled, read once on loading the page, or read on request. */
export const largeFeedChoices = ['live', 'once', 'manual'] as const;

export type LargeFeedChoice = (typeof largeFeedChoices)[number];

export interface LivePolicy {
  interval: number;
  threshold: number;
  // What a read above the threshold does next
  large: LargeFeedChoice;
}

/** The refresh rules of a device: `chosen` is the person's choice for a large feed, from the URL. */
export const livePolicy = (
  interval: number,
  phone: boolean,
  chosen: LargeFeedChoice | undefined
): LivePolicy => ({
  interval: phone ? interval * phoneSlowdown : interval,
  threshold: phone ? largePhoneFeedBytes : largeFeedBytes,
  large: chosen ?? (phone ? 'once' : 'live'),
});

export type LiveKind = 'gtfs-rt-json' | 'siri-vm-xml';

export interface LiveFeed {
  url: string;
  kind: LiveKind;
}

export interface LiveFeedSpec extends LiveFeed {
  layerId: string;
}

// The home's map draws the vehicle positions of JSON and XML feeds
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
  'status' | 'format' | 'encoding' | 'url' | 'timeout' | 'network';

export class FeedError extends Error {
  constructor(
    readonly reason: FeedFailure,
    readonly status?: number
  ) {
    super(reason);
    this.name = 'FeedError';
  }
}
