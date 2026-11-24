// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

/**
 * Query parameter that carries the catalog distribution through the dataset
 * routes. It identifies the distribution, it is never sent to the API.
 */
export const distributionIdQueryKey = 'distributionId';

/**
 * Query parameter with the area to show, `west,south,east,north` in decimal
 * degrees. The adapter of the distribution turns it into the API's own area
 * filter, the parameter itself is never sent to the API.
 */
export const bboxQueryKey = 'bbox';
