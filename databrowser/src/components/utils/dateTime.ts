// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { format, isValid, parseISO } from 'date-fns';
import { DEFAULT_DATE_TIME_FORMAT } from '@/config/utils';

/** A moment as every page of the databrowser writes it: `27.11.2026 15:23`. */
export const formatDateTime = (
  ms: number,
  options: { seconds?: boolean } = {}
) =>
  format(
    ms,
    options.seconds
      ? `${DEFAULT_DATE_TIME_FORMAT}:ss`
      : DEFAULT_DATE_TIME_FORMAT
  );

/** The time of day of a moment, `15:23`. */
export const formatClock = (ms: number) => format(ms, 'HH:mm');

/** A text that is most often an RFC 3339 time, written as a moment, else as it came. */
export const formatDateTimeText = (value: string) => {
  const date = parseISO(value);
  return isValid(date) ? formatDateTime(date.getTime()) : value;
};
