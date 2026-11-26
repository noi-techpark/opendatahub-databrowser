// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { Distribution } from '../../catalog/types';
import { parseSeriesKey, SeriesRef } from '../../timeseries/seriesKey';

// A record of a series distribution is a series when its id is a series key
// of the distribution's own station type; any other id is a station, as in
// the links of the table the series list replaced
export const seriesOfRecord = (
  recordId: string,
  distribution: Pick<Distribution, 'standard'>
): SeriesRef | undefined => {
  const ref = parseSeriesKey(recordId);
  return ref != null && ref.stype === distribution.standard.entity
    ? ref
    : undefined;
};
