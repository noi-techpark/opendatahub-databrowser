// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { HistoryPoint } from './rows';

export interface CsvSeries {
  key: string;
  label: string;
  station?: string;
  unit: string;
  points: readonly HistoryPoint[];
}

// The column names, worded by the caller
export interface CsvHeader {
  series: string;
  station: string;
  dataType: string;
  unit: string;
  time: string;
  value: string;
}

// A spreadsheet runs a cell that starts like a formula; text read from the
// API is kept as text
const neutral = (text: string) =>
  /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;

const field = (value: string): string =>
  /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;

const line = (values: string[]) => values.map(field).join(',');

// One line per value, every value as it was read, times in UTC. The byte
// order mark makes spreadsheets read the file as UTF-8
export const toCsv = (
  series: readonly CsvSeries[],
  header: CsvHeader
): string =>
  '﻿' +
  [
    line([
      header.series,
      header.station,
      header.dataType,
      header.unit,
      header.time,
      header.value,
    ]),
    ...series.flatMap((s) =>
      s.points.map((p) =>
        line([
          neutral(s.key),
          neutral(s.station ?? ''),
          neutral(s.label),
          neutral(s.unit),
          new Date(p.t).toISOString(),
          typeof p.value === 'number' ? String(p.value) : neutral(p.value),
        ])
      )
    ),
  ].join('\r\n') +
  '\r\n';
