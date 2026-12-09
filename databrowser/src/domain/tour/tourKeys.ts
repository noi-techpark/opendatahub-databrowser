// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { TourKeys } from 'opendatahub-vue-design';

// The address keys of a guided tour, spelled as discovery and the console
// spell them, so a tour crosses the three apps
export const tourKeys: TourKeys = {
  tour: 'tour',
  step: 'step',
  language: 'tl',
};

export const tourQueryKeys: readonly string[] = Object.values(tourKeys);

const keyOf = (part: string): string => {
  const raw = part.split('=', 1)[0] ?? '';
  try {
    return decodeURIComponent(raw);
  } catch {
    // A malformed escape is a foreign key: kept as written
    return raw;
  }
};

/** `fullPath` without the tour keys; every other parameter keeps its spelling. */
export const withoutTourKeys = (fullPath: string): string => {
  const hashAt = fullPath.indexOf('#');
  const hash = hashAt >= 0 ? fullPath.slice(hashAt) : '';
  const rest = hashAt >= 0 ? fullPath.slice(0, hashAt) : fullPath;
  const queryAt = rest.indexOf('?');
  if (queryAt < 0) return fullPath;
  const kept = rest
    .slice(queryAt + 1)
    .split('&')
    .filter((part) => part !== '' && !tourQueryKeys.includes(keyOf(part)));
  const path = rest.slice(0, queryAt);
  return `${path}${kept.length > 0 ? `?${kept.join('&')}` : ''}${hash}`;
};
