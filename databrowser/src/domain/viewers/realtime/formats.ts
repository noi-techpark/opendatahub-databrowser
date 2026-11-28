// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { RealtimeFormat, RealtimeFormatId } from './format';
import { gtfsRtJson, gtfsRtProtobuf } from './gtfsRt';
import { siriJson, siriXml } from './siri';

// Loaded with the bodies, so the registry names a format without its decoder
export const realtimeFormats: Readonly<
  Record<RealtimeFormatId, RealtimeFormat>
> = { gtfsRtJson, gtfsRtProtobuf, siriXml, siriJson };
