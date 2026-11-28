// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Distribution } from '../catalog/types';
import type { LiveFeed } from '../live/liveFeed';
import { findViewerRow } from './registry';

/** The feed the home's map draws for a distribution, as its registry row declares. */
export function liveFeed(
  d: Pick<Distribution, 'standard' | 'mediaType' | 'nature' | 'accessURL'>
): LiveFeed | undefined {
  const kind = findViewerRow(d)?.live;
  if (kind == null) return undefined;
  let url: URL;
  try {
    url = new URL(d.accessURL);
  } catch {
    return undefined;
  }
  return ['http:', 'https:'].includes(url.protocol)
    ? { url: url.href, kind }
    : undefined;
}
