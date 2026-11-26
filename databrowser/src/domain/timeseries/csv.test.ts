// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { CsvHeader, toCsv } from './csv';

const header: CsvHeader = {
  series: 'series',
  station: 'station',
  dataType: 'data type',
  unit: 'unit',
  time: 'time',
  value: 'value',
};

const lines = (csv: string) => csv.slice(1).split('\r\n');

describe('toCsv', () => {
  it('starts with a byte order mark and writes one line per value', () => {
    const csv = toCsv(
      [
        {
          key: 'ParkingStation~103~occupied~300',
          label: 'Occupied spaces',
          station: 'Parking "Walther", Bolzano',
          unit: 'spaces',
          points: [
            { t: Date.UTC(2026, 10, 25, 11, 0), value: 251 },
            { t: Date.UTC(2026, 10, 25, 11, 5), value: -2.5 },
          ],
        },
        {
          key: 'ParkingStation~103~level~1800',
          label: 'Level',
          unit: '',
          points: [{ t: Date.UTC(2026, 10, 25, 11, 0), value: 'LOW' }],
        },
      ],
      header
    );
    expect(csv.startsWith('﻿')).toBe(true);
    expect(lines(csv)).toEqual([
      'series,station,data type,unit,time,value',
      'ParkingStation~103~occupied~300,"Parking ""Walther"", Bolzano",Occupied spaces,spaces,2026-11-25T11:00:00.000Z,251',
      'ParkingStation~103~occupied~300,"Parking ""Walther"", Bolzano",Occupied spaces,spaces,2026-11-25T11:05:00.000Z,-2.5',
      'ParkingStation~103~level~1800,,Level,,2026-11-25T11:00:00.000Z,LOW',
      '',
    ]);
  });

  it('keeps text that starts like a formula as text, numbers as numbers', () => {
    const csv = toCsv(
      [
        {
          key: 'k',
          label: '=HYPERLINK("x")',
          station: '+39 Station',
          unit: '@unit',
          points: [
            { t: 0, value: '-minus' },
            { t: 0, value: -1 },
          ],
        },
      ],
      header
    );
    expect(lines(csv).slice(1, 3)).toEqual([
      `k,'+39 Station,"'=HYPERLINK(""x"")",'@unit,1970-01-01T00:00:00.000Z,'-minus`,
      `k,'+39 Station,"'=HYPERLINK(""x"")",'@unit,1970-01-01T00:00:00.000Z,-1`,
    ]);
  });

  it('writes the header alone without values', () => {
    expect(lines(toCsv([], header))).toEqual([
      'series,station,data type,unit,time,value',
      '',
    ]);
  });
});
