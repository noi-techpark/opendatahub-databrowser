// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { distributionOfSeries } from './useSeriesDistributions';

const of = (id: string, stype: string, filtered: boolean) => ({
  id,
  title: id,
  stype,
  filtered,
});

describe('distributionOfSeries', () => {
  const distributions = [
    of('bolzano-parking.latest', 'ParkingStation', true),
    of('parking-stations.latest', 'ParkingStation', false),
    of('e-charging-stations.latest', 'EChargingStation', true),
  ];

  it('prefers the sibling that filters nothing', () => {
    expect(distributionOfSeries(distributions, 'ParkingStation')?.id).toBe(
      'parking-stations.latest'
    );
  });

  it('takes a filtered one when it is the only one, and none for another type', () => {
    expect(distributionOfSeries(distributions, 'EChargingStation')?.id).toBe(
      'e-charging-stations.latest'
    );
    expect(distributionOfSeries(distributions, 'Bicycle')).toBeUndefined();
  });
});
