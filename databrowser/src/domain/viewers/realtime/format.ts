// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { RealtimeFeed } from './model';

/** How one viewer reads its feed in the encoding a distribution serves. */
export interface RealtimeFormat {
  // The encoding, the key of its name under viewers.realtime.formats
  id: 'gtfsRtJson' | 'gtfsRtProtobuf' | 'siriXml' | 'siriJson';
  accept: string;
  decode: (body: ReadableStream<Uint8Array>) => Promise<RealtimeFeed>;
  // The words of the standard for its things: Route or Line, Trip or Journey
  terms: 'gtfsRt' | 'siri';
}

export type FormatOf = (mediaType: string | undefined) => RealtimeFormat;
