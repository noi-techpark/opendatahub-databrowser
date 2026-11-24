// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { adapterForStandard } from './adapters';
import { mergeFixedQuery } from './fixedQuery';

const combinable = (standard: string) =>
  adapterForStandard(standard)?.combinableParameters;

describe('mergeFixedQuery', () => {
  it('adds the fixed query to the user query', () => {
    expect(
      mergeFixedQuery({ pagenumber: '2' }, { tagfilter: 'museums' })
    ).toEqual({
      query: { pagenumber: '2', tagfilter: 'museums' },
      conflicts: [],
    });
  });

  it('does not report a user value that equals the fixed one', () => {
    expect(
      mergeFixedQuery({ tagfilter: 'museums' }, { tagfilter: 'museums' })
    ).toEqual({ query: { tagfilter: 'museums' }, conflicts: [] });
  });

  it('keeps a fixed value that is a list as it is', () => {
    expect(
      mergeFixedQuery({}, { tagfilter: ['a', 'b'] }).query.tagfilter
    ).toEqual(['a', 'b']);
  });
});

describe('content adapter merge', () => {
  const content = combinable('opendatahub-content');

  it('combines a user rawfilter with the fixed one', () => {
    const { query, conflicts } = mergeFixedQuery(
      { rawfilter: 'eq(Active,true)' },
      { rawfilter: "in(TagIds.[],'lifts')" },
      content
    );
    expect(query.rawfilter).toBe("and(in(TagIds.[],'lifts'),eq(Active,true))");
    expect(conflicts).toEqual([]);
  });

  it('keeps the fixed tagfilter, drops the user one and reports it', () => {
    const { query, conflicts } = mergeFixedQuery(
      { tagfilter: 'hiking' },
      { tagfilter: 'museums' },
      content
    );
    expect(query.tagfilter).toBe('museums');
    expect(conflicts).toEqual([
      { key: 'tagfilter', fixed: 'museums', user: 'hiking' },
    ]);
  });

  it('does not combine the timeseries where parameter', () => {
    const { query, conflicts } = mergeFixedQuery(
      { where: 'a.eq.1' },
      { where: 'b.eq.2' },
      content
    );
    expect(query.where).toBe('b.eq.2');
    expect(conflicts).toHaveLength(1);
  });
});

describe('timeseries adapter merge', () => {
  const timeseries = combinable('opendatahub-timeseries');

  it('combines a user where with the fixed one', () => {
    const { query, conflicts } = mergeFixedQuery(
      { where: 'sactive.eq.true' },
      { where: 'sorigin.eq."A22"' },
      timeseries
    );
    expect(query.where).toBe('and(sorigin.eq."A22",sactive.eq.true)');
    expect(conflicts).toEqual([]);
  });

  it('keeps a fixed single-valued parameter and reports the user one', () => {
    const { query, conflicts } = mergeFixedQuery(
      { limit: '10', select: 'sname' },
      { select: 'scode' },
      timeseries
    );
    expect(query).toEqual({ limit: '10', select: 'scode' });
    expect(conflicts).toEqual([
      { key: 'select', fixed: 'scode', user: 'sname' },
    ]);
  });

  it('leaves the user where alone when nothing is fixed', () => {
    expect(
      mergeFixedQuery({ where: 'sactive.eq.true' }, {}, timeseries).query.where
    ).toBe('sactive.eq.true');
  });
});
