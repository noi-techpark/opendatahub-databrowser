// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { Localized } from './types';

const fallbackLanguage = 'en';

/**
 * Pick the text for a language, falling back to English and then to any
 * available language.
 */
export const pickLocalized = <T>(
  values: Localized<T> | undefined,
  language: string | undefined
): T | undefined => {
  if (values == null) {
    return undefined;
  }
  return (
    (language != null ? values[language] : undefined) ??
    values[fallbackLanguage] ??
    Object.values(values).find((value) => value != null)
  );
};
