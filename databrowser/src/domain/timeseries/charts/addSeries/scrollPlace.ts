// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

/** How far below the top of a scrolled viewport an element sits. */
export const offsetIn = (viewport: HTMLElement, element: HTMLElement): number =>
  element.getBoundingClientRect().top - viewport.getBoundingClientRect().top;

/**
 * Scrolls a viewport so an element sits at the offset it had before. A list
 * laid out anew, with parts above shown or hidden, puts the element
 * elsewhere, so the scroll it had then would miss it. Should the offset
 * leave it outside the viewport, it is scrolled into view.
 */
export const scrollToOffset = (
  viewport: HTMLElement,
  element: HTMLElement,
  offset: number
) => {
  viewport.scrollTop += offsetIn(viewport, element) - offset;
  const box = element.getBoundingClientRect();
  const view = viewport.getBoundingClientRect();
  if (box.top < view.top || box.bottom > view.bottom) {
    element.scrollIntoView({ block: 'nearest' });
  }
};
