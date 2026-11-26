// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { adapterForFamily } from '../../../../catalog/adapters';
import { computeExportUrl } from './exportUrl';

const content = adapterForFamily('content').allRows;
const timeseries = adapterForFamily('timeseries').allRows;

describe('computeExportUrl', () => {
  it('asks the content API for every record of the table', () => {
    expect(
      computeExportUrl(
        'https://tourism.api.opendatahub.com/v1/Accommodation?pagesize=15&pagenumber=2&rawfilter=eq(Active,true)',
        undefined,
        content
      )
    ).toBe(
      'https://tourism.api.opendatahub.com/v1/Accommodation?pagesize=1000000&pagenumber=2&rawfilter=eq%28Active%2Ctrue%29'
    );
  });

  it('asks the timeseries API for every record of the table', () => {
    expect(
      computeExportUrl(
        'https://mobility.api.opendatahub.com/v2/flat/ParkingStation?limit=15&offset=0',
        undefined,
        timeseries
      )
    ).toBe(
      'https://mobility.api.opendatahub.com/v2/flat/ParkingStation?limit=1000000&offset=0'
    );
  });

  it('exports the table of a record page', () => {
    expect(
      computeExportUrl(
        'https://tourism.api.opendatahub.com/v1/Accommodation/A.B(1)',
        'A.B(1)',
        content
      )
    ).toBe(
      'https://tourism.api.opendatahub.com/v1/Accommodation?pagesize=1000000'
    );
  });

  it('has nothing to export without a URL or an API family', () => {
    expect(computeExportUrl(undefined, undefined, content)).toBeUndefined();
    expect(computeExportUrl('not a url', undefined, content)).toBeUndefined();
    expect(
      computeExportUrl('https://example.org/x', undefined, undefined)
    ).toBeUndefined();
  });
});
