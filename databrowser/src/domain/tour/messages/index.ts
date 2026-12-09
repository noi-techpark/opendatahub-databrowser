// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import de from './de';
import en from './en';
import it from './it';
import type { TourMessages } from './types';

export const tourMessages = { en, it, de } satisfies Record<
  string,
  TourMessages
>;

export type TourLanguage = keyof typeof tourMessages;

export const tourLanguages = Object.keys(tourMessages) as TourLanguage[];

/** The texts of `language`, English for a language the tour does not have. */
export const messagesFor = (language: string): TourMessages =>
  tourMessages[language as TourLanguage] ?? tourMessages.en;
