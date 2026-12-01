// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { highlightParts, matchesWords, searchWords } from './searchTerm';

describe('searchWords and matchesWords', () => {
  it('splits a search into words that may each be found in another text', () => {
    const words = searchWords('  Air  A22 ');
    expect(words).toEqual(['air', 'a22']);
    expect(
      matchesWords(words, 'Air quality stations', 'air-quality.a22.timeseries')
    ).toBe(true);
    expect(matchesWords(words, 'Air quality stations')).toBe(false);
  });
});

describe('highlightParts', () => {
  const marked = (text: string, search: string) =>
    highlightParts(text, searchWords(search))
      .filter((p) => p.match)
      .map((p) => p.text);

  it('marks every place a word is found, whatever the case', () => {
    expect(marked('Air quality stations by A22', 'sta')).toEqual(['sta']);
    expect(marked('Air quality stations by A22', 'air a22')).toEqual([
      'Air',
      'A22',
    ]);
  });

  it('marks text with accents found without them', () => {
    expect(marked('Südtirol Mobilität', 'mobilitat')).toEqual(['Mobilität']);
  });

  it('keeps the text whole when nothing is searched', () => {
    expect(highlightParts('Parking', [])).toEqual([
      { text: 'Parking', match: false },
    ]);
  });
});
