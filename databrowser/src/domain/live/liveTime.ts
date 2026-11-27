// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { format } from 'date-fns';
import { DEFAULT_DATE_TIME_FORMAT } from '../../config/utils';

export const dateTime = (ms: number) =>
  format(ms, `${DEFAULT_DATE_TIME_FORMAT}:ss`);

export const clockTime = (ms: number) => format(ms, 'HH:mm');

/** An age in whole seconds as the `live.age` messages take it. */
export const age = (seconds: number) => {
  const s = Math.max(0, Math.round(seconds));
  if (s < 60) return { key: 'live.age.seconds', params: { s } };
  if (s < 3600)
    return {
      key: 'live.age.minutes',
      params: { m: Math.floor(s / 60), s: s % 60 },
    };
  return {
    key: 'live.age.hours',
    params: { h: Math.floor(s / 3600), m: Math.floor((s % 3600) / 60) },
  };
};

/** Bytes as megabytes or kilobytes, one decimal. */
export const byteSize = (bytes: number) =>
  bytes >= 1_000_000
    ? { key: 'live.bytes.mb', params: { n: (bytes / 1_000_000).toFixed(1) } }
    : { key: 'live.bytes.kb', params: { n: (bytes / 1000).toFixed(1) } };
