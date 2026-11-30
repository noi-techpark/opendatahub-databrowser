// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { matchesTerm, normalizeTerm } from '../utils/searchTerm';

export interface ComboboxOption {
  value: string;
  label: string;
  // A second line that is searched too, such as an id
  detail?: string;
  // Shown at the end of the row; not searched
  hint?: string;
}

export const filterOptions = (
  options: readonly ComboboxOption[],
  query: string
): ComboboxOption[] => {
  const term = normalizeTerm(query);
  return term === ''
    ? [...options]
    : options.filter(({ label, detail }) => matchesTerm(term, label, detail));
};
