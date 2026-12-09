// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { DatasetDomain, DatasetQuery } from '../types';
import { removePaginationParamIfSearchOrFiltersChanged } from './utils';

const query = (stringified: Record<string, string>): DatasetQuery => ({
  raw: stringified,
  stringified,
  default: {},
});

describe('removePaginationParamIfSearchOrFiltersChanged', () => {
  it.each<[DatasetDomain, string, string]>([
    ['tourism', 'searchfilter', 'pagenumber'],
    ['tourism', 'rawfilter', 'pagenumber'],
    ['mobility', 'searchfilter', 'offset'],
    ['mobility', 'where', 'offset'],
  ])('goes to the first %s page when %s changes', (domain, key, page) => {
    const location = { [page]: '3', [key]: 'new' };
    expect(
      removePaginationParamIfSearchOrFiltersChanged(
        domain,
        query({ [key]: 'new' }),
        query({ [key]: 'old' }),
        location
      )
    ).toEqual({ updateRoute: true, routeQuery: { [key]: 'new' } });
  });

  it('keeps the page when neither search nor filters change', () => {
    const location = { offset: '3', limit: '50' };
    expect(
      removePaginationParamIfSearchOrFiltersChanged(
        'mobility',
        query({ limit: '50' }),
        query({ limit: '25' }),
        location
      )
    ).toEqual({ updateRoute: false, routeQuery: location });
  });
});
