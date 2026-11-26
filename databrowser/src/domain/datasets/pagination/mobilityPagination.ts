// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { minPageSize } from '../ui/tableView/defaultValues';
import { Pagination, WithMobilityPagination } from './types';

export const mobilityPagination = (
  data: WithMobilityPagination
): Pagination => {
  // A first page with fewer than minPageSize records holds them all
  if (data.offset === 0 && data.data.length < minPageSize) {
    return {
      totalItems: data.data.length,
      pageCount: 1,
      pageSize: data.data.length,
      currentPage: 1,
      hasPrevious: false,
      hasNext: false,
      hasPagination: false,
    };
  }

  // The API counts nothing: after a full page the total is unknown, though
  // any page can be asked for. A short page with rows, or the first page,
  // ends the list and gives the total; an empty page past the end does not
  const pageSize = data.limit;
  const currentPage = Math.floor(data.offset / pageSize) + 1;
  const hasPrevious = data.offset > 0;
  const hasNext = data.data.length === pageSize;
  const last = !hasNext && (data.data.length > 0 || data.offset === 0);

  return {
    totalItems: last ? data.offset + data.data.length : undefined,
    pageCount: last ? currentPage : Infinity,
    pageSize,
    currentPage,
    hasPrevious,
    hasNext,
    hasPagination: hasPrevious || hasNext,
  };
};
