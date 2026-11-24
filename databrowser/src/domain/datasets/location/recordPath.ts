// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { DatasetPath } from '../config/types';

/**
 * The path a single record of a distribution is read from. A timeseries
 * record is a station, read through the path of its type: the API location
 * appends the latest-measurement selector itself, so a distribution path that
 * already ends in one is cut back to type level.
 */
export const computeRecordPathSegments = (
  domain: string | undefined,
  pathSegments: DatasetPath
): DatasetPath =>
  domain === 'mobility' && pathSegments.length > 3
    ? pathSegments.slice(0, 3)
    : pathSegments;
