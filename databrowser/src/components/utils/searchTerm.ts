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
