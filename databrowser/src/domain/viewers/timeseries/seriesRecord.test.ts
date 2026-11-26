// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { seriesOfRecord } from './seriesRecord';

const parking = {
  standard: { name: 'opendatahub-timeseries', entity: 'ParkingStation' },
};

describe('seriesOfRecord', () => {
  it('reads a series key of the distribution station type', () => {
    expect(seriesOfRecord('ParkingStation~105~occupied~300', parking)).toEqual({
      stype: 'ParkingStation',
      scode: '105',
      tname: 'occupied',
      mperiod: 300,
    });
  });

  it('takes a key of another station type, or a station code, for a station', () => {
    expect(
      seriesOfRecord('EChargingStation~EC1~number-available~1', parking)
    ).toBeUndefined();
    expect(seriesOfRecord('105', parking)).toBeUndefined();
    expect(
      seriesOfRecord('ParkingStation~105~occupied~300', {
        standard: { name: 'opendatahub-timeseries' },
      })
    ).toBeUndefined();
  });
});
