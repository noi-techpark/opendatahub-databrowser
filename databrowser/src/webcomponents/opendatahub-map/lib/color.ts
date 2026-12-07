// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

// Same function as the databrowser's map: the hue is the string hash modulo 360, which JavaScript
// keeps negative for some ids, and CSS wraps.
export function collectionColor(id: string, saturation = 100, lightness = 75) {
  let hash = 0;
  for (let index = 0; index < id.length; index++) {
    hash = id.charCodeAt(index) + ((hash << 5) - hash);
    hash = hash & hash;
  }
  return `hsl(${hash % 360}, ${saturation}%, ${lightness}%)`;
}

export function collectionLetter(title: string) {
  return Array.from(title.trim())[0]?.toUpperCase() ?? '?';
}

export const dimmedColor = '#d2d2d2';
