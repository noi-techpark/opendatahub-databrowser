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
export const rowLink = (row: string): string[] => [
  `${row} ${tourTarget('row-open')}`,
  `${row} ${tourTarget('row-anchor')}`,
];

/** The first row of a table, for records whose ids come and go. */
export const firstRow = `${tourTarget('row')}[data-tour-index="0"]`;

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

/** The title and body of step `id`. */
export const stepText = (id: string): { title: TourText; body: TourText } => ({
  title: field((language) => messagesFor(language).steps[id], 'title'),
  body: field((language) => messagesFor(language).steps[id], 'body'),
});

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
