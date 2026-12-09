// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

/**
 * Query parameter that carries the catalog dataset through the routes of the
 * databrowser's own datasets. It identifies the dataset, it is never sent to the API.
 */
export const catalogDatasetIdQueryKey = 'catalogDatasetId';

/**
 * Query parameter with the area to show, `west,south,east,north` in decimal
 * degrees. The adapter of the dataset turns it into the API's own area
 * filter, the parameter itself is never sent to the API.
 */
export const bboxQueryKey = 'bbox';

/**
 * Query parameter with the text of a table's search box. The adapter of the
 * dataset turns it into the API's own search, the parameter itself is never
 * sent to the API.
 */
export const searchQueryKey = 'searchfilter';
