// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { dataTypeEntriesOf, findDataTypes } from './dataTypes';

const entries = dataTypeEntriesOf([
  {
    stype: 'MeteoStation',
    tname: 'air-temperature',
    tdescription: 'Air temperature',
    tunit: '°C',
  },
  { stype: 'EnvironmentStation', tname: 'air-temperature', tunit: '°C' },
  {
    stype: 'EnvironmentStation',
    tname: 'NO2-Alphasense',
    tdescription: 'Nitrogen dioxide',
    tunit: 'µg/m³',
  },
  { stype: 'ParkingStation', tname: 'free', tdescription: '' },
]);

describe('dataTypeEntriesOf', () => {
  it('merges the station types of a data type name and keeps its label and unit', () => {
    expect(entries).toEqual([
      {
        tname: 'air-temperature',
        description: 'Air temperature',
        unit: '°C',
        stypes: ['EnvironmentStation', 'MeteoStation'],
      },
      { tname: 'free', stypes: ['ParkingStation'] },
      {
        tname: 'NO2-Alphasense',
        description: 'Nitrogen dioxide',
        unit: 'µg/m³',
        stypes: ['EnvironmentStation'],
      },
    ]);
  });
});

describe('findDataTypes', () => {
  const names = (text?: string, stypes?: string[]) =>
    findDataTypes(entries, text, stypes && new Set(stypes)).map((e) => e.tname);

  it('matches name and description without case or accents', () => {
    expect(names('TEMP')).toEqual(['air-temperature']);
    expect(names('dioxide')).toEqual(['NO2-Alphasense']);
    expect(names('  ')).toEqual(['air-temperature', 'free', 'NO2-Alphasense']);
  });

  it('keeps the data types of the narrowed station types', () => {
    expect(names(undefined, ['EnvironmentStation'])).toEqual([
      'air-temperature',
      'NO2-Alphasense',
    ]);
    expect(names('free', ['MeteoStation'])).toEqual([]);
  });
});
