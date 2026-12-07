// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { viewerLookup } from '../viewers/registry';
import { chartsOf } from './catalogDatasetCharts';
import { registerViewerLookup } from './viewerLookup';

const catalogDataset = (standard: string, nature: 'static' | 'realtime') => ({
  standard: { name: standard },
  nature,
});

describe('the viewer lookup', () => {
  it('takes the same registration again and refuses a different one', () => {
    expect(() => registerViewerLookup(viewerLookup)).not.toThrow();
    expect(() => registerViewerLookup({ ...viewerLookup })).toThrow(
      /already registered/
    );
  });
});

describe('chartsOf', () => {
  it.each([
    ['opendatahub-timeseries', 'static', 'stations'],
    ['opendatahub-timeseries', 'realtime', 'series'],
    ['no-such-standard', 'static', 'none'],
  ] as const)('says what %s %s draws: %s', (standard, nature, charts) => {
    expect(chartsOf(catalogDataset(standard, nature))).toBe(charts);
  });
});
