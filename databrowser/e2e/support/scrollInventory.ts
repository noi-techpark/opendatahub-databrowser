// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { expect, type Page } from '@playwright/test';

export interface ScrollingElement {
  element: string;
  clientHeight: number;
  scrollHeight: number;
  allowed: boolean;
}

// Every visible element whose content overflows it and that scrolls
// (overflow-y auto or scroll), the document included, each marked whether it
// matches one of allowedSelectors. A hidden dialog's panel is not counted: no
// one can scroll it
export const scrollingElements = (
  page: Page,
  allowedSelectors: string[] = []
): Promise<ScrollingElement[]> =>
  page.evaluate((selectors) => {
    const root = document.scrollingElement;
    const describe = (element: Element) =>
      element === root
        ? 'document'
        : [
            element.tagName.toLowerCase(),
            ...[...element.classList].map((name) => `.${name}`),
            ...[...element.attributes]
              .filter(({ name }) => name.startsWith('data-test'))
              .map(({ name, value }) => `[${name}="${value}"]`),
          ].join('');
    const scrolls = (element: Element) =>
      element === root ||
      ['auto', 'scroll'].includes(getComputedStyle(element).overflowY);
    return [...document.querySelectorAll('*')]
      .filter(
        (element) =>
          scrolls(element) &&
          element.scrollHeight > element.clientHeight + 1 &&
          (element === root ||
            element.checkVisibility({
              visibilityProperty: true,
              opacityProperty: true,
            }))
      )
      .map((element) => ({
        element: describe(element),
        clientHeight: element.clientHeight,
        scrollHeight: element.scrollHeight,
        allowed: selectors.some((selector) => element.matches(selector)),
      }));
  }, allowedSelectors);

// Fails when anything but the panels matched by allowedSelectors scrolls, the
// document included: content that escapes the panel meant to scroll it
// stretches an outer frame, and the header scrolls away with the page
export const assertOnlyPanelsScroll = async (
  page: Page,
  allowedSelectors: string[]
) => {
  const scrolling = await scrollingElements(page, allowedSelectors);
  expect(
    scrolling.filter(({ allowed }) => !allowed),
    'elements that scroll but are not panels'
  ).toEqual([]);
};

// Every visible element, the document included, whose content is wider than
// it while it clips or scrolls sideways: content cut off at the right edge or
// a sideways scroll. A line that ends in an ellipsis is cut off on purpose,
// and a visually hidden element is a pixel wide by design
export const sidewaysOverflow = (page: Page): Promise<string[]> =>
  page.evaluate(() => {
    const root = document.scrollingElement;
    const describe = (element: Element) =>
      element === root
        ? 'document'
        : [
            element.tagName.toLowerCase(),
            ...[...element.classList].map((name) => `.${name}`),
            ...[...element.attributes]
              .filter(({ name }) => name.startsWith('data-test'))
              .map(({ name, value }) => `[${name}="${value}"]`),
          ].join('');
    const clipsSideways = (element: Element) => {
      if (element === root) return true;
      const style = getComputedStyle(element);
      return style.overflowX !== 'visible' && style.textOverflow !== 'ellipsis';
    };
    return [...document.querySelectorAll('*')]
      .filter(
        (element) =>
          clipsSideways(element) &&
          element.clientWidth > 1 &&
          element.scrollWidth > element.clientWidth + 1 &&
          (element === root ||
            element.checkVisibility({
              visibilityProperty: true,
              opacityProperty: true,
            }))
      )
      .map(describe);
  });

export const assertNothingOverflowsSideways = async (page: Page) => {
  expect(
    await sidewaysOverflow(page),
    'elements whose content is wider than they are'
  ).toEqual([]);
};
