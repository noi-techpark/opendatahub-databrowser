// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

/** UNKNOWN_EFFECT, noImpact and electric_assist as words. */
export const humanize = (value?: string) => {
  if (value == null) return undefined;
  const words = value
    .replace(/_/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
};

/** A value of a feed's own enumeration as words with the value beside, as a record shows it. */
export const enumText = (value?: string) =>
  value == null ? undefined : `${humanize(value)} (${value})`;
