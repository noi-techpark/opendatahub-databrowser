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

/** Whether every word is held by one of the texts. */
export const matchesWords = (
  words: readonly string[],
  ...texts: (string | undefined)[]
): boolean => {
  const all = texts
    .filter((text): text is string => text != null)
    .map(normalizeTerm);
  return words.every((word) => all.some((text) => text.includes(word)));
};

export interface TextPart {
  text: string;
  match: boolean;
}

/**
 * A text cut into the parts that hold one of the words and those that do
 * not, compared as the lists compare: without case or accents.
 */
export const highlightParts = (
  text: string,
  words: readonly string[]
): TextPart[] => {
  if (words.length === 0) return [{ text, match: false }];
  // Each character of the text, normalized, with where it starts
  let folded = '';
  const startOf: number[] = [];
  [...text].forEach((char, i, chars) => {
    const at = chars.slice(0, i).join('').length;
    for (const piece of normalizeChar(char)) {
      folded += piece;
      startOf.push(at);
    }
  });
  const marked = new Array<boolean>(text.length).fill(false);
  for (const word of words) {
    let from = folded.indexOf(word);
    while (from >= 0) {
      const start = startOf[from];
      const lastAt = startOf[from + word.length - 1];
      const end = lastAt + (text.codePointAt(lastAt)! > 0xffff ? 2 : 1);
      marked.fill(true, start, end);
      from = folded.indexOf(word, from + 1);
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
