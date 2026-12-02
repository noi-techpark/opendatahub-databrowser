// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import {
  highlightParts,
  holdsWord,
  matchesWords,
  searchWords,
  wordsOf,
} from './searchTerm';

describe('searchWords and matchesWords', () => {
  it('splits a search into words that may each be found in another text', () => {
    const words = searchWords('  Air  A22 ');
    expect(words).toEqual(['air', 'a22']);
    expect(
      matchesWords(words, 'Air quality stations', 'air-quality.a22.timeseries')
    ).toBe(true);
    expect(matchesWords(words, 'Air quality stations')).toBe(false);
  });

  it.each([
    ['sta', 'Parking facilities by STA', true],
    ['sta', 'Parking stations', true],
    ['sta', 'Pista ciclabile', false],
    ['tren', 'by the Province of Trento', true],
    ['rento', 'by the Province of Trento', false],
    ['gtfs-rt', 'STA vehicle positions (GTFS-RT protobuf)', true],
    ['sudtirol', 'Südtirol Mobilität', true],
    ['a22', 'Traffic forecasts by A22', true],
  ])('"%s" begins a word of "%s": %s', (search, text, found) => {
    expect(matchesWords(searchWords(search), text)).toBe(found);
  });

  it('skips the words it is told to', () => {
    const skip = wordsOf('static', 'opendatahub-timeseries');
    expect(holdsWord('Parking facilities by STA, static', 'stati', skip)).toBe(
      false
    );
    expect(holdsWord('Parking facilities by STA, static', 'sta', skip)).toBe(
      true
    );
    expect(holdsWord('Car sharing cars, timeseries', 'time', skip)).toBe(false);
  });
});

describe('highlightParts', () => {
  const marked = (text: string, search: string) =>
    highlightParts(text, searchWords(search))
      .filter((p) => p.match)
      .map((p) => p.text);

  it('marks every word a search word begins, whatever the case', () => {
    expect(marked('Air quality stations by A22', 'sta')).toEqual(['sta']);
    expect(marked('Pista by STA', 'sta')).toEqual(['STA']);
    expect(marked('Air quality stations by A22', 'air a22')).toEqual([
      'Air',
      'A22',
    ]);
  });

  it('marks text with accents found without them', () => {
    expect(marked('Südtirol Mobilität', 'mobilitat')).toEqual(['Mobilität']);
  });

  it('marks nothing in a skipped word', () => {
    expect(
      highlightParts('Parking by STA, static', ['sta'], wordsOf('static'))
        .filter((p) => p.match)
        .map((p) => p.text)
    ).toEqual(['STA']);
  });

  it('keeps the text whole when nothing is searched', () => {
    expect(highlightParts('Parking', [])).toEqual([
      { text: 'Parking', match: false },
    ]);
  });
});
