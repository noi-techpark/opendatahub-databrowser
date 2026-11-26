// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { mobilityPagination } from './mobilityPagination';

const rows = (count: number) => Array.from({ length: count }, (_, i) => i);

describe('mobilityPagination', () => {
  it('knows no total after a full page, and any page can be asked for', () => {
    expect(
      mobilityPagination({ offset: 15, limit: 15, data: rows(15) })
    ).toEqual({
      totalItems: undefined,
      pageCount: Infinity,
      pageSize: 15,
      currentPage: 2,
      hasPrevious: true,
      hasNext: true,
      hasPagination: true,
    });
  });

  it('counts the records up to a short last page', () => {
    expect(
      mobilityPagination({ offset: 30, limit: 25, data: rows(16) })
    ).toMatchObject({ totalItems: 46, pageCount: 2, hasNext: false });
  });

  it('counts a short last page of a few records after the first', () => {
    expect(
      mobilityPagination({ offset: 30, limit: 15, data: rows(6) })
    ).toMatchObject({ totalItems: 36, currentPage: 3, hasPrevious: true });
  });

  it('counts an empty first page', () => {
    expect(
      mobilityPagination({ offset: 0, limit: 25, data: rows(0) })
    ).toMatchObject({ totalItems: 0 });
  });

  it('knows no total on an empty page past the end', () => {
    expect(
      mobilityPagination({ offset: 900, limit: 25, data: rows(0) })
    ).toMatchObject({
      totalItems: undefined,
      pageCount: Infinity,
      hasPrevious: true,
      hasNext: false,
    });
  });
});
