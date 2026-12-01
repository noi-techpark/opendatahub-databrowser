// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it, vi } from 'vitest';
import { offsetIn, scrollToOffset } from './scrollPlace';

const TOP = 100;
const HEIGHT = 500;
const ROW = 40;

// A scrolled viewport and a row at a place of its content, as a browser lays
// them out; the scroll cannot go below zero
const laidOut = (rowAt: number) => {
  let scroll = 0;
  const viewport = {
    get scrollTop() {
      return scroll;
    },
    set scrollTop(value: number) {
      scroll = Math.max(0, value);
    },
    getBoundingClientRect: () => ({ top: TOP, bottom: TOP + HEIGHT }),
  } as unknown as HTMLElement;
  const row = {
    getBoundingClientRect: () => ({
      top: TOP + rowAt - scroll,
      bottom: TOP + rowAt - scroll + ROW,
    }),
    scrollIntoView: vi.fn(),
  } as unknown as HTMLElement & { scrollIntoView: ReturnType<typeof vi.fn> };
  return { viewport, row };
};

describe('scrollToOffset', () => {
  // Left 200 px below the top of the viewport, the row at 6000 in a list
  // whose first group had been opened two steps further
  const left = (() => {
    const { viewport, row } = laidOut(6000);
    viewport.scrollTop = 5800;
    return offsetIn(viewport, row);
  })();

  it.each([
    ['a group above that had more rows shown', 1000],
    ['a group above that had been collapsed', 9000],
    ['fresh rows of its group stepped past a hundred', 3000],
  ])('puts the row where it was left, with %s laid out anew', (_, rowAt) => {
    const { viewport, row } = laidOut(rowAt);
    scrollToOffset(viewport, row, left);
    expect(offsetIn(viewport, row)).toBe(200);
    expect(row.scrollIntoView).not.toHaveBeenCalled();
  });

  it('scrolls the row into view when its offset would leave it outside', () => {
    const { viewport, row } = laidOut(5000);
    scrollToOffset(viewport, row, HEIGHT + 100);
    expect(row.scrollIntoView).toHaveBeenCalledWith({ block: 'nearest' });
  });
});
