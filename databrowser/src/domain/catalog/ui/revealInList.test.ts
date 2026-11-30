// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { scrollTopToReveal } from './revealInList';

const view = { scrollTop: 100, viewHeight: 200 };

describe('scrollTopToReveal', () => {
  it('centers an item in the view', () => {
    expect(
      scrollTopToReveal({ ...view, itemTop: 600, itemHeight: 40 }, 'center')
    ).toBe(520);
  });

  it('does not scroll above the start of the list', () => {
    expect(
      scrollTopToReveal({ ...view, itemTop: 20, itemHeight: 40 }, 'center')
    ).toBe(0);
  });

  it('puts an item at the top of the view, however tall it is', () => {
    expect(
      scrollTopToReveal({ ...view, itemTop: 350, itemHeight: 900 }, 'start')
    ).toBe(350);
    expect(
      scrollTopToReveal({ ...view, itemTop: 120, itemHeight: 40 }, 'start')
    ).toBe(120);
  });

  it('leaves an item that is in view where it is', () => {
    expect(
      scrollTopToReveal({ ...view, itemTop: 150, itemHeight: 40 }, 'nearest')
    ).toBe(100);
  });

  it('scrolls down just far enough for an item below the view', () => {
    expect(
      scrollTopToReveal({ ...view, itemTop: 350, itemHeight: 40 }, 'nearest')
    ).toBe(190);
  });

  it('scrolls up to an item above the view', () => {
    expect(
      scrollTopToReveal({ ...view, itemTop: 60, itemHeight: 40 }, 'nearest')
    ).toBe(60);
  });

  it('starts a group that does not fit at its top', () => {
    expect(
      scrollTopToReveal({ ...view, itemTop: 150, itemHeight: 380 }, 'nearest')
    ).toBe(150);
  });
});
