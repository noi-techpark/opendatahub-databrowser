// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { tourTarget, type TourText } from 'opendatahub-vue-design';
import { messagesFor } from './messages';
import type { TourStepText } from './messages/types';

// The pieces the steps of a tour are declared with: texts by step id, table
// rows by their hooks, addresses read from the page

export const inPage = (selector: string): boolean =>
  document.querySelector(selector) != null;

/** The link that opens a table row: the eye on a desktop, the row itself on a phone. */
const rowLink = (row: string): string[] => [
  `${row} ${tourTarget('row-open')}`,
  `${row} ${tourTarget('row-anchor')}`,
];

/**
 * A row to open, highlighted whole. It matches once its link is there: the eye
 * on a desktop, the row itself on a phone.
 */
export const rowToOpen = (row: string): string =>
  `${row}:has(${tourTarget('row-open')}, ${tourTarget('row-anchor')})`;

/** A row of a table by its place, for records whose ids come and go. */
export const rowAt = (index: number): string =>
  `${tourTarget('row')}[data-tour-index="${index}"]`;

export const firstRow = rowAt(0);

/** The keys of the rows at these places in the table on the page. */
export const rowKeys = (indices: readonly number[]): string[] =>
  indices
    .map((index) => document.querySelector(rowAt(index)))
    .map((row) => row?.getAttribute('data-tour-key'))
    .filter((key): key is string => key != null);

/** The address the first row of the table on the page opens, if there is one. */
export const firstRowAddress = (): string | undefined =>
  rowLink(firstRow)
    .map((selector) => document.querySelector(selector))
    .find((link) => link != null)
    ?.getAttribute('href') ?? undefined;

const field =
  (pick: (language: string) => TourStepText, part: keyof TourStepText) =>
  (language: string) =>
    pick(language)[part];

/**
 * The texts of step `id`: its title and body, and the action it asks for or,
 * on an info step, what comes next. Every language has the same parts.
 */
export const stepText = (
  id: string
): {
  title: TourText;
  body: TourText;
  action?: TourText;
  nextHint?: TourText;
} => {
  const texts = (language: string) => messagesFor(language).steps[id];
  const english = messagesFor('en').steps[id];
  return {
    title: (language) => texts(language).title,
    body: (language) => texts(language).body,
    ...(english.action
      ? { action: (language: string) => texts(language).action ?? '' }
      : {}),
    ...(english.nextHint
      ? { nextHint: (language: string) => texts(language).nextHint ?? '' }
      : {}),
  };
};

/** The card step `id` shows when its target did not appear. */
export const altText = (
  id: string
): { altTitle: TourText; altBody: TourText } => ({
  altTitle: field(
    (language) => messagesFor(language).alternatives[id],
    'title'
  ),
  altBody: field((language) => messagesFor(language).alternatives[id], 'body'),
});

export const openerText =
  (opener: string): TourText =>
  (language) =>
    messagesFor(language).openers[opener];
