// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { RealtimeFeed } from './model';

/** What a realtime feed holds, and so which view its body shows. */
export type RealtimeEntity = 'vehicles' | 'trips' | 'alerts';

/** An encoding of a feed, also the key of its name under viewers.realtime.formats. */
export type RealtimeFormatId =
  'gtfsRtJson' | 'gtfsRtProtobuf' | 'siriXml' | 'siriJson';

/** How a feed is read in one encoding. */
export interface RealtimeFormat {
  id: RealtimeFormatId;
  accept: string;
  decode: (body: ReadableStream<Uint8Array>) => Promise<RealtimeFeed>;
  // The words of the standard for its things: Route or Line, Trip or Journey
  terms: 'gtfsRt' | 'siri';
  // The entity of the decoded feed that holds the vehicle with this id
  vehicleEntity: (tree: unknown, id: string) => unknown;
}

/** What a realtime registry row hands the bodies of its entity. */
export interface RealtimeBodyProps {
  format: RealtimeFormatId;
}
