// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

/** A term as the lists compare it: without case, accents and surrounding space. */
export const normalizeTerm = (text: string): string =>
  text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();

/** Whether any of the texts holds the normalized term. */
export const matchesTerm = (
  term: string,
  ...texts: (string | undefined)[]
): boolean =>
  texts.some((text) => text != null && normalizeTerm(text).includes(term));

/** The words of a search, each normalized; none for a blank search. */
export const searchWords = (text: string): string[] =>
  normalizeTerm(text).split(/\s+/).filter(Boolean);

const isWordCharacter = (char: string | undefined) =>
  char != null && /[\p{L}\p{N}]/u.test(char);

const wordAt = (folded: string, at: number) => {
  let end = at;
  while (isWordCharacter(folded[end])) end += 1;
  return folded.slice(at, end);
};

/**
 * Where a word begins a word of a normalized text, as "sta" begins "STA" and
 * "stations" but not "pista"; never inside one of the skipped words.
 */
const wordStarts = (
  folded: string,
  word: string,
  skip: ReadonlySet<string>
): number[] => {
  const starts: number[] = [];
  for (
    let at = folded.indexOf(word);
    at >= 0;
    at = folded.indexOf(word, at + 1)
  ) {
    if (!isWordCharacter(folded[at - 1]) && !skip.has(wordAt(folded, at))) {
      starts.push(at);
    }
  }
  return starts;
};

const noWords: ReadonlySet<string> = new Set();

/**
 * The words of a text, normalized, as a set to skip: the words of a label that
 * every result of its kind carries.
 */
export const wordsOf = (...texts: string[]): Set<string> =>
  new Set(
    texts.flatMap((text) =>
      normalizeTerm(text)
        .split(/[^\p{L}\p{N}]+/u)
        .filter(Boolean)
    )
  );

/** Whether a normalized search word begins a word of the text, skipping some. */
export const holdsWord = (
  text: string | undefined,
  word: string,
  skip: ReadonlySet<string> = noWords
): boolean =>
  text != null && wordStarts(normalizeTerm(text), word, skip).length > 0;

/** Whether a normalized search word is a whole word of the text, skipping some. */
export const holdsWholeWord = (
  text: string | undefined,
  word: string,
  skip: ReadonlySet<string> = noWords
): boolean => {
  if (text == null) return false;
  const folded = normalizeTerm(text);
  return wordStarts(folded, word, skip).some(
    (at) => !isWordCharacter(folded[at + word.length])
  );
};

/** Whether every word begins a word of one of the texts. */
export const matchesWords = (
  words: readonly string[],
  ...texts: (string | undefined)[]
): boolean =>
  words.every((word) => texts.some((text) => holdsWord(text, word)));

export interface TextPart {
  text: string;
  match: boolean;
}

/**
 * A text cut into the parts where one of the words begins a word and those
 * that do not, compared as the lists compare: without case or accents, and
 * never inside a skipped word.
 */
export const highlightParts = (
  text: string,
  words: readonly string[],
  skip: ReadonlySet<string> = noWords
): TextPart[] => {
  if (words.length === 0) return [{ text, match: false }];
  // Each character of the text, normalized, with where it starts
  let folded = '';
  const startOf: number[] = [];
  let at = 0;
  for (const char of text) {
    for (const piece of normalizeChar(char)) {
      folded += piece;
      startOf.push(at);
    }
    at += char.length;
  }
  const marked = new Array<boolean>(text.length).fill(false);
  for (const word of words) {
    for (const from of wordStarts(folded, word, skip)) {
      const start = startOf[from];
      const lastAt = startOf[from + word.length - 1];
      const end = lastAt + (text.codePointAt(lastAt)! > 0xffff ? 2 : 1);
      marked.fill(true, start, end);
    }
  }
  const parts: TextPart[] = [];
  for (let i = 0; i < text.length; i += 1) {
    const last = parts.at(-1);
    if (last != null && last.match === marked[i]) last.text += text[i];
    else parts.push({ text: text[i], match: marked[i] });
  }
  return parts;
};

// One character as normalizeTerm folds it, without trimming
const normalizeChar = (char: string): string =>
  char.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
