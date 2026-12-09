// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { TourText } from 'opendatahub-vue-design';
import { messagesFor } from './messages';
import type { TourStepText } from './messages/types';

// The pieces the steps of a tour are declared with: texts by step id, targets
// by data-tour hook, address tests

const decoded = (text: string) => {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
};

/** A path as a person reads it, so `SBB:07003` and `SBB%3A07003` are one path. */
export const readablePath = (url: URL | string): string =>
  decoded(typeof url === 'string' ? url : url.pathname);

export const onPath =
  (path: string) =>
  (url: URL): boolean =>
    readablePath(url) === readablePath(path);

export const underPath =
  (path: string) =>
  (url: URL): boolean =>
    readablePath(url).startsWith(`${readablePath(path)}/`);

export const hook = (name: string): string => `[data-tour="${name}"]`;

export const inPage = (selector: string): boolean =>
  document.querySelector(selector) != null;

/** The link that opens the table row of `key`: the eye on a desktop, the row itself on a phone. */
export const rowLink = (row: string): string[] => [
  `${row} ${hook('row-open')}`,
  `${row} ${hook('row-anchor')}`,
];

export const rowWithKey = (key: string): string =>
  `${hook('row')}[data-tour-key="${key}"]`;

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
