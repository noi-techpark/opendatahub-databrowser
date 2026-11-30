// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

// Where an item sits in the list's content and how much room the list shows
export interface RevealBox {
  scrollTop: number;
  viewHeight: number;
  itemTop: number;
  itemHeight: number;
}

// 'center' puts the item in the middle of the view, 'start' at its top;
// 'nearest' scrolls only as far as the item needs, and a group taller than the
// view starts at its top
export type RevealPlace = 'center' | 'start' | 'nearest';

export const scrollTopToReveal = (
  { scrollTop, viewHeight, itemTop, itemHeight }: RevealBox,
  place: RevealPlace
): number => {
  if (place === 'start') return itemTop;
  if (place === 'center') {
    return Math.max(0, itemTop - (viewHeight - itemHeight) / 2);
  }
  if (itemHeight > viewHeight || itemTop < scrollTop) return itemTop;
  const itemBottom = itemTop + itemHeight;
  return itemBottom > scrollTop + viewHeight
    ? itemBottom - viewHeight
    : scrollTop;
};

/**
 * Scrolls the list itself, never the page around it, so that the item is in
 * view.
 */
export const revealInList = (
  list: HTMLElement,
  item: HTMLElement,
  place: RevealPlace
) => {
  const listBox = list.getBoundingClientRect();
  const itemBox = item.getBoundingClientRect();
  list.scrollTop = scrollTopToReveal(
    {
      scrollTop: list.scrollTop,
      viewHeight: list.clientHeight,
      itemTop: itemBox.top - listBox.top + list.scrollTop,
      itemHeight: itemBox.height,
    },
    place
  );
};
